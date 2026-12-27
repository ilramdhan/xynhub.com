import { readFile } from "node:fs/promises";
import path from "node:path";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";

export const alt = "XYN (Extended Synaptic)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/** One image per language, shared by all pages. */
export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  // Root params do not exist in a route handler, so the locale is passed along.
  const t = await getTranslations({ locale, namespace: "home" });
  const layout = await getTranslations({ locale, namespace: "layout" });
  const font = await readFile(path.join(process.cwd(), "src/assets/dm-sans-600.ttf"));

  return new ImageResponse(
    // `primary` and `primary-foreground` in DESIGN.md. CSS variables do not reach this renderer.
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background: "#005fff",
        color: "#ffffff",
        fontFamily: "DM Sans",
      }}
    >
      <div style={{ fontSize: 56, letterSpacing: "-0.02em" }}>XYN</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
        <div
          style={{ fontSize: 96, lineHeight: 1.05, letterSpacing: "-0.02em", textWrap: "balance" }}
        >
          {t("title")}
        </div>
        <div style={{ fontSize: 32 }}>{layout("location")}</div>
      </div>
    </div>,
    { ...size, fonts: [{ name: "DM Sans", data: font, weight: 600 }] },
  );
}
