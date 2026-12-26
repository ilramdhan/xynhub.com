import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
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

  const { forms, errors, common } = await getMessages();

  return (
    <>
      <div lang="id">
        <PageHeader
          title="Komponen UI"
          lead="Semua komponen dan state-nya. Halaman internal, tidak tampil di produksi."
        />
        <NextIntlClientProvider messages={{ forms, errors, common }}>
          <Showcase />
        </NextIntlClientProvider>
      </div>
      <CtaBand />
    </>
  );
}
