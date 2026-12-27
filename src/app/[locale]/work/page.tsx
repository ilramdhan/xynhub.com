import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Section } from "@/components/layout/section";
import { CaseStudyDiagram } from "@/components/sections/case-study-diagram";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHeader } from "@/components/sections/page-header";
import { CaseStudyTitle, TitleLink } from "@/components/sections/title-link";
import { pageMetadata } from "@/lib/metadata";
import { getCaseStudies, getCaseStudy } from "@/server/api/content";
import type { CaseStudy } from "@/server/api/generated";
import { IndustryFilter } from "./industry-filter";

export const revalidate = 3600;
export const dynamicParams = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta.work");
  return pageMetadata({ path: "/work", title: t("title"), description: t("description") });
}

export default async function WorkPage() {
  const locale = await getLocale();
  const t = await getTranslations("work");
  // ponytail: first page only, 12 projects. Follow `meta.nextCursor` when there are more.
  const { data } = await getCaseStudies(locale);
  // Lists hold summaries only, the role and the diagram need the full records.
  const projects = (await Promise.all(data.map(({ slug }) => getCaseStudy(locale, slug)))).filter(
    (project) => project !== null,
  );
  const industries = [...new Set(projects.map(({ industry }) => industry))];

  return (
    <>
      <PageHeader title={t("title")} lead={t("intro")} />
      <Section>
        <IndustryFilter
          legend={t("filter.title")}
          all={{ label: t("filter.all"), count: t("count", { count: projects.length }) }}
          options={industries.map((value) => ({
            value,
            label: t(`filter.industries.${value}`),
            // Names the industry, because an unchanged sentence would not be announced.
            count: t("countIn", {
              count: projects.filter(({ industry }) => industry === value).length,
              industry: t(`filter.industries.${value}`),
            }),
          }))}
          items={projects.map((project) => ({
            key: project.slug,
            industry: project.industry,
            node: project.featured ? (
              <FeaturedProject project={project} />
            ) : (
              <ProjectRow project={project} />
            ),
          }))}
        />
      </Section>
      <CtaBand />
    </>
  );
}

function FeaturedProject({ project }: { project: CaseStudy }) {
  return (
    <article className="grid grid-cols-1 gap-x-6 gap-y-8 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Heading project={project} className="text-heading" />
        <p className="mt-4 max-w-[65ch]">{project.summary}</p>
      </div>
      <div className="lg:col-span-7">
        <CaseStudyDiagram project={project} />
      </div>
    </article>
  );
}

function ProjectRow({ project }: { project: CaseStudy }) {
  return (
    <article className="grid grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Heading project={project} className="text-title" />
      </div>
      <p className="max-w-[65ch] lg:col-span-7 lg:pt-2">{project.summary}</p>
    </article>
  );
}

function Heading({ project, className }: { project: CaseStudy; className: string }) {
  const t = useTranslations("work");
  const detail = useTranslations("workDetail");

  return (
    <>
      <h2 className={className}>
        <TitleLink href={`/work/${project.slug}`} label={t("view", { title: project.title })}>
          <CaseStudyTitle slug={project.slug}>{project.title}</CaseStudyTitle>
        </TitleLink>
      </h2>
      <p className="text-sm text-muted-foreground">{project.clientLabel}</p>
      <p className="text-sm text-muted-foreground">
        {detail("role")}: {project.role}
      </p>
    </>
  );
}
