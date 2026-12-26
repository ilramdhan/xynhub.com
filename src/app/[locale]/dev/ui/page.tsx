import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHeader } from "@/components/sections/page-header";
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

  return (
    <>
      <div lang="id">
        <PageHeader
          title="Komponen UI"
          lead="Semua komponen dan state-nya. Halaman internal, tidak tampil di produksi."
        />
        <Showcase />
      </div>
      <CtaBand />
    </>
  );
}
