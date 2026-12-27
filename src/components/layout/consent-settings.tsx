"use client";

import { useTranslations } from "next-intl";
import { SETTINGS_EVENT } from "./consent-banner";

/** Opens the consent banner again. */
export function ConsentSettings() {
  const t = useTranslations("layout");
  return (
    <button
      type="button"
      className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 transition-colors hover:bg-accent"
      onClick={(event) =>
        window.dispatchEvent(new CustomEvent(SETTINGS_EVENT, { detail: event.currentTarget }))
      }
    >
      {t("consent.settings")}
    </button>
  );
}
