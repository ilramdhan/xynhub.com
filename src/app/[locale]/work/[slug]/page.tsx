import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Section } from "@/components/layout/section";
import { DrawLines } from "@/components/motion/draw-lines";
import { Breadcrumb } from "@/components/sections/breadcrumb";
import { CaseStudyDiagram } from "@/components/sections/case-study-diagram";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHeader } from "@/components/sections/page-header";
import { CaseStudyTitle, TitleLink } from "@/components/sections/title-link";
import { localesWith, pageMetadata } from "@/lib/metadata";
import { getCaseStudies, getCaseStudy } from "@/server/api/content";
import type { CaseStudy, CaseStudySummary, Locale } from "@/server/api/generated";

export const revalidate = 3600;
// No `dynamicParams = false`: a case study published after the build has to show up.

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  const { data } = await getCaseStudies(params.locale as Locale);
  return data.map(({ slug }) => ({ slug }));
}

async function findProject({ params }: PageProps<"/[locale]/work/[slug]">) {
  const { slug } = await params;
  const project = await getCaseStudy(await getLocale(), slug);
  if (!project) notFound();
  return project;
}

export async function generateMetadata(
  props: PageProps<"/[locale]/work/[slug]">,
): Promise<Metadata> {
  const { slug, title, summary } = await findProject(props);
  const locales = await localesWith((locale) => getCaseStudy(locale, slug));
  return pageMetadata({ path: `/work/${slug}`, title, description: summary, locales });
}

export default async function CaseStudyPage(props: PageProps<"/[locale]/work/[slug]">) {
  const project = await findProject(props);
  const { data } = await getCaseStudies(await getLocale());
  // Wraps around after the last one. A project beyond the first page leads to the first.
  const next = data[(data.findIndex(({ slug }) => slug === project.slug) + 1) % data.length];

  return (
    <>
      <Header project={project} />
      <Section tone="surface">
        <DrawLines>
          <CaseStudyDiagram project={project} />
        </DrawLines>
      </Section>
      <Story project={project} />
      <Scope project={project} />
      <Outcomes outcomes={project.outcomes} />
      {next && next.slug !== project.slug && <Next project={next} />}
      <CtaBand />
    </>
  );
}

function Header({ project }: { project: CaseStudy }) {
  const t = useTranslations("workDetail");
  const work = useTranslations("work");
  const facts = [
    [t("client"), project.clientLabel],
    [t("industry"), work(`filter.industries.${project.industry}`)],
    [t("role"), project.role],
    [t("period"), project.period],
  ];

  return (
    <PageHeader
      title={<CaseStudyTitle slug={project.slug}>{project.title}</CaseStudyTitle>}
      lead={project.summary}
      breadcrumb={
        <Breadcrumb parent={{ href: "/work", label: work("title") }} current={project.title} />
      }
    >
      {/* PageHeader styles its direct children as actions. */}
      <div className="w-full">
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-6 border-t pt-6 wrap-anywhere">
          {facts.map(([term, value]) => (
            <div key={term}>
              <dt className="text-sm text-muted-foreground">{term}</dt>
              <dd className="mt-1 font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </PageHeader>
  );
}

function Story({ project }: { project: CaseStudy }) {
  const t = useTranslations("workDetail");

  return (
    <Section>
      <div className="grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="text-heading">{t("problem")}</h2>
          <p className="mt-4 max-w-[65ch] text-muted-foreground">{project.problem}</p>
        </div>
        <div className="lg:col-span-7">
          <h2 className="text-heading">{t("solution")}</h2>
          <p className="mt-4 max-w-[60ch] text-lead">{project.solution}</p>
        </div>
      </div>
    </Section>
  );
}

function Scope({ project }: { project: CaseStudy }) {
  const t = useTranslations("workDetail");

  return (
    <Section tone="surface">
      <div className="grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <h2 className="text-heading">{t("features")}</h2>
          <ul className="mt-6 grid gap-x-6 gap-y-4 md:grid-cols-2">
            {project.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-4">
          <h2 className="text-title">{t("technologies")}</h2>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 font-medium lg:flex-col">
            {project.technologies.map((technology) => (
              <li key={technology}>{technology}</li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}

function Outcomes({ outcomes }: { outcomes: string[] }) {
  const t = useTranslations("workDetail");

  return (
    <Section>
      <h2 className="text-heading">{t("outcomes")}</h2>
      <ul className="mt-8 grid max-w-4xl gap-6">
        {outcomes.map((outcome) => (
          <li key={outcome} className="text-title font-normal text-pretty">
            {outcome.replace(/\.?$/, ".")}
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Next({ project }: { project: CaseStudySummary }) {
  const t = useTranslations("workDetail");
  const work = useTranslations("work");

  return (
    <Section tone="surface">
      <div className="grid grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-12">
        <h2 className="text-heading lg:col-span-5">{t("next")}</h2>
        <div className="lg:col-span-7">
          <p className="text-title">
            <TitleLink
              href={`/work/${project.slug}`}
              label={work("view", { title: project.title })}
            >
              <CaseStudyTitle slug={project.slug}>{project.title}</CaseStudyTitle>
            </TitleLink>
          </p>
          <p className="mt-2 max-w-[65ch] text-muted-foreground">{project.summary}</p>
        </div>
      </div>
    </Section>
  );
}
