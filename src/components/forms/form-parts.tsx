"use client";

import { LoaderCircleIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldError, FieldLabel } from "@/components/ui/field";
import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { whatsappLink } from "./send";

export type FieldErrors = Partial<Record<string, string>>;

/** Messages arrive translated, so the form does not care where a failure came from. */
export type FormState = { errors?: FieldErrors } & (
  | { status: "idle" | "sending" | "sent" }
  /** `attempt` counts submits. `quiet` once the summary must not be announced again. */
  | { status: "invalid"; errors: FieldErrors; attempt?: number; quiet?: boolean }
  /** `unsure` when it may have arrived after all. */
  | { status: "failed"; message: string; unsure?: boolean; whatsappText?: string }
);

const never = () => () => {};
const contactLink = "inline-flex min-h-11 items-center font-medium wrap-anywhere underline";

/** Moves the focus to the first wrong field after a submit, and to the panel after a success. */
export function useFormFocus(state: FormState) {
  const form = useRef<HTMLFormElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const previous = useRef(state.status);
  const attempt = state.status === "invalid" ? state.attempt : undefined;

  // Only a success that happens in front of the visitor takes the focus, not one already there.
  useEffect(() => {
    if (state.status === "sent" && previous.current !== "sent") panel.current?.focus();
    previous.current = state.status;
  }, [state.status]);

  useEffect(() => {
    if (attempt) {
      form.current?.querySelector<HTMLElement>("[aria-invalid=true]:not([aria-hidden])")?.focus();
    }
  }, [attempt]);

  return { form, panel };
}

/**
 * For `onSubmit`. The fields are inert while sending, so what is on screen is what was sent. The
 * focus moves to the button first, or it would be lost with them.
 */
export function takeData(event: React.SubmitEvent<HTMLFormElement>) {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  event.currentTarget.querySelector<HTMLElement>("[type=submit]")?.focus();
  return data;
}

/** Ids and ARIA of one control, and its message. One summary announces, the fields do not. */
export function fieldProps(id: string, errors: FieldErrors) {
  return {
    control(name: string, help = false) {
      const describedBy = [help && `${id}-${name}-help`, errors[name] && `${id}-${name}-error`]
        .filter(Boolean)
        .join(" ");
      return {
        id: `${id}-${name}`,
        name,
        "aria-invalid": errors[name] ? true : undefined,
        "aria-describedby": describedBy || undefined,
      };
    },
    error: (name: string) => (
      <FieldError id={`${id}-${name}-error`} role={undefined}>
        {errors[name]}
      </FieldError>
    ),
  };
}

export function ErrorSummary({ state }: { state: FormState }) {
  const t = useTranslations("forms");
  if (state.status !== "invalid") return null;
  return (
    <p
      key={state.attempt}
      role={state.quiet ? undefined : "alert"}
      className="font-medium text-destructive"
    >
      {t("invalidSummary", { count: Object.keys(state.errors).length })}
    </p>
  );
}

/** Catches bots. Off screen instead of `display: none`, and closed to autofill. */
export function Honeypot() {
  return (
    <div className="relative">
      <input
        type="text"
        name="website"
        autoComplete="off"
        tabIndex={-1}
        aria-hidden="true"
        data-1p-ignore
        data-lpignore="true"
        data-bwignore
        data-form-type="other"
        className="sr-only"
      />
    </div>
  );
}

export function Consent({
  control,
  error,
  text,
  onChange,
}: {
  control: ReturnType<ReturnType<typeof fieldProps>["control"]>;
  error: React.ReactNode;
  text: "consent.text" | "waitlist.consent";
  onChange?: (value: string) => void;
}) {
  const t = useTranslations("forms");
  const [agreed, setAgreed] = useState(false);
  return (
    <Field orientation="horizontal">
      {/* Radix's own hidden input can be restored as checked while the box looks empty. */}
      <Checkbox
        {...control}
        name={undefined}
        required
        checked={agreed}
        onCheckedChange={(checked) => {
          setAgreed(checked === true);
          onChange?.(checked === true ? "on" : "");
        }}
      />
      {agreed && <input type="hidden" name="consent" value="on" />}
      <FieldContent>
        <FieldLabel htmlFor={control.id} className="font-normal">
          {t.rich(text, {
            // A new tab, so reading the policy does not throw away what was typed.
            privacy: (chunks) => (
              <Link href="/legal/privacy" target="_blank" className="text-link underline">
                {chunks}
              </Link>
            ),
          })}
        </FieldLabel>
        {error}
      </FieldContent>
    </Field>
  );
}

/** Stays in the form until the next attempt, with the other ways to reach us. */
export function Failure({ state, form }: { state: FormState; form: "lead" | "waitlist" }) {
  const t = useTranslations("forms");
  const common = useTranslations("common");
  if (state.status !== "failed") return null;
  const { message, whatsappText } = state;
  return (
    <div role="alert" className="rounded-lg border border-destructive p-4">
      <p className="font-medium text-destructive">
        {t(`${form}.${state.unsure ? "unsureTitle" : "failureTitle"}`)}
      </p>
      <p className="mt-1">{message}</p>
      <div className="mt-2 flex flex-wrap gap-x-6">
        {/* A new tab here too, or coming back would find an empty form. */}
        <a
          // The typed text is added on click only: Google Analytics records the `href` of
          // outbound links.
          href={site.whatsapp.href}
          onClick={(event) => {
            const { metaKey, ctrlKey, shiftKey, altKey } = event;
            if (!whatsappText || metaKey || ctrlKey || shiftKey || altKey) return;
            event.preventDefault();
            window.open(
              whatsappLink(site.whatsapp.href, whatsappText),
              "_blank",
              "noopener,noreferrer",
            );
          }}
          target="_blank"
          rel="noreferrer"
          className={contactLink}
        >
          {common("whatsapp")}
        </a>
        <a href={`mailto:${site.email}`} className={contactLink}>
          {site.email}
        </a>
      </div>
    </div>
  );
}

export function SubmitButton({
  sending,
  label,
  sendingLabel,
}: {
  sending: boolean;
  label: string;
  sendingLabel: string;
}) {
  // Until then a submit would reload the page and lose everything without a word.
  const hydrated = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return (
    <Button
      type="submit"
      size="lg"
      disabled={!hydrated}
      aria-disabled={sending || undefined}
      aria-busy={sending || undefined}
      // It keeps catching the pointer: a second click would land behind it and take the focus away.
      className="h-auto min-h-13 max-w-full shrink py-3 whitespace-normal aria-disabled:pointer-events-auto sm:self-start"
    >
      {sending && <LoaderCircleIcon aria-hidden className="animate-spin" />}
      {sending ? sendingLabel : label}
    </Button>
  );
}

export function SuccessPanel({
  ref,
  id,
  title,
  body,
  className,
}: {
  ref: React.Ref<HTMLDivElement>;
  id: string;
  title: string;
  body: string;
  className: string;
}) {
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="group"
      aria-labelledby={id}
      className={`rounded-2xl p-6 md:p-10 ${className}`}
    >
      <h3 id={id} className="text-title">
        {title}
      </h3>
      <p className="mt-3 max-w-[65ch] text-muted-foreground">{body}</p>
    </div>
  );
}
