import { useTranslations } from "next-intl";
import { SystemDiagram } from "./system-diagram";
import type { Diagram } from "./system-diagram-layout";

export function CaseStudyDiagram({ project }: { project: { title: string; diagram: Diagram } }) {
  const t = useTranslations("workDetail");
  return (
    <SystemDiagram
      diagram={project.diagram}
      labels={{
        title: t("diagram", { title: project.title }),
        text: t("diagramText"),
        parts: (system) => t("diagramParts", { system }),
        relations: t("diagramRelations"),
        relation: (from, to) => t("diagramRelation", { from, to }),
      }}
    />
  );
}
