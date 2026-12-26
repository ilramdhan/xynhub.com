"use client";

import { LoaderCircleIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { prefetchPages, site } from "@/config/site";
import { Link } from "@/i18n/navigation";

const SERVICES = [
  "custom-software",
  "it-consulting",
  "developer-talent",
  "cloud-infrastructure",
  "product-design",
  "maintenance-support",
  "unsure",
] as const;
const BUDGETS = ["under-15m", "15m-50m", "50m-150m", "150m-500m", "over-500m", "unsure"] as const;

type LeadField =
  "name" | "email" | "company" | "phone" | "service" | "budget" | "message" | "consent";

/** Messages arrive translated, so the form does not care where a failure came from. */
export type LeadFormState =
  | { status: "idle" | "sending" | "sent" }
  | { status: "invalid"; errors: Partial<Record<LeadField, string>> }
  | { status: "failed"; message: string };

const never = () => () => {};

const contactLink = "inline-flex min-h-11 items-center font-medium wrap-anywhere underline";

/** `service` preselects an option until the visitor picks one. Unknown values are ignored. */
export function LeadForm({
  state,
  service,
  onSubmit,
}: {
  state: LeadFormState;
  service?: string | null;
  onSubmit?: (data: FormData) => void;
}) {
  const t = useTranslations("forms");
  const common = useTranslations("common");
  const id = useId();
  const [picked, setPicked] = useState("");
  const [agreed, setAgreed] = useState(false);
  // Until then a submit would reload the page and lose everything without a word.
  const hydrated = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const panel = useRef<HTMLDivElement>(null);
  const previous = useRef(state.status);

  // Only a success that happens in front of the visitor takes the focus, not one already there.
  useEffect(() => {
    if (state.status === "sent" && previous.current !== "sent") panel.current?.focus();
    previous.current = state.status;
  }, [state.status]);

  if (state.status === "sent") {
    return (
      <div
        ref={panel}
        tabIndex={-1}
        role="group"
        aria-labelledby={`${id}-sent`}
        className="rounded-2xl bg-surface p-6 md:p-10"
      >
        <h3 id={`${id}-sent`} className="text-title">
          {t("lead.successTitle")}
        </h3>
        <p className="mt-3 max-w-[65ch] text-muted-foreground">{t("lead.successBody")}</p>
      </div>
    );
  }

  const sending = state.status === "sending";
  const errors: Partial<Record<LeadField, string>> = state.status === "invalid" ? state.errors : {};
  const errorCount = Object.keys(errors).length;

  const control = (name: LeadField, help = false) => {
    const describedBy = [help && `${id}-${name}-help`, errors[name] && `${id}-${name}-error`]
      .filter(Boolean)
      .join(" ");
    return {
      id: `${id}-${name}`,
      name,
      "aria-invalid": errors[name] ? true : undefined,
      "aria-describedby": describedBy || undefined,
    };
  };
  const label = (name: Exclude<LeadField, "consent">, optional = false) => (
    <FieldLabel htmlFor={`${id}-${name}`}>
      {t(`${name}.title`)}
      {optional && <span className="font-normal text-muted-foreground"> ({t("optional")})</span>}
    </FieldLabel>
  );
  const help = (name: "email" | "phone" | "message") => (
    <FieldDescription id={`${id}-${name}-help`}>{t(`${name}.help`)}</FieldDescription>
  );
  const error = (name: LeadField) => (
    <FieldError id={`${id}-${name}-error`}>{errors[name]}</FieldError>
  );
  const pair = "md:grid md:grid-cols-2 md:items-start";

  return (
    // `post`, so that a submit before the scripts run never puts personal data in the URL.
    // Required fields are announced, the messages come from `state` instead of the browser.
    <form
      method="post"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!sending) onSubmit?.(new FormData(event.currentTarget));
      }}
    >
      <FieldGroup>
        {errorCount > 0 && (
          <p role="alert" className="font-medium text-destructive">
            {t("invalidSummary", { count: errorCount })}
          </p>
        )}
        <FieldGroup className={pair}>
          <Field>
            {label("name")}
            <Input
              {...control("name")}
              autoComplete="name"
              required
              minLength={2}
              maxLength={100}
            />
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
              maxLength={254}
            />
            {help("email")}
            {error("email")}
          </Field>
          <Field>
            {label("company", true)}
            <Input {...control("company")} autoComplete="organization" maxLength={120} />
            {error("company")}
          </Field>
          <Field>
            {label("phone", true)}
            {/* A valid number has 16 characters at most. The room keeps a pasted number with
                spaces from losing digits unnoticed. */}
            <Input
              {...control("phone", true)}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={24}
            />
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
              value={picked || (SERVICES.find((option) => option === service) ?? "")}
              // Radix reports "" from its hidden native select when the value is set from outside.
              onValueChange={(value) => value && setPicked(value)}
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
          <Textarea
            {...control("message", true)}
            required
            minLength={20}
            maxLength={4000}
            className="max-h-96"
          />
          {help("message")}
          {error("message")}
        </Field>
        <Field orientation="horizontal">
          {/* Radix's own hidden input can be restored as checked while the box looks empty. */}
          <Checkbox
            {...control("consent")}
            name={undefined}
            required
            checked={agreed}
            onCheckedChange={(checked) => setAgreed(checked === true)}
          />
          {agreed && <input type="hidden" name="consent" value="on" />}
          <FieldContent>
            <FieldLabel htmlFor={`${id}-consent`} className="font-normal">
              {t.rich("consent.text", {
                // A new tab, so reading the policy does not throw away what was typed.
                privacy: (chunks) => (
                  <Link
                    href="/legal/privacy"
                    target="_blank"
                    prefetch={prefetchPages}
                    className="text-link underline"
                  >
                    {chunks}
                  </Link>
                ),
              })}
            </FieldLabel>
            {error("consent")}
          </FieldContent>
        </Field>
        {state.status === "failed" && (
          <div role="alert" className="rounded-lg border border-destructive p-4">
            <p className="font-medium text-destructive">{t("lead.failureTitle")}</p>
            <p className="mt-1">{state.message}</p>
            <div className="mt-2 flex flex-wrap gap-x-6">
              {/* A new tab here too, or coming back would find an empty form. */}
              <a href={site.whatsapp.href} target="_blank" className={contactLink}>
                {common("whatsapp")}
              </a>
              <a href={`mailto:${site.email}`} className={contactLink}>
                {site.email}
              </a>
            </div>
          </div>
        )}
        <Button
          type="submit"
          size="lg"
          disabled={!hydrated}
          aria-disabled={sending || undefined}
          aria-busy={sending || undefined}
          className="h-auto min-h-13 max-w-full shrink py-3 whitespace-normal sm:self-start"
        >
          {sending && <LoaderCircleIcon aria-hidden className="animate-spin" />}
          {sending ? t("lead.sending") : t("lead.submit")}
        </Button>
      </FieldGroup>
      {/* A new label on a focused button is not announced everywhere. */}
      <p role="status" className="sr-only">
        {sending && t("lead.sending")}
      </p>
    </form>
  );
}
