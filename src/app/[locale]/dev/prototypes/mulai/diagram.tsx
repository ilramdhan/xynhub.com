import { getTranslations } from "next-intl/server";
import { Fragment } from "react";
import type { CaseStudy } from "@/server/api/generated";
import { layoutDiagram } from "./diagram-layout";
import styles from "./mulai.module.css";

export async function Diagram({ study }: { study: Pick<CaseStudy, "title" | "diagram"> }) {
  const t = await getTranslations("workDetail");
  const { hub, flows, loose, relations, attached, apart } = layoutDiagram(study.diagram);
  const label = new Map(study.diagram.nodes.map((node) => [node.id, node.label]));

  return (
    <div className={styles.diagram}>
      <div role="img" aria-label={t("diagram", { title: study.title })} className={styles.hub}>
        {hub && <p className={styles.hubLabel}>{hub.label}</p>}
        {flows.map((layers) => (
          <div
            key={layers[0]![0]!.id}
            className={layers.every((layer) => layer.length === 1) ? styles.chain : styles.fan}
          >
            {layers.map((layer, i) => (
              <Fragment key={layer[0]!.id}>
                {i > 0 && <Join from={layers[i - 1]!.length} />}
                <div className={styles.layer}>
                  {layer.map((node) => (
                    <div key={node.id} className={styles.cell}>
                      <span className={styles.node}>{node.label}</span>
                    </div>
                  ))}
                </div>
              </Fragment>
            ))}
          </div>
        ))}
        {loose.length > 0 && (
          <div className={styles.loose}>
            {loose.map((node) => (
              <span key={node.id} className={styles.node}>
                {node.label}
              </span>
            ))}
          </div>
        )}
      </div>
      <details className={styles.diagramText}>
        <summary>{t("diagramText")}</summary>
        <div>
          {hub && (
            <>
              <p>{t("diagramParts", { system: hub.label })}</p>
              <ul>
                {attached.map((node) => (
                  <li key={node.id}>{node.label}</li>
                ))}
              </ul>
            </>
          )}
          {relations.length > 0 && (
            <>
              <p>{t("diagramRelations")}</p>
              <ul>
                {relations.map(({ from, to }) => (
                  <li key={`${from} ${to}`}>
                    {t("diagramRelation", { from: label.get(from)!, to: label.get(to)! })}
                  </li>
                ))}
              </ul>
            </>
          )}
          {apart.length > 0 && <p>{apart.map((node) => node.label).join(", ")}</p>}
        </div>
      </details>
    </div>
  );
}

// ponytail: expects one node after each join, which the test guards for today's data. A layer with
// several targets needs a path per relation.
function Join({ from }: { from: number }) {
  return (
    <div className={styles.join}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        {Array.from({ length: from }, (_, i) => (
          <path key={i} pathLength={1} d={`M0 ${((i + 0.5) / from) * 100} H50 V50 H100`} />
        ))}
      </svg>
    </div>
  );
}
