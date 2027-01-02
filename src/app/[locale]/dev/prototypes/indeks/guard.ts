import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { env } from "@/config/env";

export const HOME = "/dev/prototypes/indeks";

export const noindex: Metadata = { title: "Indeks", robots: { index: false, follow: false } };

/** Checked per request, so an image built with another APP_ENV cannot expose the page. */
export async function guard() {
  await connection();
  if (!["local", "test", "preview"].includes(env.APP_ENV)) notFound();
}
