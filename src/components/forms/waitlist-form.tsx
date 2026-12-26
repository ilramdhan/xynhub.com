"use client";

import { ChevronDownIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { PRODUCTS } from "@/lib/lead-schema-values";
import {
  Consent,
  ErrorSummary,
  Failure,
  fieldProps,
  Honeypot,
  SubmitButton,
  SuccessPanel,
  takeData,
  useFormFocus,
} from "./form-parts";
import { useFormSubmit } from "./use-form-submit";

export function WaitlistForm({ products }: { products: (typeof PRODUCTS)[number][] }) {
  const t = useTranslations("forms");
  const id = useId();
  const { state, submit, field, preload, botCheck } = useFormSubmit("waitlist");
  // What was sent, for the message after it.
  const [product, setProduct] = useState("");
  const { form, panel } = useFormFocus(state);
  const { control, error } = fieldProps(id, state.errors ?? {});

  if (state.status === "sent") {
    return (
      <SuccessPanel
        ref={panel}
        id={`${id}-sent`}
        title={t("waitlist.successTitle", {
          product: t(`waitlist.product.options.${product as (typeof products)[number]}`),
        })}
        body={t("waitlist.successBody")}
        className="bg-background"
      />
    );
  }

  const sending = state.status === "sending";

  return (
    <form
      ref={form}
      method="post"
      noValidate
      onFocus={preload}
      onBlur={(event) => {
        const target: EventTarget = event.target;
        if (target instanceof HTMLSelectElement) void field(target.name, target.value, true);
        else if (target instanceof HTMLInputElement && target.name === "email") {
          void field(target.name, target.value);
        }
      }}
      onSubmit={(event) => {
        const data = takeData(event);
        if (sending) return;
        setProduct(String(data.get("product")));
        void submit(data);
      }}
    >
      <Honeypot />
      <FieldGroup>
        <ErrorSummary state={state} />
        <FieldGroup inert={sending}>
          <Field>
            <FieldLabel htmlFor={`${id}-email`}>{t("email.title")}</FieldLabel>
            <Input
              {...control("email")}
              type="email"
              inputMode="email"
              autoComplete="email"
              spellCheck={false}
              required
            />
            {error("email")}
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-product`}>{t("waitlist.product.title")}</FieldLabel>
            {/* The native control: two options do not earn the weight of the Radix one here. */}
            <div className="relative">
              <select
                {...control("product")}
                required
                // Uncontrolled, so that a choice made before hydration stays.
                defaultValue=""
                onChange={(event) => void field("product", event.target.value)}
                className="h-11 w-full appearance-none rounded-lg border border-input bg-background px-3 pr-10 text-base text-foreground transition-colors hover:border-foreground aria-invalid:border-destructive"
              >
                <option value="">{t("waitlist.product.placeholder")}</option>
                {products.map((option) => (
                  <option key={option} value={option}>
                    {t(`waitlist.product.options.${option}`)}
                  </option>
                ))}
              </select>
              <ChevronDownIcon
                aria-hidden
                strokeWidth={1.75}
                className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-muted-foreground"
              />
            </div>
            {error("product")}
          </Field>
          <Consent
            control={control("consent")}
            error={error("consent")}
            text="waitlist.consent"
            onChange={(value) => void field("consent", value)}
          />
        </FieldGroup>
        {botCheck}
        <Failure state={state} form="waitlist" />
        <SubmitButton
          sending={sending}
          label={t("waitlist.submit")}
          sendingLabel={t("waitlist.sending")}
        />
      </FieldGroup>
      {/* A new label on a focused button is not announced everywhere. */}
      <p role="status" className="sr-only">
        {sending && t("waitlist.sending")}
      </p>
    </form>
  );
}
