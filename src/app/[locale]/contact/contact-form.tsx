"use client";

import { useEffect, useState } from "react";
import { LeadForm } from "@/components/forms/lead-form";
import { useFormSubmit } from "@/components/forms/use-form-submit";

export function ContactForm() {
  const { state, submit, field, preload, botCheck } = useFormSubmit("leads");
  // Read once, so the choice never changes under the visitor. Not useSearchParams, which would
  // leave the form out of the static HTML.
  const [service, setService] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the server cannot know the query
    setService(new URLSearchParams(window.location.search).get("service"));
  }, []);

  return (
    <LeadForm
      service={service}
      state={state}
      botCheck={botCheck}
      onSubmit={submit}
      onField={field}
      onFocus={preload}
    />
  );
}
