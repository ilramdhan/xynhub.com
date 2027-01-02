import { PlusIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  getCaseStudies,
  getCaseStudy,
  getFaqs,
  getService,
  getServices,
} from "@/server/api/content";
import { copy } from "./copy";
import { centerOf } from "./diagram";
import { guard, HOME, noindex } from "./guard";
import s from "./indeks.module.css";

export const metadata = noindex;

const FAQS = [
  "project-cost",
  "start-project",
  "project-duration",
  "code-ownership",
  "existing-tech-stack",
];
const STEPS = ["discovery", "proposal", "kickoff", "development", "handover", "support"] as const;
const PROVEN = ["fullStack", "scalable", "stack"] as const;
const PLAIN = ["transparent", "local", "longTerm"] as const;
const TECH = ["frontend", "backend", "data", "infrastructure", "monitoring"] as const;

export default async function IndeksHome() {
  await guard();
  const locale = await getLocale();
  const c = copy[locale];
  const [t, common, detail, serviceDetail, view, services, studies, faqs] = await Promise.all([
    getTranslations("home"),
    getTranslations("common"),
    getTranslations("workDetail"),
    getTranslations("serviceDetail"),
    getTranslations(),
    getServices(locale).then((list) => Promise.all(list.map((x) => getService(locale, x.slug)))),
    getCaseStudies(locale).then(({ data }) =>
      Promise.all(data.map((x) => getCaseStudy(locale, x.slug))),
    ),
    getFaqs(locale),
  ]);
  const work = studies.filter((x) => x !== null);
  const offers = services
    .filter((x) => x !== null)
    .map((offer) => ({
      ...offer,
      proof: work.filter(({ slug }) => offer.relatedCaseStudySlugs.includes(slug)),
    }));
  // The position in this list links a radio button to its rows, see `data-s` in the CSS.
  const proven = offers.filter(({ proof }) => proof.length > 0);

  return (
    <>
      <div className={s.opening}>
        <h1>{t("title")}</h1>
        <div>
          <p>{t("subtitle")}</p>
          <div className={s.actions}>
            <Link className={s.primary} href="/contact">
              {common("startProject")}
            </Link>
            <Link className={s.secondary} href="/work">
              {common("viewWork")}
            </Link>
          </div>
        </div>
      </div>

      <section className={s.work} aria-labelledby="proyek">
        <div className={s.head}>
          <h2 id="proyek">{t("work.title")}</h2>
          <p>{t("work.body")}</p>
        </div>

        <fieldset className={s.highlight}>
          <legend>{c.highlight}</legend>
          <label>
            <input type="radio" name="sorot" value="none" defaultChecked />
            {c.none}
          </label>
          {proven.map(({ slug, title, proof }, index) => (
            <label key={slug}>
              <input type="radio" name="sorot" value={index} />
              {title} ({view("work.count", { count: proof.length })})
            </label>
          ))}
        </fieldset>

        <div className={`${s.workGrid} ${s.columns}`} aria-hidden>
          <span>{c.project}</span>
          <span>{detail("client")}</span>
          <span>{detail("role")}</span>
          <span>{detail("period")}</span>
        </div>
        <ul className={s.rows}>
          {work.map((study) => {
            const center = centerOf(study.diagram);
            const related = proven.filter(({ proof }) => proof.includes(study));
            return (
              <li key={study.slug} data-s={related.map((x) => proven.indexOf(x)).join(" ")}>
                <details>
                  <summary className={s.workGrid}>
                    <h3 className={s.rowTitle}>
                      {study.title} <span className={s.match}>{c.match}</span>
                    </h3>
                    <span>
                      <span className={s.sr}>{detail("client")}: </span>
                      {study.clientLabel}
                    </span>
                    <span>
                      <span className={s.sr}>{detail("role")}: </span>
                      {study.role}
                    </span>
                    <span className={s.period}>
                      <span className={s.sr}>{detail("period")}: </span>
                      {study.period}
                    </span>
                    <PlusIcon aria-hidden className={s.plus} />
                  </summary>
                  <div className={`${s.workGrid} ${s.panel}`}>
                    <div>
                      <p>{study.summary}</p>
                      <Link className={s.more} href={`${HOME}/work/${study.slug}`}>
                        {view("work.view", { title: study.title })}
                      </Link>
                    </div>
                    <div>
                      <h4>{c.parts}</h4>
                      <ul>
                        {study.diagram.nodes
                          .filter(({ id }) => id !== center)
                          .map(({ id, label }) => (
                            <li key={id}>{label}</li>
                          ))}
                      </ul>
                    </div>
                    {related.length > 0 && (
                      <div className={s.panelWide}>
                        <h4>{c.relatedServices}</h4>
                        <ul>
                          {related.map(({ slug, title }) => (
                            <li key={slug}>{title}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
        <Link className={s.more} href="/work">
          {t("work.all")}
        </Link>
      </section>

      <section aria-labelledby="layanan">
        <div className={s.head}>
          <h2 id="layanan">{t("services.title")}</h2>
        </div>
        <div className={`${s.serviceGrid} ${s.columns}`} aria-hidden>
          <span>{c.service}</span>
          <span>{c.summary}</span>
          <span>{serviceDetail("activities")}</span>
        </div>
        <ul className={s.rows}>
          {offers.map((offer) => (
            <li key={offer.slug} className={`${s.serviceGrid} ${s.service}`}>
              <h3>
                <Link
                  href={`/services/${offer.slug}`}
                  aria-label={view("services.view", { name: offer.title })}
                >
                  {offer.title}
                </Link>
              </h3>
              <p>{offer.summary}</p>
              <div>
                <p>
                  <span className={s.sr}>{serviceDetail("activities")}: </span>
                  {offer.activities.join(", ")}
                </p>
                {offer.proof.length > 0 && (
                  <p>
                    {serviceDetail("caseStudies")}:{" "}
                    {offer.proof.map(({ slug, title }, index) => (
                      <span key={slug}>
                        {index > 0 && ", "}
                        <Link href={`${HOME}/work/${slug}`}>{title}</Link>
                      </span>
                    ))}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
        <Link className={s.more} href="/services">
          {t("services.all")}
        </Link>
      </section>

      <section className={s.entry} aria-labelledby="proses">
        <h2 id="proses">{t("process.title")}</h2>
        <ol className={s.steps}>
          {STEPS.map((step) => (
            <li key={step}>
              <h3>{t(`process.steps.${step}.title`)}</h3>
              <p>{t(`process.steps.${step}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={s.entry} aria-labelledby="alasan">
        <h2 id="alasan">{t("why.title")}</h2>
        <ul className={s.pairs}>
          {PROVEN.map((point) => (
            <li key={point}>
              <h3>{t(`why.points.${point}.title`)}</h3>
              <div>
                <p>{t(`why.points.${point}.body`)}</p>
                <p className={s.proof}>{t(`why.points.${point}.proof`)}</p>
              </div>
            </li>
          ))}
          {PLAIN.map((point) => (
            <li key={point}>
              <h3>{t(`why.points.${point}.title`)}</h3>
              <p>{t(`why.points.${point}.body`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={s.entry} aria-labelledby="teknologi">
        <h2 id="teknologi">{t("technology.title")}</h2>
        <ul className={`${s.pairs} ${s.tight}`}>
          {TECH.map((group) => (
            <li key={group}>
              <h3>{t(`technology.${group}.title`)}</h3>
              <p>{t(`technology.${group}.items`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={s.entry} aria-labelledby="tanya">
        <h2 id="tanya">{t("faq.title")}</h2>
        <div>
          {FAQS.map((id) => faqs.find((faq) => faq.id === id))
            .filter((faq) => faq !== undefined)
            .map(({ id, question, answer }) => (
              <details key={id} className={s.faq}>
                <summary>
                  <h3>{question}</h3>
                  <PlusIcon aria-hidden className={s.plus} />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          <Link className={s.more} href="/faq">
            {t("faq.all")}
          </Link>
        </div>
      </section>
    </>
  );
}
