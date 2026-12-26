import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Section } from "@/components/layout/section";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHeader } from "@/components/sections/page-header";
import { TitleLink } from "@/components/sections/title-link";
import { pageMetadata } from "@/lib/metadata";
import { cn } from "@/lib/utils";
import { getService, getServices } from "@/server/api/content";
import type { Service } from "@/server/api/generated";

export const revalidate = 3600;
export const dynamicParams = false;

const MODELS = ["project", "retainer", "augmentation", "consultation"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta.services");
  return pageMetadata({ path: "/services", title: t("title"), description: t("description") });
}

export default async function ServicesPage() {
  const locale = await getLocale();
  // The list holds summaries only. Activities are on the full records.
  const services = await Promise.all(
    (await getServices(locale)).map(({ slug }) => getService(locale, slug)),
  );

  return <Services services={services.filter((service) => service !== null)} />;
}

function Services({ services }: { services: Service[] }) {
  const t = useTranslations("services");

  return (
    <>
      <PageHeader title={t("title")} lead={t("intro")} />
      <Section>
        <ul>
          {services.map(({ slug, title, summary, activities, featured }) => (
            <li
              key={slug}
              className="grid grid-cols-1 gap-x-6 gap-y-3 border-t py-8 wrap-anywhere md:grid-cols-12 lg:py-12"
            >
              <div className="md:col-span-5">
                <h2 className={featured ? "text-heading" : "text-title"}>
                  <TitleLink href={`/services/${slug}`} label={t("view", { name: title })}>
                    {title}
                  </TitleLink>
                </h2>
              </div>
              <div className="md:col-span-7 md:pt-2">
                <p className={cn("max-w-[65ch]", featured && "text-lead")}>{summary}</p>
                <ul className="mt-4 grid gap-x-6 gap-y-1 text-muted-foreground sm:grid-cols-2">
                  {activities.map((activity) => (
                    <li key={activity}>{activity}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      </Section>
      <Section tone="surface">
        <h2 className="text-heading">{t("models.title")}</h2>
        {/* Subgrid lines up name, fit and terms across the four, so they can be compared. */}
        <dl className="mt-8 grid grid-cols-1 gap-x-6 gap-y-8 md:grid-cols-2 lg:mt-12 lg:grid-cols-4">
          {MODELS.map((model) => (
            <div
              key={model}
              className="row-span-3 grid grid-rows-subgrid gap-y-4 border-t border-input pt-6 wrap-anywhere"
            >
              <dt className="text-title">{t(`models.${model}.title`)}</dt>
              <dd>
                <span className="block text-sm text-muted-foreground">{t("models.bestFor")}</span>
                <span className="font-medium">{t(`models.${model}.fit`)}</span>
              </dd>
              <dd className="max-w-[65ch] text-muted-foreground">{t(`models.${model}.body`)}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <CtaBand />
    </>
  );
}
