import type { Metadata } from "next";
import { ChevronDownIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Section } from "@/components/layout/section";
import { DrawLines } from "@/components/motion/draw-lines";
import { Magnetic } from "@/components/motion/magnetic";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { SplitHeading } from "@/components/motion/split-heading";
import { StackedCards } from "@/components/motion/stacked-cards";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { env } from "@/config/env";
import { Link } from "@/i18n/navigation";

export const dynamicParams = false;

export const metadata: Metadata = {
  title: "Gerak",
  robots: { index: false, follow: false },
};

const line = "fill-none stroke-link stroke-2";

export default async function DevMotionPage() {
  // Checked per request, so an image built with another APP_ENV cannot expose the page.
  await connection();
  if (!["local", "test", "preview"].includes(env.APP_ENV)) notFound();

  return (
    <div lang="id">
      <ScrollProgress>
        <Section>
          <SplitHeading className="max-w-4xl text-display">
            Judul panjang ini naik per baris satu kali saat halaman dimuat
          </SplitHeading>
          <p className="mt-6 max-w-[65ch] text-lead">
            Semua pembungkus gerak. Halaman internal, tidak tampil di produksi. Garis di bawah
            header menunjukkan posisi baca.
          </p>
          <p className="mt-6">
            <Link href="/dev/ui" className="text-link underline">
              Ke komponen UI
            </Link>
          </p>
        </Section>
        {/* Room to scroll before the lines come into view. */}
        <div className="h-dvh" />
        <Section tone="surface">
          <h2 className="text-heading">Garis diagram</h2>
          <div className="mt-8">
            <DrawLines>
              <div role="img" aria-label="Contoh garis diagram">
                <svg
                  aria-hidden
                  data-testid="wide"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="h-64 w-full max-md:hidden"
                >
                  <path
                    className={line}
                    vectorEffect="non-scaling-stroke"
                    d="M0 10C50 10 50 90 100 90"
                  />
                  <path
                    className={line}
                    vectorEffect="non-scaling-stroke"
                    d="M0 90C50 90 50 10 100 10"
                  />
                  <path className={line} vectorEffect="non-scaling-stroke" d="M0 50H100" />
                </svg>
                <svg
                  aria-hidden
                  data-testid="narrow"
                  viewBox="0 0 100 100"
                  className="h-64 w-full md:hidden"
                >
                  <path className={line} d="M20 0V50H80V100" />
                  <path className={line} d="M80 0V30H20V100" />
                </svg>
              </div>
              <details>
                <summary className="flex min-h-11 items-center gap-2">
                  Ikon ini tidak ikut digambar
                  <ChevronDownIcon aria-hidden data-testid="icon" />
                </summary>
                Isi yang menambah tinggi halaman.
              </details>
            </DrawLines>
          </div>
        </Section>
        <Section>
          <h2 className="text-heading">Kartu bertumpuk</h2>
          <div className="mt-8">
            <StackedCards>
              {["Pertama", "Kedua", "Ketiga"].map((name) => (
                <Card key={name} variant="outline" className="min-h-80">
                  <CardTitle>
                    <h3>Kartu {name.toLowerCase()}</h3>
                  </CardTitle>
                  <p>Isi kartu tetap terbaca tanpa tumpukan.</p>
                  <Button asChild variant="outline" className="mt-auto self-start">
                    <a href="#main">Tautan {name.toLowerCase()}</a>
                  </Button>
                </Card>
              ))}
            </StackedCards>
          </div>
        </Section>
      </ScrollProgress>
      <section className="bg-primary py-section text-center text-primary-foreground [--ring:var(--primary-foreground)]">
        <Magnetic>
          <Button
            size="lg"
            className="bg-primary-foreground text-primary hover:bg-primary-foreground/90"
          >
            Tombol magnetik
          </Button>
        </Magnetic>
      </section>
      <div className="h-dvh" />
    </div>
  );
}
