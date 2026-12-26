"use client";

/* eslint-disable @next/next/no-html-link-for-pages -- A full load, because the client state may be what broke. */

import { fontVariables } from "@/app/fonts";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import "./globals.css";

// Replaces the root layout, so there is no locale, no messages and no theme here.
// ponytail: always light. Read the stored theme here if this page ever shows up in practice.
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="id" className={fontVariables}>
      <body>
        <title>Situs gagal dimuat / Site failed to load | XYN</title>
        <main className="py-section">
          <Container className="flex flex-col gap-12">
            <div>
              <h1 className="text-display">Situs ini gagal dimuat</h1>
              <p className="mt-6 max-w-[65ch] text-lead text-muted-foreground">
                Ada kesalahan di situs kami, bukan di perangkat Anda. Coba muat lagi. Bila masih
                gagal, hubungi kami lewat WhatsApp.
              </p>
            </div>
            <div lang="en">
              <h2 className="text-heading">This site failed to load</h2>
              <p className="mt-4 max-w-[65ch] text-lead text-muted-foreground">
                Something went wrong on our site, not on your device. Try loading it again. If it
                still fails, message us on WhatsApp.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
              <Button onClick={() => retry()}>
                <span>
                  Coba Lagi / <span lang="en">Try Again</span>
                </span>
              </Button>
              <Button asChild variant="link">
                <a href="/id">Beranda</a>
              </Button>
              <Button asChild variant="link">
                <a href="/en" lang="en">
                  Home
                </a>
              </Button>
              <Button asChild variant="link">
                <a href={site.whatsapp.href}>WhatsApp {site.whatsapp.label}</a>
              </Button>
            </div>
          </Container>
        </main>
      </body>
    </html>
  );
}
