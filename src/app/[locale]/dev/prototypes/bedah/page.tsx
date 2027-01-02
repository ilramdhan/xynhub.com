import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCaseStudies, getCaseStudy, getFaqs, getServices } from "@/server/api/content";
import { Closing } from "./closing";
import { base, copy } from "./copy";
import { guard } from "./guard";
import { Plan, System } from "./system";
import s from "./bedah.module.css";

/** Attendance and payroll need no dictionary, and the founder built all of it. */
const FEATURED = "semi-erp-manufacturing";
const FAQS = [
  "project-cost",
  "start-project",
  "project-duration",
  "code-ownership",
  "existing-tech-stack",
];
const STEPS = ["discovery", "proposal", "kickoff", "development", "handover", "support"] as const;
const PROVEN = ["fullStack", "scalable", "stack"] as const;
const TECH = ["frontend", "backend", "data", "infrastructure", "monitoring"] as const;

export async function generateMetadata(): Promise<Metadata> {
  return { title: copy(await getLocale()).title, robots: { index: false, follow: false } };
}

export default async function BedahHome() {
  await guard();
  const locale = await getLocale();
  const t = await getTranslations();
  const c = copy(locale);
  const [featured, cases, services, allFaqs] = await Promise.all([
    getCaseStudy(locale, FEATURED),
    getCaseStudies(locale).then(({ data }) =>
      Promise.all(
        data.filter(({ slug }) => slug !== FEATURED).map(({ slug }) => getCaseStudy(locale, slug)),
      ),
    ),
    getServices(locale),
    getFaqs(locale),
  ]);
  const others = cases.filter((study) => study !== null);
  const faqs = FAQS.flatMap((id) => allFaqs.find((faq) => faq.id === id) ?? []);

  return (
    <>
      <section className={`${s.wrap} ${s.hero}`}>
        <h1>{t("home.title")}</h1>
        <div>
          <p>{t("home.subtitle")}</p>
          <div className={s.actions}>
            <Link href="/contact" className={s.primary}>
              {t("common.startProject")}
            </Link>
            <Link href="/work" className={s.secondary}>
              {t("common.viewWork")}
            </Link>
          </div>
        </div>
      </section>

      {featured && (
        <section className={`${s.wrap} ${s.study}`}>
          <div className={s.pair}>
            <h2>{c.problem}</h2>
            <p>{featured.problem}</p>
          </div>
          <div className={s.stage}>
            <System study={featured} />
          </div>
          <div className={s.pair}>
            <h3>{c.builder}</h3>
            <div>
              <p>{featured.solution}</p>
              <dl className={s.role}>
                <dt>{t("workDetail.role")}</dt>
                <dd>{featured.role}</dd>
              </dl>
              <Link href={`${base}/work/${featured.slug}`} className={s.secondary}>
                {c.read}
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className={`${s.wrap} ${s.section}`}>
        <div className={s.pair}>
          <h2>{c.others}</h2>
          <p>{c.othersBody}</p>
        </div>
        <ul className={s.shelf}>
          {others.map((study) => (
            <li key={study.slug}>
              <Plan diagram={study.diagram} />
              <h3>
                <Link
                  href={`${base}/work/${study.slug}`}
                  aria-label={t("work.view", { title: study.title })}
                >
                  {study.title}
                </Link>
              </h3>
              <p>{study.clientLabel}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${s.wrap} ${s.section}`}>
        <h2>{t("home.services.title")}</h2>
        <div className={s.services}>
          {[true, false].map((main) => (
            <ul key={String(main)} className={main ? s.mainServices : s.moreServices}>
              {services
                .filter((service) => service.featured === main)
                .map((service) => (
                  <li key={service.slug}>
                    <h3>
                      <Link
                        href={`/services/${service.slug}`}
                        aria-label={t("services.view", { name: service.title })}
                      >
                        {service.title}
                      </Link>
                    </h3>
                    <p>{service.summary}</p>
                  </li>
                ))}
            </ul>
          ))}
        </div>
        <h3 className={s.techTitle}>{t("home.technology.title")}</h3>
        <dl className={s.tech}>
          {TECH.map((group) => (
            <div key={group}>
              <dt>{t(`home.technology.${group}.title`)}</dt>
              <dd>{t(`home.technology.${group}.items`)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={`${s.wrap} ${s.section}`}>
        <h2>{t("home.why.title")}</h2>
        <ul className={s.proofs}>
          {PROVEN.map((point) => (
            <li key={point} className={s.pair}>
              <h3>{t(`home.why.points.${point}.title`)}</h3>
              <div>
                <p>{t(`home.why.points.${point}.proof`)}</p>
                <p className={s.soft}>{t(`home.why.points.${point}.body`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${s.wrap} ${s.section}`}>
        <h2>{t("home.process.title")}</h2>
        <ol className={s.steps}>
          {STEPS.map((step) => (
            <li key={step}>
              <h3>{t(`home.process.steps.${step}.title`)}</h3>
              <p>{t(`home.process.steps.${step}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={`${s.wrap} ${s.section} ${s.pair}`}>
        <h2>{t("home.faq.title")}</h2>
        <div>
          {faqs.map((faq) => (
            <details key={faq.id} className={s.faq}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
          <Link href="/faq" className={s.secondary}>
            {t("home.faq.all")}
          </Link>
        </div>
      </section>

      <Closing />
    </>
  );
}
