import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Section } from "@/components/layout/section";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHeader } from "@/components/sections/page-header";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/metadata";
import { getProducts } from "@/server/api/content";
import type { Product } from "@/server/api/generated";

export const revalidate = 3600;
export const dynamicParams = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta.ecosystem");
  return pageMetadata({ path: "/ecosystem", title: t("title"), description: t("description") });
}

export default async function EcosystemPage() {
  return <Ecosystem products={await getProducts(await getLocale())} />;
}

function Ecosystem({ products }: { products: Product[] }) {
  const t = useTranslations("ecosystem");
  const of = (status: Product["status"]) => products.filter((item) => item.status === status);
  const active = of("active");
  const planned = of("planned");
  const future = of("future");

  // The status is part of the heading, so it is read out with every product name.
  const name = ({ name, status }: Product, size: string) => (
    <h3 className={size}>
      {name}{" "}
      <span className="block text-sm font-medium tracking-normal">{t(`status.${status}`)}</span>
    </h3>
  );
  const header = (status: "planned" | "future") => (
    <>
      <h2 className="text-heading">{t(`status.${status}`)}</h2>
      <p className="mt-4 max-w-[65ch] text-lead wrap-anywhere">{t(`unavailable.${status}`)}</p>
    </>
  );

  return (
    <>
      <PageHeader title={t("title")} lead={t("intro")} />

      {active.length > 0 && (
        <Section>
          <h2 className="text-heading">{t("status.active")}</h2>
          <ul className="mt-8 lg:mt-12">
            {active.map((product) => (
              <li
                key={product.slug}
                className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-input py-8 wrap-anywhere md:grid-cols-12 lg:py-12"
              >
                <div className="md:col-span-5">{name(product, "text-heading")}</div>
                <div className="md:col-span-7">
                  {product.tagline && <p className="text-title font-normal">{product.tagline}</p>}
                  <p className="mt-3 max-w-[65ch] text-lead text-muted-foreground">
                    {product.description}
                  </p>
                  {product.slug === "xyn" && (
                    <Button
                      asChild
                      variant="link"
                      className="mt-3 h-auto min-h-11 border-0 whitespace-normal"
                    >
                      <Link href="/services">{t("viewServices")}</Link>
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {planned.length > 0 && (
        <Section tone="surface">
          {header("planned")}
          <ul className="mt-8 grid grid-cols-1 gap-x-12 md:grid-cols-2 lg:mt-12">
            {planned.map((product) => (
              <li key={product.slug} className="border-t py-6 wrap-anywhere">
                {name(product, "text-title")}
                {product.tagline && <p className="mt-3 font-medium">{product.tagline}</p>}
                <p className="mt-1 max-w-[65ch] text-muted-foreground">{product.description}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {future.length > 0 && (
        <Section>
          {header("future")}
          <ul className="mt-8">
            {future.map((product) => (
              <li
                key={product.slug}
                className="grid grid-cols-1 gap-x-6 gap-y-1 border-t py-4 text-sm wrap-anywhere md:grid-cols-12"
              >
                <div className="md:col-span-3">{name(product, "text-base font-medium")}</div>
                <p className="max-w-[65ch] text-muted-foreground md:col-span-9">
                  {product.tagline && (
                    <span className="block text-foreground">{product.tagline}</span>
                  )}
                  {product.description}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {products.some(({ waitlistOpen }) => waitlistOpen) && (
        <Section tone="surface" id="waitlist" className="scroll-mt-16">
          <div className="max-w-[65ch] wrap-anywhere">
            <h2 className="text-heading">{t("waitlist.title")}</h2>
            <p className="mt-4 text-lead">{t("waitlist.body")}</p>
            {/* P4-3 puts the waitlist form here. Until then email is the path that works. */}
            <Button
              asChild
              size="lg"
              className="mt-8 h-auto min-h-13 max-w-full shrink py-3 text-center whitespace-normal"
            >
              <a href={`mailto:${site.email}?subject=${encodeURIComponent(t("waitlist.subject"))}`}>
                {t("waitlist.action")}
              </a>
            </Button>
            {/* For visitors whose browser has no mail app to open. */}
            <p className="mt-3 text-muted-foreground">{site.email}</p>
          </div>
        </Section>
      )}

      <CtaBand />
    </>
  );
}
