import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { getCaseStudies, getCaseStudy } from "@/server/api/content";
import { Closing } from "../../closing";
import { base, copy, sentence } from "../../copy";
import { guard } from "../../guard";
import { Plan, System } from "../../system";
import s from "../../bedah.module.css";

type Props = PageProps<"/[locale]/dev/prototypes/bedah/work/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const study = await getCaseStudy(await getLocale(), (await params).slug);
  return { title: study?.title, robots: { index: false, follow: false } };
}

export default async function BedahCase({ params }: Props) {
  await guard();
  const { slug } = await params;
  const locale = await getLocale();
  const [study, { data: all }] = await Promise.all([
    getCaseStudy(locale, slug),
    getCaseStudies(locale),
  ]);
  if (!study) notFound();
  const t = await getTranslations();
  const c = copy(locale);

  const following = all[(all.findIndex((item) => item.slug === slug) + 1) % all.length];
  const next =
    following && following.slug !== slug ? await getCaseStudy(locale, following.slug) : null;
  const facts = [
    ["client", study.clientLabel],
    ["role", study.role],
    ["industry", t(`work.filter.industries.${study.industry}`)],
    ["period", study.period],
  ] as const;

  return (
    <article>
      <header className={`${s.wrap} ${s.opening}`}>
        <nav aria-label={t("common.breadcrumb")} className={s.crumbs}>
          <ol>
            <li>
              <Link href={base}>{t("common.home")}</Link>
            </li>
            <li>
              <Link href="/work">{t("work.title")}</Link>
            </li>
            <li aria-current="page">{study.title}</li>
          </ol>
        </nav>
        <h1>{study.title}</h1>
        <div>
          <div>
            <p>{study.summary}</p>
            {study.outcomes[0] && (
              <p className={s.result}>
                <strong>{c.outcome}:</strong> {sentence(study.outcomes[0])}
              </p>
            )}
          </div>
          <dl className={s.facts}>
            {facts.map(([key, value]) => (
              <div key={key}>
                <dt>{t(`workDetail.${key}`)}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <section className={`${s.wrap} ${s.problem}`}>
        <h2>{t("workDetail.problem")}</h2>
        <p>{study.problem}</p>
      </section>

      <div className={`${s.wrap} ${s.spine}`}>
        <div className={s.spineStage}>
          <System study={study} />
        </div>
        <div className={s.spineText}>
          <section>
            <h2>{t("workDetail.solution")}</h2>
            <p>{study.solution}</p>
          </section>
          {study.features.length > 0 && (
            <section>
              <h2>{t("workDetail.features")}</h2>
              <ul>
                {study.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </section>
          )}
          {study.technologies.length > 0 && (
            <section>
              <h2>{t("workDetail.technologies")}</h2>
              <p>{new Intl.ListFormat(locale).format(study.technologies)}</p>
            </section>
          )}
        </div>
      </div>

      {study.outcomes.length > 0 && (
        <section className={`${s.wrap} ${s.section} ${s.pair}`}>
          <h2>{t("workDetail.outcomes")}</h2>
          <ul className={s.outcomes}>
            {study.outcomes.map((outcome) => (
              <li key={outcome}>{sentence(outcome)}</li>
            ))}
          </ul>
        </section>
      )}

      {next && (
        <section className={`${s.wrap} ${s.section} ${s.pair}`}>
          <h2>{t("workDetail.next")}</h2>
          <div className={s.next}>
            <Plan diagram={next.diagram} />
            <div>
              <h3>
                <Link
                  href={`${base}/work/${next.slug}`}
                  aria-label={t("work.view", { title: next.title })}
                >
                  {next.title}
                </Link>
              </h3>
              <p>{next.summary}</p>
            </div>
          </div>
        </section>
      )}

      <Closing />
    </article>
  );
}
