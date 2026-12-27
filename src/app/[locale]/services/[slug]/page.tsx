import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Section } from "@/components/layout/section";
import { Breadcrumb } from "@/components/sections/breadcrumb";
import { CaseStudyDiagram } from "@/components/sections/case-study-diagram";
import { CtaBand } from "@/components/sections/cta-band";
import { FaqList } from "@/components/sections/faq-list";
import { PageHeader } from "@/components/sections/page-header";
import { TitleLink } from "@/components/sections/title-link";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { JsonLd, service as serviceSchema } from "@/lib/json-ld";
import { localesWith, pageMetadata } from "@/lib/metadata";
import { getCaseStudy, getFaqs, getService, getServices } from "@/server/api/content";
import type { CaseStudy, Faq, Service } from "@/server/api/generated";

// No dynamicParams = false: a slug published after the build must still render.
export const revalidate = 3600;

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  const locale = routing.locales.find((known) => known === params.locale);
  return locale ? (await getServices(locale)).map(({ slug }) => ({ slug })) : [];
}

async function findService(params: PageProps<"/[locale]/services/[slug]">["params"]) {
  const { slug } = await params;
  return (await getService(await getLocale(), slug)) ?? notFound();
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/services/[slug]">): Promise<Metadata> {
  const { slug, title, summary } = await findService(params);
  const locales = await localesWith((locale) => getService(locale, slug));
  return pageMetadata({ path: `/services/${slug}`, title, description: summary, locales });
}

const present = <T,>(value: T | null | undefined): value is T => value != null;

export default async function ServicePage({ params }: PageProps<"/[locale]/services/[slug]">) {
  const service = await findService(params);
  const locale = await getLocale();
  const [projects, faqs] = await Promise.all([
    Promise.all(service.relatedCaseStudySlugs.map((slug) => getCaseStudy(locale, slug))),
    getFaqs(locale),
  ]);

  return (
    <>
      <JsonLd schema={serviceSchema(service, locale)} />
      <Detail
        service={service}
        projects={projects.filter(present)}
        faqs={service.relatedFaqIds.map((id) => faqs.find((faq) => faq.id === id)).filter(present)}
      />
    </>
  );
}

function Detail({
  service,
  projects,
  faqs,
}: {
  service: Service;
  projects: CaseStudy[];
  faqs: Faq[];
}) {
  const t = useTranslations("serviceDetail");
  const services = useTranslations("services");

  return (
    <>
      <PageHeader
        title={service.title}
        lead={service.description}
        breadcrumb={
          <Breadcrumb
            parent={{ href: "/services", label: services("title") }}
            current={service.title}
          />
        }
      >
        <Button asChild>
          <Link href={{ pathname: "/contact", query: { service: service.slug } }}>
            {t("discuss")}
          </Link>
        </Button>
      </PageHeader>

      <Section tone="surface" className="wrap-anywhere">
        <h2 className="text-heading">{t("activities")}</h2>
        <ul className="mt-8 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {service.activities.map((activity) => (
            <li key={activity} className="border-t py-4 text-lead">
              {activity}
            </li>
          ))}
        </ul>
        {/* Part of this section: a lone "Figma" would look broken in one of its own. */}
        {service.technologies.length > 0 && (
          <>
            <h2 className="mt-12 text-title">{t("technologies")}</h2>
            <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-2 font-medium">
              {service.technologies.map((technology) => (
                <li key={technology}>{technology}</li>
              ))}
            </ul>
          </>
        )}
      </Section>

      {/* The tones follow from what is present: FAQ takes the surface only after case studies. */}
      <Projects projects={projects} />

      {faqs.length > 0 && (
        <Section tone={projects.length > 0 ? "surface" : "default"}>
          <div className="grid grid-cols-1 gap-x-6 gap-y-8 lg:grid-cols-12">
            <h2 className="text-heading lg:col-span-5">{t("faqs")}</h2>
            <div className="lg:col-span-7">
              <FaqList items={faqs} />
            </div>
          </div>
        </Section>
      )}

      <CtaBand service={service.slug} />
    </>
  );
}

/** The first project shows its diagram as the proof, the others are lines of text. */
function Projects({ projects }: { projects: CaseStudy[] }) {
  const t = useTranslations("serviceDetail");
  const [first, ...others] = projects;
  if (!first) return null;

  return (
    <Section className="wrap-anywhere">
      <h2 className="text-heading">{t("caseStudies")}</h2>
      <article className="mt-8 lg:mt-12">
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <ProjectHeading project={first} />
          </div>
          <p className="max-w-[65ch] md:col-span-7 md:pt-2">{first.summary}</p>
        </div>
        <div className="mt-8 md:mt-12">
          <CaseStudyDiagram project={first} />
        </div>
      </article>
      {others.length > 0 && (
        <ul className="mt-12 grid gap-x-6 md:grid-cols-2">
          {others.map((project) => (
            <li key={project.slug} className="border-t py-6">
              <ProjectHeading project={project} />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function ProjectHeading({ project }: { project: CaseStudy }) {
  const t = useTranslations("workDetail");
  const work = useTranslations("work");

  return (
    <>
      <h3 className="text-title">
        <TitleLink href={`/work/${project.slug}`} label={work("view", { title: project.title })}>
          {project.title}
        </TitleLink>
      </h3>
      <p className="text-sm text-muted-foreground">{project.clientLabel}</p>
      <p className="text-sm text-muted-foreground">
        {t("role")}: {project.role}
      </p>
    </>
  );
}
