import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Section } from "@/components/layout/section";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHeader } from "@/components/sections/page-header";
import { renderProse } from "@/components/sections/prose";
import { env } from "@/config/env";
import { Showcase } from "./showcase";

// No article has a table or a code block yet, so their overflow is checked here.
const PROSE = `## Prose

| Lingkungan | Alamat | Perintah |
| --- | --- | --- |
| Produksi | https://contoh.example/lingkungan/produksi | jalankan-pemeriksaan-lengkap |

\`\`\`
kubectl get pods --all-namespaces --output=wide --sort-by=.metadata.creationTimestamp --watch
\`\`\``;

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
        <Section>{renderProse(PROSE, { table: "Tabel", code: "Kode" }).content}</Section>
      </div>
      <CtaBand />
    </>
  );
}
