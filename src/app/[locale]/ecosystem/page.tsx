import type { Metadata } from "next";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { WaitlistForm } from "@/components/forms/waitlist-form";
import { Section } from "@/components/layout/section";
import { StackedCards } from "@/components/motion/stacked-cards";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHeader } from "@/components/sections/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { PRODUCTS } from "@/lib/lead-schema-values";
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
  const { forms, errors, common } = await getMessages();
  return (
    <Ecosystem
      products={await getProducts(await getLocale())}
      messages={{ forms, errors, common }}
    />
  );
}

function Ecosystem({
  products,
  messages,
}: {
  products: Product[];
  messages: React.ComponentProps<typeof NextIntlClientProvider>["messages"];
}) {
  const t = useTranslations("ecosystem");
  const of = (status: Product["status"]) => products.filter((item) => item.status === status);
  const active = of("active");
  const planned = of("planned");
  const future = of("future");
  // Only what the data opens and the contract accepts.
  const open = PRODUCTS.filter((slug) =>
    products.some((product) => product.slug === slug && product.waitlistOpen),
  );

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
          <div className="mt-8 lg:mt-12">
            <StackedCards>
              {planned.map((product) => (
                <Card
                  key={product.slug}
                  variant="outline"
                  className="min-h-64 wrap-anywhere md:grid md:grid-cols-12 md:content-start md:p-10"
                >
                  <div className="md:col-span-5">{name(product, "text-title")}</div>
                  <div className="md:col-span-7">
                    {product.tagline && <p className="font-medium">{product.tagline}</p>}
                    <p className="mt-1 max-w-[65ch] text-muted-foreground">{product.description}</p>
                  </div>
                </Card>
              ))}
            </StackedCards>
          </div>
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

      {open.length > 0 && (
        <Section tone="surface" id="waitlist" className="scroll-mt-16">
          <div className="max-w-[65ch] wrap-anywhere">
            <h2 className="text-heading">{t("waitlist.title")}</h2>
            <p className="mt-4 text-lead">{t("waitlist.body")}</p>
            <noscript>
              <p className="mt-4 font-medium">{t("waitlist.noScript")}</p>
              <a
                href={`mailto:${site.email}`}
                className="inline-flex min-h-11 items-center wrap-anywhere underline"
              >
                {site.email}
              </a>
            </noscript>
            <div className="mt-8">
              <NextIntlClientProvider messages={messages}>
                <WaitlistForm products={open} />
              </NextIntlClientProvider>
            </div>
          </div>
        </Section>
      )}

      <CtaBand />
    </>
  );
}
