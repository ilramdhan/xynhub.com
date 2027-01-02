import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { getCaseStudies, getCaseStudy, getService, getServices } from "@/server/api/content";
import { copy } from "../../copy";
import { Diagram } from "../../diagram";
import { guard, HOME, noindex } from "../../guard";
import s from "../../indeks.module.css";

export const metadata = noindex;

const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

export default async function IndeksCase({ params }: { params: Promise<{ slug: string }> }) {
  await guard();
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  const study = await getCaseStudy(locale, slug);
  if (!study) notFound();

  const c = copy[locale];
  const [t, all, list, services] = await Promise.all([
    getTranslations("workDetail"),
    getTranslations(),
    getCaseStudies(locale).then(({ data }) => data),
    getServices(locale).then((found) => Promise.all(found.map((x) => getService(locale, x.slug)))),
  ]);
  const next = list[(list.findIndex((x) => x.slug === slug) + 1) % list.length];
  const related = services.filter((x) => x?.relatedCaseStudySlugs.includes(slug));

  return (
    <article>
      <nav className={s.crumbs} aria-label={all("common.breadcrumb")}>
        <ol>
          <li>
            <Link href={HOME}>{all("common.home")}</Link>
          </li>
          <li>
            <Link href="/work">{all("work.title")}</Link>
          </li>
          <li aria-current="page">{study.title}</li>
        </ol>
      </nav>
      <div className={s.caseOpening}>
        <h1>{study.title}</h1>
        <p>{study.summary}</p>
      </div>

      <section className={`${s.sheet} ${s.outcomes}`} aria-labelledby="dampak">
        <h2 id="dampak">{t("outcomes")}</h2>
        <ul>
          {study.outcomes.map((outcome) => (
            <li key={outcome}>{sentence(outcome)}</li>
          ))}
        </ul>
      </section>
      <dl className={s.facts}>
        {(
          [
            ["client", study.clientLabel],
            ["role", study.role],
            ["period", study.period],
            ["industry", all(`work.filter.industries.${study.industry}`)],
          ] as const
        ).map(([key, value]) => (
          <div key={key} className={s.sheet}>
            <dt>{t(key)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <section className={s.sheet} aria-labelledby="masalah">
        <h2 id="masalah">{t("problem")}</h2>
        <p>{study.problem}</p>
      </section>
      <section className={s.sheet} aria-labelledby="solusi">
        <h2 id="solusi">{t("solution")}</h2>
        <p>{study.solution}</p>
      </section>
      <section className={s.sheet} aria-labelledby="fitur">
        <h2 id="fitur">{t("features")}</h2>
        <ul className={s.features}>
          {study.features.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
      </section>
      <section className={s.sheet} aria-labelledby="teknologi">
        <h2 id="teknologi">{t("technologies")}</h2>
        <p>{study.technologies.join(", ")}</p>
      </section>
      {related.length > 0 && (
        <section className={s.sheet} aria-labelledby="terkait">
          <h2 id="terkait">{c.relatedServices}</h2>
          <ul className={s.links}>
            {related.map(
              (service) =>
                service && (
                  <li key={service.slug}>
                    <Link href={`/services/${service.slug}`}>{service.title}</Link>
                  </li>
                ),
            )}
          </ul>
        </section>
      )}

      <section className={s.appendix} aria-labelledby="diagram">
        <h2 id="diagram">{c.diagram}</h2>
        <Diagram diagram={study.diagram} title={study.title} />
      </section>

      {next && next.slug !== slug && (
        <section className={s.sheet} aria-labelledby="berikutnya">
          <h2 id="berikutnya">{t("next")}</h2>
          <div className={s.next}>
            <h3>
              <Link
                href={`${HOME}/work/${next.slug}`}
                aria-label={all("work.view", { title: next.title })}
              >
                {next.title}
              </Link>
            </h3>
            <p>{next.summary}</p>
          </div>
        </section>
      )}
    </article>
  );
}
