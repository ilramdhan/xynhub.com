import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { SplitHeading } from "@/components/motion/split-heading";
import { StepMarker } from "@/components/motion/step-marker";
import { CaseStudyDiagram } from "@/components/sections/case-study-diagram";
import { CarouselControls } from "@/components/sections/carousel-controls";
import { CtaBand } from "@/components/sections/cta-band";
import { FaqList } from "@/components/sections/faq-list";
import { CaseStudyTitle, TitleLink } from "@/components/sections/title-link";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { JsonLd, organization } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/metadata";
import {
  getCaseStudies,
  getCaseStudy,
  getFaqs,
  getService,
  getServices,
} from "@/server/api/content";
import type { CaseStudy, Faq, Service, ServiceSummary } from "@/server/api/generated";

export const revalidate = 3600;
// Unknown locales such as /foo.bar get the prerendered 404 instead of a cacheable empty one.
// Not in the layout: there it would also block slugs published after the build.
export const dynamicParams = false;

const FAQ_IDS = [
  "project-cost",
  "start-project",
  "project-duration",
  "code-ownership",
  "existing-tech-stack",
];
const STEPS = ["discovery", "proposal", "kickoff", "development", "handover", "support"] as const;
const PROVEN_POINTS = ["fullStack", "scalable", "stack"] as const;
const OTHER_POINTS = ["transparent", "local", "longTerm"] as const;
const TECHNOLOGY = ["frontend", "backend", "data", "infrastructure", "monitoring"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta.home");
  return pageMetadata({ path: "/", title: t("title"), description: t("description") });
}

const present = <T,>(value: T | null | undefined): value is T => value != null;

export default async function HomePage() {
  const locale = await getLocale();
  const [services, caseStudies, faqs] = await Promise.all([
    getServices(locale),
    getCaseStudies(locale),
    getFaqs(locale),
  ]);
  // Lists hold summaries only. The panels and slides need the full records.
  const [main, projects] = await Promise.all([
    Promise.all(
      services
        .filter(({ featured }) => featured)
        .slice(0, 2)
        .map(async ({ slug }) => {
          const service = await getService(locale, slug);
          const related = service?.relatedCaseStudySlugs[0];
          return (
            service && { service, proof: related ? await getCaseStudy(locale, related) : null }
          );
        }),
    ),
    Promise.all(
      caseStudies.data
        .filter(({ featured }) => featured)
        .slice(0, 3)
        .map(({ slug }) => getCaseStudy(locale, slug)),
    ),
  ]);
  const panels = main.filter(present);
  const t = await getTranslations("meta.home");

  return (
    <>
      <JsonLd schema={organization(t("description"))} />
      <Hero />
      <Services
        panels={panels}
        others={services.filter(({ slug }) => !panels.some((panel) => panel.service.slug === slug))}
      />
      <Work projects={projects.filter(present)} />
      <Process />
      <Why />
      <Technology />
      <Questions faqs={FAQ_IDS.map((id) => faqs.find((faq) => faq.id === id)).filter(present)} />
      <CtaBand />
    </>
  );
}

function Hero() {
  const t = useTranslations("home");
  const common = useTranslations("common");
  // Long labels wrap instead of widening a phone with enlarged text.
  const button = "h-auto min-h-13 max-w-full shrink py-3 text-center whitespace-normal";

  return (
    // The next section has the same background and brings the space below.
    <section className="pt-section">
      <Container>
        <SplitHeading className="text-display">{t("title")}</SplitHeading>
        <p className="mt-4 max-w-[58ch] text-lead text-muted-foreground md:mt-6">{t("subtitle")}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row md:mt-8">
          <Button asChild size="lg" className={button}>
            <Link href="/contact">{common("startProject")}</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className={button}>
            <Link href="/work">{common("viewWork")}</Link>
          </Button>
        </div>
      </Container>
    </section>
  );
}

function ServiceTitle({ slug, title }: ServiceSummary) {
  const t = useTranslations("services");
  return (
    <h3 className="text-title">
      <TitleLink href={`/services/${slug}`} label={t("view", { name: title })}>
        {title}
      </TitleLink>
    </h3>
  );
}

function AllLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Button asChild variant="link" className="h-auto min-h-11 border-0 whitespace-normal">
      <Link href={href}>{children}</Link>
    </Button>
  );
}

function Services({
  panels,
  others,
}: {
  panels: { service: Service; proof: CaseStudy | null }[];
  others: ServiceSummary[];
}) {
  const t = useTranslations("home.services");
  const work = useTranslations("work");
  const detail = useTranslations("workDetail");

  return (
    <Section>
      <h2 className="text-heading">{t("title")}</h2>
      <div className="mt-8 grid grid-cols-1 gap-6 lg:mt-12 lg:grid-cols-[7fr_5fr]">
        {panels.map(({ service, proof }) => (
          <article
            key={service.slug}
            className="flex flex-col rounded-2xl bg-surface p-6 wrap-anywhere md:p-10"
          >
            <ServiceTitle {...service} />
            <p className="mt-3 max-w-[65ch] text-muted-foreground">{service.description}</p>
            {proof && (
              <div className="mt-auto pt-6">
                <Link
                  href={`/work/${proof.slug}`}
                  aria-label={work("view", { title: proof.title })}
                  className="inline-flex min-h-11 items-center py-2 font-medium underline"
                >
                  {proof.title}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {detail("role")}: {proof.role}
                </p>
              </div>
            )}
          </article>
        ))}
      </div>
      <ul className="mt-12">
        {others.map((service) => (
          <li
            key={service.slug}
            className="grid gap-x-6 gap-y-1 border-t py-6 md:grid-cols-12 md:items-baseline"
          >
            <div className="md:col-span-5">
              <ServiceTitle {...service} />
            </div>
            <p className="max-w-[65ch] text-muted-foreground md:col-span-7">{service.summary}</p>
          </li>
        ))}
      </ul>
      <div className="mt-6">
        <AllLink href="/services">{t("all")}</AllLink>
      </div>
    </Section>
  );
}

function Work({ projects }: { projects: CaseStudy[] }) {
  const t = useTranslations("home.work");

  return (
    <Section tone="surface">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div>
          <h2 id="work-title" className="text-heading">
            {t("title")}
          </h2>
          <p className="mt-4 max-w-[44ch] text-lead text-muted-foreground">{t("body")}</p>
        </div>
        {projects.length > 1 && (
          <CarouselControls trackId="work-track" previous={t("previous")} next={t("next")} />
        )}
      </div>
      {/* The padding keeps focus rings inside the scroll area, which clips them. */}
      <div
        id="work-track"
        role="group"
        aria-labelledby="work-title"
        tabIndex={0}
        className="relative -mx-1 mt-8 flex snap-x snap-mandatory scroll-px-1 [scrollbar-width:thin] [scrollbar-color:var(--input)_transparent] gap-6 overflow-x-auto overscroll-x-contain rounded-lg p-1 pb-6 motion-safe:scroll-smooth lg:mt-12"
      >
        {projects.map((project) => (
          <Project key={project.slug} project={project} />
        ))}
      </div>
      <div className="mt-6">
        <AllLink href="/work">{t("all")}</AllLink>
      </div>
    </Section>
  );
}

function Project({ project }: { project: CaseStudy }) {
  const t = useTranslations("workDetail");
  const work = useTranslations("work");

  return (
    // The next slide peeks in. The last one is full width, so it can snap to the start as well.
    <article className="shrink-0 basis-[calc(100%-(--spacing(12)))] snap-start last:basis-full">
      <div className="grid gap-x-6 gap-y-4 md:grid-cols-12">
        <div className="md:col-span-5">
          <h3 className="text-title">
            <TitleLink
              href={`/work/${project.slug}`}
              label={work("view", { title: project.title })}
            >
              <CaseStudyTitle slug={project.slug}>{project.title}</CaseStudyTitle>
            </TitleLink>
          </h3>
          <p className="text-sm text-muted-foreground">{project.clientLabel}</p>
          <p className="text-sm text-muted-foreground">
            {t("role")}: {project.role}
          </p>
        </div>
        <p className="max-w-[65ch] md:col-span-7 md:pt-2">{project.summary}</p>
      </div>
      <div className="mt-8 md:mt-12">
        <CaseStudyDiagram project={project} />
      </div>
      <p className="mt-4 max-w-[65ch]">
        {project.outcomes
          .slice(0, 2)
          .map((outcome) => outcome.replace(/\.?$/, "."))
          .join(" ")}
      </p>
    </article>
  );
}

function Process() {
  const t = useTranslations("home.process");

  return (
    <Section>
      <StepMarker className="grid grid-cols-1 gap-x-6 gap-y-8 lg:grid-cols-12">
        {/* Sticky only where the whole column fits below the header. */}
        <div className="lg:col-span-5 lg:self-start lg:[@media(min-height:30rem)]:sticky lg:[@media(min-height:30rem)]:top-24">
          <h2 className="text-heading">{t("title")}</h2>
          {/* Shows the position only. Screen readers get the names from the headings. */}
          <ul aria-hidden className="mt-8 grid gap-3 max-lg:hidden">
            {STEPS.map((step) => (
              <li
                key={step}
                className="group flex items-center gap-3 text-muted-foreground transition-colors duration-base data-active:text-foreground"
              >
                {t(`steps.${step}.title`)}
                {/* A border, because forced colors remove backgrounds. */}
                <span className="size-2 shrink-0 rounded-full border-4 border-link opacity-0 transition-opacity duration-base group-data-active:opacity-100" />
              </li>
            ))}
          </ul>
        </div>
        <ol className="grid grid-cols-1 gap-8 lg:col-span-7 lg:gap-12">
          {STEPS.map((step, i) => (
            <li key={step} className="grid grid-cols-[--spacing(12)_minmax(0,1fr)] wrap-anywhere">
              <span aria-hidden className="text-title text-link tabular-nums">
                {i + 1}
              </span>
              <div>
                <h3 className="text-title">{t(`steps.${step}.title`)}</h3>
                <p className="mt-2 max-w-[65ch] text-muted-foreground">{t(`steps.${step}.body`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </StepMarker>
    </Section>
  );
}

function Why() {
  const t = useTranslations("home.why");

  return (
    <Section tone="surface">
      <h2 className="text-heading">{t("title")}</h2>
      {/* What a project backs up weighs more than what we can only promise. */}
      <div className="mt-8 grid gap-x-6 gap-y-12 lg:mt-12 lg:grid-cols-12">
        <ul className="grid gap-12 lg:col-span-7 lg:pr-16">
          {PROVEN_POINTS.map((point) => (
            <li key={point}>
              <h3 className="text-title">{t(`points.${point}.title`)}</h3>
              <p className="mt-3 text-lead">{t(`points.${point}.body`)}</p>
              <p className="mt-3 max-w-[65ch] text-muted-foreground">
                {t(`points.${point}.proof`)}
              </p>
            </li>
          ))}
        </ul>
        <ul className="grid content-start gap-8 lg:col-span-5">
          {OTHER_POINTS.map((point) => (
            <li key={point}>
              <h3 className="font-medium">{t(`points.${point}.title`)}</h3>
              <p className="mt-1 max-w-[65ch] text-muted-foreground">{t(`points.${point}.body`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

function Technology() {
  const t = useTranslations("home.technology");

  return (
    <Section>
      <h2 className="text-heading">{t("title")}</h2>
      <dl className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-x-6 gap-y-8 md:grid-cols-5 lg:mt-12">
        {TECHNOLOGY.map((group) => (
          <div key={group}>
            <dt className="text-sm text-muted-foreground">{t(`${group}.title`)}</dt>
            {t(`${group}.items`)
              .split(", ")
              .map((item) => (
                <dd key={item} className="mt-2 font-medium">
                  {item}
                </dd>
              ))}
          </div>
        ))}
      </dl>
    </Section>
  );
}

function Questions({ faqs }: { faqs: Faq[] }) {
  const t = useTranslations("home.faq");

  return (
    <Section tone="surface">
      <div className="grid grid-cols-1 gap-x-6 gap-y-8 lg:grid-cols-12">
        <h2 className="text-heading lg:col-span-5">{t("title")}</h2>
        <div className="lg:col-span-7">
          <FaqList items={faqs} />
          <div className="mt-6">
            <AllLink href="/faq">{t("all")}</AllLink>
          </div>
        </div>
      </div>
    </Section>
  );
}
