"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { LeadForm } from "@/components/forms/lead-form";

export function ContactForm() {
  const t = useTranslations("errors.codes");
  // Read once, so the choice never changes under the visitor. Not useSearchParams, which would
  // leave the form out of the static HTML.
  const [service, setService] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the server cannot know the query
    setService(new URLSearchParams(window.location.search).get("service"));
  }, []);
  const [failed, setFailed] = useState(false);

  return (
    <LeadForm
      service={service}
      state={failed ? { status: "failed", message: t("unavailable") } : { status: "idle" }}
      // P4-3 sends the data here. Until then nothing is sent and the form says so.
      onSubmit={() => setFailed(true)}
    />
  );
}
