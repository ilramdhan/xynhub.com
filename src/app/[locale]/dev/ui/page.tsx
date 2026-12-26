import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { env } from "@/config/env";
import { Showcase } from "./showcase";

export const dynamicParams = false;

export const metadata: Metadata = {
  title: "Komponen UI",
  robots: { index: false, follow: false },
};

export default async function DevUiPage() {
  // Checked per request, so an image built with another APP_ENV cannot expose the page.
  await connection();
  if (!["local", "test", "preview"].includes(env.APP_ENV)) notFound();

  return <Showcase />;
}
