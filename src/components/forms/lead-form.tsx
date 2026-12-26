"use client";

import { useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { BUDGETS, SERVICES } from "@/lib/lead-schema-values";
import {
  Consent,
  ErrorSummary,
  Failure,
  fieldProps,
  type FormState,
  Honeypot,
  SubmitButton,
  SuccessPanel,
  takeData,
  useFormFocus,
} from "./form-parts";

export type LeadFormState = FormState;

type LeadField = "name" | "email" | "company" | "phone" | "service" | "budget" | "message";

/** `service` preselects an option until the visitor picks one. Unknown values are ignored. */
export function LeadForm({
  state,
  service,
  botCheck,
  onSubmit,
  onField,
  onFocus,
}: {
  state: LeadFormState;
  service?: string | null;
  botCheck?: React.ReactNode;
  onSubmit?: (data: FormData) => void;
  /** A field was left or a choice made. `flagEmpty` when leaving it empty is already a mistake. */
  onField?: (name: string, value: string, flagEmpty?: boolean) => void;
  onFocus?: () => void;
}) {
  const t = useTranslations("forms");
  const id = useId();
  const [picked, setPicked] = useState("");
  // The select closes in the same event as the pick, before the state is rendered.
  const chosen = useRef("");
  const { form, panel } = useFormFocus(state);
  const preselected = SERVICES.find((option) => option === service) ?? "";

  if (state.status === "sent") {
    return (
      <SuccessPanel
        ref={panel}
        id={`${id}-sent`}
        title={t("lead.successTitle")}
        body={t("lead.successBody")}
        className="bg-surface"
      />
    );
  }

  const sending = state.status === "sending";
  const { control, error } = fieldProps(id, state.errors ?? {});
  const label = (name: Exclude<LeadField, "consent">, optional = false) => (
    <FieldLabel htmlFor={`${id}-${name}`}>
      {t(`${name}.title`)}
      {optional && <span className="font-normal text-muted-foreground"> ({t("optional")})</span>}
    </FieldLabel>
  );
  const help = (name: "email" | "phone" | "message") => (
    <FieldDescription id={`${id}-${name}-help`}>{t(`${name}.help`)}</FieldDescription>
  );
  const pair = "md:grid md:grid-cols-2 md:items-start";

  return (
    // `post`, so that a submit before the scripts run never puts personal data in the URL.
    // Required fields are announced, the messages come from `state` instead of the browser. No
    // `maxLength` either: it cuts off a pasted text without a word.
    <form
      ref={form}
      method="post"
      noValidate
      onFocus={onFocus}
      // Only what is typed. The select and the checkbox report for themselves.
      onBlur={({ target }) => {
        if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
          onField?.(target.name, target.value);
        }
      }}
      onSubmit={(event) => {
        const data = takeData(event);
        if (!sending) onSubmit?.(data);
      }}
    >
      <Honeypot />
      <FieldGroup>
        <ErrorSummary state={state} />
        <FieldGroup inert={sending}>
          <FieldGroup className={pair}>
            <Field>
              {label("name")}
              <Input {...control("name")} autoComplete="name" required minLength={2} />
              {error("name")}
            </Field>
            <Field>
              {label("email")}
              <Input
                {...control("email", true)}
                type="email"
                inputMode="email"
                autoComplete="email"
                spellCheck={false}
                required
              />
              {help("email")}
              {error("email")}
            </Field>
            <Field>
              {label("company", true)}
              <Input {...control("company")} autoComplete="organization" />
              {error("company")}
            </Field>
            <Field>
              {label("phone", true)}
              <Input {...control("phone", true)} type="tel" inputMode="tel" autoComplete="tel" />
              {help("phone")}
              {error("phone")}
            </Field>
            <Field>
              {label("service")}
              <Select
                name="service"
                // The browser would restore the hidden select after "back", but not what is shown.
                autoComplete="off"
                required
                value={picked || preselected}
                // Radix reports "" from its hidden native select when the value is set from outside.
                onValueChange={(value) => {
                  if (!value) return;
                  chosen.current = value;
                  setPicked(value);
                  // Typing on the closed select also picks.
                  onField?.("service", value, true);
                }}
                onOpenChange={(open) => {
                  if (!open) onField?.("service", chosen.current || preselected, true);
                }}
              >
                <SelectTrigger {...control("service")}>
                  <SelectValue placeholder={t("service.placeholder")} />
                </SelectTrigger>
                <SelectContent>
                  {SERVICES.map((option) => (
                    <SelectItem key={option} value={option}>
                      {t(`service.options.${option}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {error("service")}
            </Field>
            <Field>
              {label("budget", true)}
              <Select name="budget" autoComplete="off">
                <SelectTrigger {...control("budget")}>
                  <SelectValue placeholder={t("budget.placeholder")} />
                </SelectTrigger>
                <SelectContent>
                  {BUDGETS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {t(`budget.options.${option}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {error("budget")}
            </Field>
          </FieldGroup>
          <Field>
            {label("message")}
            <Textarea {...control("message", true)} required minLength={20} className="max-h-96" />
            {help("message")}
            {error("message")}
          </Field>
          <Consent
            control={control("consent")}
            error={error("consent")}
            text="consent.text"
            onChange={(value) => onField?.("consent", value)}
          />
        </FieldGroup>
        {botCheck}
        <Failure state={state} form="lead" />
        <SubmitButton sending={sending} label={t("lead.submit")} sendingLabel={t("lead.sending")} />
      </FieldGroup>
      {/* A new label on a focused button is not announced everywhere. */}
      <p role="status" className="sr-only">
        {sending && t("lead.sending")}
      </p>
    </form>
  );
}
