import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { Section } from "@/components/layout/section";
import { PageHeader } from "@/components/sections/page-header";
import { site } from "@/config/site";
import { pageMetadata } from "@/lib/metadata";
import { ContactForm } from "./contact-form";

export const revalidate = 3600;
export const dynamicParams = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta.contact");
  return pageMetadata({ path: "/contact", title: t("title"), description: t("description") });
}

const link = "inline-flex min-h-11 items-center wrap-anywhere underline";

export default async function ContactPage() {
  const t = await getTranslations("contact");
  const layout = await getTranslations("layout");
  const { forms, errors, common } = await getMessages();

  return (
    <>
      <PageHeader title={t("title")} lead={t("intro")} />
      <Section>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-6">
          <div className="lg:col-span-4">
            <h2 className="text-title">{t("direct.title")}</h2>
            <dl className="mt-2 grid gap-2">
              <div>
                <dt className="text-sm text-muted-foreground">{t("direct.whatsapp")}</dt>
                <dd>
                  <a href={site.whatsapp.href} className={link}>
                    {site.whatsapp.label}
                  </a>
                </dd>
              </div>
              <div>
                {/* The address speaks for itself on screen. */}
                <dt className="sr-only">{t("direct.email")}</dt>
                <dd>
                  <a href={`mailto:${site.email}`} className={link}>
                    {site.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">{t("direct.location")}</dt>
                <dd className="mt-1">{layout("location")}</dd>
              </div>
            </dl>
          </div>
          <div className="lg:col-span-8">
            <h2 className="mb-6 text-title">{t("form")}</h2>
            <noscript>
              <p className="mb-6 font-medium">{t("noScript")}</p>
            </noscript>
            <NextIntlClientProvider messages={{ forms, errors, common }}>
              <ContactForm />
            </NextIntlClientProvider>
          </div>
        </div>
      </Section>
    </>
  );
}
