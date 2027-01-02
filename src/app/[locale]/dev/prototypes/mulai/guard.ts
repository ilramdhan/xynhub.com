import "server-only";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { env } from "@/config/env";
import { routing } from "@/i18n/routing";

/** Checked per request, so an image built with another APP_ENV cannot expose the prototype. */
export async function guard(locale: string) {
  await connection();
  if (!["local", "test", "preview"].includes(env.APP_ENV)) notFound();
  if (!hasLocale(routing.locales, locale)) notFound();
  return locale;
}
