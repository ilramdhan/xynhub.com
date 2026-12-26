"use client";

import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { LeadForm } from "@/components/forms/lead-form";

const subscribe = () => () => {};

export function ContactForm() {
  const t = useTranslations("errors.codes");
  // Not useSearchParams, which would leave the form out of the static HTML.
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  );
  const [failed, setFailed] = useState(false);

  return (
    <LeadForm
      service={new URLSearchParams(search).get("service")}
      state={failed ? { status: "failed", message: t("unavailable") } : { status: "idle" }}
      // P4-3 sends the data here. Until then nothing is sent and the form says so.
      onSubmit={() => setFailed(true)}
    />
  );
}
