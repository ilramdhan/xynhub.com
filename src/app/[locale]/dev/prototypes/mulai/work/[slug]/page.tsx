import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { getCaseStudies, getCaseStudy } from "@/server/api/content";
import { BASE, copy, personal, tones } from "../../copy";
import { Diagram } from "../../diagram";
import { guard } from "../../guard";
import styles from "../../mulai.module.css";
import { Shell } from "../../shell";

export const metadata: Metadata = {
  title: "Mulai dari Anda",
  robots: { index: false, follow: false },
};

const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

export default async function Page({
  params,
}: PageProps<"/[locale]/dev/prototypes/mulai/work/[slug]">) {
  const { locale: requested, slug } = await params;
  const locale = await guard(requested);
  const study = await getCaseStudy(locale, slug);
  if (!study) notFound();

  const [t, work, common, listed] = await Promise.all([
    getTranslations("workDetail"),
    getTranslations("work"),
    getTranslations("common"),
    getCaseStudies(locale),
  ]);
  const c = copy[locale];
  const own = personal.includes(slug);
  const all = listed.data;
  const next = all[(all.findIndex((item) => item.slug === slug) + 1) % all.length];

  const facts = [
    [t("role"), study.role],
    [t("client"), study.clientLabel],
    [t("industry"), work(`filter.industries.${study.industry}`)],
    [t("period"), study.period],
  ] as const;

  return (
    <Shell locale={locale} inWork>
      <div className={styles.caseHead}>
        <nav aria-label={common("breadcrumb")}>
          <ol className={styles.crumbs}>
            <li>
              <Link href={BASE}>{common("home")}</Link>
            </li>
            <li>
              <Link href="/work">{work("title")}</Link>
            </li>
            <li aria-current="page">{study.title}</li>
          </ol>
        </nav>
        <h1>{study.title}</h1>
        <div>
          <p className={styles.lead}>{study.summary}</p>
          <p className={styles.links}>
            <a href="#after">{c.toOutcome}</a>
          </p>
        </div>
      </div>

      <div className={styles.beforeRow}>
        <section
          className={styles.before}
          data-tone={tones[slug] ?? "sun"}
          aria-labelledby="before-title"
        >
          <h2 id="before-title" className={styles.huge}>
            {own ? c.whyMade : c.whenBefore}
          </h2>
          <p className={styles.statement}>{study.problem}</p>
        </section>
        <dl className={styles.facts}>
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section className={styles.bridge} aria-labelledby="bridge">
        <div>
          <h2 id="bridge" className={styles.big}>
            {own ? c.bridgePersonal : c.bridge}
          </h2>
          <p className={styles.lead}>{study.solution}</p>
        </div>
        <Diagram study={study} />
      </section>

      <div className={styles.afterRow}>
        <section
          id="after"
          tabIndex={-1}
          className={styles.after}
          data-tone="blue"
          aria-labelledby="after-title"
        >
          <h2 id="after-title" className={styles.huge}>
            {own ? c.gained : c.whenAfter}
          </h2>
          <ul>
            {study.outcomes.map((outcome) => (
              <li key={outcome}>{sentence(outcome)}</li>
            ))}
          </ul>
        </section>
        <section className={styles.inside} aria-labelledby="inside">
          <h2 id="inside">{c.inside}</h2>
          <h3>{t("features")}</h3>
          <ul>
            {study.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          <h3>{t("technologies")}</h3>
          <p>{study.technologies.join(", ")}</p>
        </section>
      </div>

      {next && next.slug !== slug && (
        <section
          className={styles.next}
          data-tone={tones[next.slug] ?? "sun"}
          aria-labelledby="next"
        >
          <h2 id="next">{t("next")}</h2>
          <Link
            href={`${BASE}/work/${next.slug}`}
            aria-label={work("view", { title: next.title })}
            className={`${styles.nextLink} ${styles.big}`}
          >
            {next.title}
          </Link>
          <p>{next.summary}</p>
        </section>
      )}
    </Shell>
  );
}
