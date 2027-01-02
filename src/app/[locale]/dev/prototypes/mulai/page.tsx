import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  getCaseStudies,
  getCaseStudy,
  getFaqs,
  getService,
  getServices,
} from "@/server/api/content";
import { BASE, copy, problems } from "./copy";
import { Diagram } from "./diagram";
import { guard } from "./guard";
import styles from "./mulai.module.css";
import { Answer, Choice, StartLink } from "./picker";
import { Shell, whatsapp } from "./shell";

export const metadata: Metadata = {
  title: "Mulai dari Anda",
  robots: { index: false, follow: false },
};

const faqIds = [
  "project-cost",
  "start-project",
  "project-duration",
  "code-ownership",
  "existing-tech-stack",
];
const before = ["discovery", "proposal"] as const;
const after = ["kickoff", "development", "handover", "support"] as const;
const proven = ["fullStack", "scalable", "stack"] as const;
const promised = ["transparent", "local", "longTerm"] as const;
const technology = ["frontend", "backend", "data", "infrastructure", "monitoring"] as const;

export default async function Page({ params }: PageProps<"/[locale]/dev/prototypes/mulai">) {
  const locale = await guard((await params).locale);
  const c = copy[locale];
  const [t, common, tServices, tWork, detail, summaries, faqs, listed] = await Promise.all([
    getTranslations("home"),
    getTranslations("common"),
    getTranslations("services"),
    getTranslations("work"),
    getTranslations("workDetail"),
    getServices(locale),
    getFaqs(locale),
    getCaseStudies(locale),
  ]);
  const [services, studies] = await Promise.all([
    Promise.all(summaries.map(({ slug }) => getService(locale, slug))),
    Promise.all(listed.data.map(({ slug }) => getCaseStudy(locale, slug))),
  ]);
  const needs = services.filter((service) => service !== null);
  const work = new Map(
    studies.filter((study) => study !== null).map((study) => [study.slug, study]),
  );
  const situations = problems.flatMap(({ slug, service }) => {
    const study = work.get(slug);
    const fit = needs.find((need) => need.slug === service);
    return study && fit ? [{ study, fit }] : [];
  });
  const byId = (ids: string[]) => ids.flatMap((id) => faqs.find((faq) => faq.id === id) ?? []);

  return (
    <Shell locale={locale}>
      <div className={styles.opening}>
        <div className={styles.intro}>
          <h1>{t("title")}</h1>
          <p className={styles.lead}>{t("subtitle")}</p>
          <div className={styles.actions}>
            <StartLink className={`${styles.button} ${styles.inDock}`}>
              {common("startProject")}
            </StartLink>
            <Link href="/work" className={styles.buttonAlt}>
              {common("viewWork")}
            </Link>
          </div>
        </div>
        <section
          id="pilih"
          tabIndex={-1}
          aria-labelledby="question"
          data-tone="blue"
          className={styles.ask}
        >
          <h2 id="question" className={styles.huge}>
            {c.question}
          </h2>
          <h3 id="needs">{c.needs}</h3>
          <ul aria-labelledby="needs" className={styles.bricks}>
            {needs.map(({ slug, title }, i) => (
              <li key={slug}>
                <Choice slug={slug} first={i === 0}>
                  {c.choices[slug] ?? title}
                </Choice>
              </li>
            ))}
          </ul>
          <h3 id="situations">{c.problems}</h3>
          <ul aria-labelledby="situations" className={`${styles.bricks} ${styles.outlined}`}>
            {situations.map(({ study }) => (
              <li key={study.slug}>
                <Choice slug={study.slug}>{c.choices[study.slug]}</Choice>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className={styles.answers}>
        {needs.map((service, i) => {
          const related = service.relatedCaseStudySlugs.flatMap((slug) => work.get(slug) ?? []);
          return (
            <Answer key={service.slug} slug={service.slug} first={i === 0}>
              <div className={styles.answerMain}>
                <h2 id={`${service.slug}-title`} className={styles.big}>
                  {service.title}
                </h2>
                <p className={styles.lead}>{service.description}</p>
                <div className={styles.actions}>
                  <Link href={`/contact?service=${service.slug}`} className={styles.button}>
                    {common("startProject")}
                  </Link>
                  <a href={whatsapp(locale, service.title)} className={styles.buttonAlt}>
                    {common("whatsapp")}
                  </a>
                </div>
                <p className={styles.links}>
                  <Link href={`/services/${service.slug}`}>
                    {tServices("view", { name: service.title })}
                  </Link>
                  <a href="#pilih">{c.change}</a>
                </p>
              </div>
              <div className={styles.answerBlock}>
                <h3>{c.does}</h3>
                <ul className={styles.activities}>
                  {service.activities.map((activity) => (
                    <li key={activity}>{activity}</li>
                  ))}
                </ul>
                {service.technologies.length > 0 && <p>{service.technologies.join(", ")}</p>}
              </div>
              {related.length > 0 ? (
                <div className={styles.answerRest}>
                  <h3>{c.built}</h3>
                  <ul className={styles.cases}>
                    {related.map((study) => (
                      <li key={study.slug}>
                        <Link
                          href={`${BASE}/work/${study.slug}`}
                          aria-label={tWork("view", { title: study.title })}
                        >
                          {study.title}
                        </Link>
                        <span>{study.summary}</span>
                        <span>{study.role}</span>
                      </li>
                    ))}
                  </ul>
                  <p className={styles.links}>
                    <Link href="/work">{t("work.all")}</Link>
                  </p>
                </div>
              ) : (
                <div className={styles.answerRest}>
                  <h3>{c.asked}</h3>
                  <dl className={styles.asked}>
                    {byId(service.relatedFaqIds).map((faq) => (
                      <div key={faq.id}>
                        <dt>{faq.question}</dt>
                        <dd>{faq.answer}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className={styles.honest}>{c.noCase}</p>
                </div>
              )}
            </Answer>
          );
        })}

        {situations.map(({ study, fit }) => (
          <Answer key={study.slug} slug={study.slug}>
            <div className={styles.answerMain}>
              <h2 id={`${study.slug}-title`} className={styles.big}>
                {c.choices[study.slug]}
              </h2>
              <h3>{c.caseProblem}</h3>
              <p className={styles.lead}>{study.problem}</p>
            </div>
            <div className={styles.answerBlock}>
              <h3>{study.title}</h3>
              <p className={styles.lead}>{study.summary}</p>
              <p>
                {detail("role")}: {study.role}
              </p>
              <p className={styles.links}>
                <Link href={`${BASE}/work/${study.slug}`}>
                  {tWork("view", { title: study.title })}
                </Link>
              </p>
            </div>
            <div className={styles.answerRest}>
              <h3>{c.caseBuilt}</h3>
              <Diagram study={study} />
              <div className={styles.fit}>
                <div>
                  <h3>{fit.title}</h3>
                  <p>{fit.summary}</p>
                </div>
                <div className={styles.actions}>
                  <Link href={`/contact?service=${fit.slug}`} className={styles.button}>
                    {common("startProject")}
                  </Link>
                  <a href={whatsapp(locale, c.choices[study.slug])} className={styles.buttonAlt}>
                    {common("whatsapp")}
                  </a>
                </div>
              </div>
              <p className={styles.links}>
                <a href="#pilih">{c.change}</a>
              </p>
            </div>
          </Answer>
        ))}
      </div>

      <section className={styles.process} aria-labelledby="process">
        <h2 id="process" className={styles.big}>
          {t("process.title")}
        </h2>
        <div className={styles.processBefore}>
          <h3>{c.before}</h3>
          <ol>
            {before.map((step) => (
              <li key={step}>
                <h4>{t(`process.steps.${step}.title`)}</h4>
                <p>{t(`process.steps.${step}.body`)}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className={styles.processAfter} data-tone="blue">
          <h3>{c.after}</h3>
          <ol start={before.length + 1}>
            {after.map((step) => (
              <li key={step}>
                <h4>{t(`process.steps.${step}.title`)}</h4>
                <p>{t(`process.steps.${step}.body`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={styles.why} aria-labelledby="why">
        <h2 id="why" className={styles.big}>
          {t("why.title")}
        </h2>
        <div className={styles.proven}>
          {proven.map((point) => (
            <div key={point}>
              <h3>{t(`why.points.${point}.title`)}</h3>
              <p>{t(`why.points.${point}.body`)}</p>
              <p className={styles.proof}>{t(`why.points.${point}.proof`)}</p>
            </div>
          ))}
        </div>
        <div className={styles.promised}>
          {promised.map((point) => (
            <div key={point}>
              <h3>{t(`why.points.${point}.title`)}</h3>
              <p>{t(`why.points.${point}.body`)}</p>
            </div>
          ))}
        </div>
      </section>

      <div className={styles.closing}>
        <section className={styles.faq} aria-labelledby="faq">
          <h2 id="faq" className={styles.big}>
            {t("faq.title")}
          </h2>
          {byId(faqIds).map((faq) => (
            <details key={faq.id}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
          <p className={styles.links}>
            <Link href="/faq">{t("faq.all")}</Link>
          </p>
        </section>
        <section className={styles.tech} data-tone="sky" aria-labelledby="technology">
          <h2 id="technology">{t("technology.title")}</h2>
          <dl>
            {technology.map((group) => (
              <div key={group}>
                <dt>{t(`technology.${group}.title`)}</dt>
                <dd>{t(`technology.${group}.items`)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </Shell>
  );
}
