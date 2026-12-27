"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { BotCheck, type BotCheckHandle } from "./bot-check";
import type { FieldErrors, FormState } from "./form-parts";
import { messageKey, newKey, normalize, post, toValues } from "./send";

/** Everything between a filled form and its answer, for both public forms. */
export function useFormSubmit(endpoint: "leads" | "waitlist") {
  const locale = useLocale();
  const t = useTranslations("forms");
  const problems = useTranslations("errors");
  const [state, setState] = useState<FormState>({ status: "idle" });
  // A ref, because a second click can arrive before the next render.
  const busy = useRef(false);
  const attempt = useRef(0);
  const idempotency = useRef<{ body: string; key: string; unsure?: boolean }>(null);
  const bot = useRef<BotCheckHandle>(null);

  const pressed = useRef(false);
  useEffect(() => {
    const press = (event: PointerEvent) => {
      pressed.current = event.type === "pointerdown";
    };
    const events = ["pointerdown", "pointerup", "pointercancel"] as const;
    events.forEach((type) => window.addEventListener(type, press, true));
    return () => events.forEach((type) => window.removeEventListener(type, press, true));
  }, []);

  /** Loaded on first use, to keep Zod out of the first load. Without it the server still checks. */
  const load = () =>
    Promise.race([
      import("@/lib/lead-schema").then(
        (module) => module.shapes[endpoint],
        () => null,
      ),
      new Promise<null>((resolve) => setTimeout(resolve, 3000, null)),
    ]);

  const errorsFrom = (
    issues: { field: string; code: string }[],
    values: Record<string, unknown>,
  ) => {
    const errors: FieldErrors = {};
    for (const { field, code } of issues) {
      const key = messageKey(field, code, values[field] === undefined);
      if (key) errors[field] ??= t(key);
    }
    return errors;
  };

  /** Checks one field as the visitor leaves it. An untouched empty field waits for the submit. */
  async function field(name: string, raw: string, flagEmpty = false) {
    const schema = (await load())?.[name];
    if (!schema) return;
    // A message appearing now would move what is being clicked from under the pointer.
    // Not forever: a native popup can swallow the pointerup.
    const end = Date.now() + 1000;
    do await new Promise((resolve) => setTimeout(resolve, 50));
    while (pressed.current && Date.now() < end);
    const value = normalize(name, raw);
    const issue = schema.safeParse(value).error?.issues[0];
    const message =
      issue && errorsFrom([{ field: name, code: issue.code }], { [name]: value })[name];
    setState((current) => {
      if (current.status === "sending" || current.status === "sent") return current;
      const shown = current.errors?.[name];
      if (shown === message || (value === undefined && !flagEmpty && !shown)) return current;
      const errors = { ...current.errors };
      if (message) errors[name] = message;
      else delete errors[name];
      if (current.status !== "invalid") return { ...current, errors };
      // The count changes, but the summary was already announced.
      return Object.keys(errors).length
        ? { ...current, errors, quiet: true }
        : { status: "idle", errors };
    });
  }

  const invalid = (errors: FieldErrors) =>
    setState({ status: "invalid", errors, attempt: ++attempt.current });

  async function send(data: FormData) {
    const values: Record<string, string | true> = { ...toValues(data), locale };
    // Also on a retry, so that the same failure is announced again.
    setState({ status: "sending" });

    const shape = await load();
    if (shape) {
      const issues = Object.entries(shape).flatMap(([name, schema]) => {
        const issue = schema.safeParse(values[name]).error?.issues[0];
        return issue ? [{ field: name, code: issue.code as string }] : [];
      });
      if (issues.length) return invalid(errorsFrom(issues, values));
    }

    await new Promise((resolve) => setTimeout(resolve, 100));

    const fail = (message: string, unsure = false) =>
      setState({
        status: "failed",
        message,
        unsure,
        whatsappText:
          endpoint === "leads" && values.name && values.message
            ? t("lead.whatsappText", {
                name: String(values.name),
                message: String(values.message),
              })
            : undefined,
      });
    if (navigator.onLine === false) return fail(problems("offline"));

    const check = await bot.current?.token();
    // The visitor left the page.
    if (!check) return;
    if ("error" in check) return fail(t(check.error));

    // The same key for the same content, so a retry is never stored twice. It also stays for
    // changed content while the last answer is unknown: a 409 then tells that it did arrive.
    const body = JSON.stringify(values);
    const last = idempotency.current;
    const current = last && (last.unsure || last.body === body) ? last : { body, key: newKey() };
    idempotency.current = current;
    const result = await post(
      `/api/${endpoint}`,
      { ...values, turnstileToken: check.token },
      current.key,
    );
    bot.current?.reset();
    const lost = result.status === "offline" || result.status === "connection";
    const code = result.status === "refused" ? result.code : undefined;
    // Once unknown, only a clear answer to this key ends it. A refusal before the backend does not.
    current.unsure ||= lost || code === "internal_error" || code === "unavailable";

    if (result.status === "sent") {
      track(endpoint === "leads" ? "generate_lead" : "join_waitlist");
      return setState({ status: "sent" });
    }
    if (result.status !== "refused") return fail(problems(result.status), true);
    if (result.code === "idempotency_conflict") idempotency.current = null;
    if (result.code === "validation_failed") {
      const errors = errorsFrom(result.errors, values);
      if (Object.keys(errors).length) return invalid(errors);
    }
    // A 503 keeps the plain title: nearly always nothing was stored, and a retry is safe.
    fail(
      problems(`codes.${result.code}`, { minutes: result.minutes }),
      result.code === "internal_error" || result.code === "idempotency_conflict",
    );
  }

  async function submit(data: FormData) {
    if (busy.current) return;
    busy.current = true;
    try {
      await send(data);
    } catch {
      // Nothing above should throw. If it does, the form must not stay on "sending".
      setState({ status: "failed", message: problems("codes.internal_error"), unsure: true });
    } finally {
      busy.current = false;
    }
  }

  return {
    state,
    submit,
    field,
    preload: load,
    botCheck: <BotCheck ref={bot} action={endpoint} />,
  };
}
