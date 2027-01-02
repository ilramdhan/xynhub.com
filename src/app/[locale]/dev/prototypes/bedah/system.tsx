import { type Locale, useLocale, useTranslations } from "next-intl";
import type { CaseStudy } from "@/server/api/generated";
import { copy, fill } from "./copy";
import { left, linePath, PART, readDiagram } from "./diagram";
import { Plate } from "./plate";
import s from "./bedah.module.css";

const join = (locale: Locale, values: string[]) => new Intl.ListFormat(locale).format(values);

/** The diagram to explore, and the same content as text. */
export function System({ study }: { study: Pick<CaseStudy, "title" | "diagram"> }) {
  const locale = useLocale();
  const t = useTranslations("workDetail");
  const c = copy(locale);
  const { hub, parts, links, cols, rows, outside } = readDiagram(study.diagram);
  const label = new Map(parts.map((part) => [part.id, part.label]));
  const list = (ids: string[]) =>
    join(
      locale,
      ids.map((id) => label.get(id)!),
    );
  const system = hub ?? study.title;

  return (
    <>
      <Plate
        name={t("diagram", { title: study.title })}
        hub={hub}
        inside={fill(links.length ? c.inside : c.insideOnly, { system })}
        hint={c.hint}
        hintTouch={c.hintTouch}
        cols={cols}
        rows={rows}
        links={links}
        parts={parts.map((part) => ({
          ...part,
          note:
            [
              part.from.length && fill(c.from, { list: list(part.from) }),
              part.to.length && fill(c.to, { list: list(part.to) }),
            ]
              .filter(Boolean)
              .join(" ") || c.alone,
        }))}
      />
      <details className={s.asText}>
        <summary>{t("diagramText")}</summary>
        <div>
          {hub && (
            <>
              <p>{t("diagramParts", { system: hub })}</p>
              <ul>
                {parts
                  .filter((part) => !outside.includes(part.label))
                  .map((part) => (
                    <li key={part.id}>{part.label}</li>
                  ))}
              </ul>
            </>
          )}
          {links.length > 0 && (
            <>
              <p>{t("diagramRelations")}</p>
              <ul>
                {links.map(({ from, to }) => (
                  <li key={`${from} ${to}`}>
                    {t("diagramRelation", { from: label.get(from)!, to: label.get(to)! })}
                  </li>
                ))}
              </ul>
            </>
          )}
          {outside.length > 0 && <p>{fill(c.outside, { system, list: join(locale, outside) })}</p>}
        </div>
      </details>
    </>
  );
}

/** The plan of a system without words, drawn from the same data. */
export function Plan({ diagram }: Pick<CaseStudy, "diagram">) {
  const { parts, links, cols, rows } = readDiagram(diagram);
  const at = new Map(parts.map((part) => [part.id, part]));
  return (
    <svg className={s.plan} viewBox={`0 12 ${cols * 100} ${rows * 56 - 24}`} aria-hidden="true">
      <g transform="scale(1 .56)">
        {links.map(({ from, to }) => (
          <path key={`${from} ${to}`} d={linePath(cols, at.get(from)!, at.get(to)!)} />
        ))}
        {parts.map(({ id, col, row }) => (
          <rect
            key={id}
            x={left(col, cols) * 100}
            y={row * 100 + 22}
            width={PART * 100}
            height={56}
          />
        ))}
      </g>
    </svg>
  );
}
