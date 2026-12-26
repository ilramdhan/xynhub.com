import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Section } from "@/components/layout/section";
import { DrawLines } from "@/components/motion/draw-lines";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHeader } from "@/components/sections/page-header";
import { SystemDiagram } from "@/components/sections/system-diagram";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/metadata";

export const revalidate = 3600;
export const dynamicParams = false;

const CONNECTED = ["business", "technology", "people"] as const;
const VALUES = ["connected", "extensible", "innovative", "trustworthy", "humanFirst"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta.about");
  return pageMetadata({ path: "/about", title: t("title"), description: t("description") });
}

export default function AboutPage() {
  const t = useTranslations("about");
  const common = useTranslations("common");
  const diagram = {
    nodes: [...CONNECTED, "xyn" as const].map((id) => ({ id, label: t(`name.nodes.${id}`) })),
    edges: CONNECTED.map((from) => ({ from, to: "xyn" })),
  };

  return (
    <>
      <PageHeader title={t("title")} lead={t("intro")} />

      <Section>
        <div className="grid grid-cols-1 gap-x-6 gap-y-6 wrap-anywhere lg:grid-cols-12">
          <h2 className="text-heading lg:col-span-5">{t("story.title")}</h2>
          <p className="max-w-[65ch] text-lead lg:col-span-7">{t("story.body")}</p>
        </div>
      </Section>

      <Section tone="surface">
        <h2 className="text-heading">{t("name.title")}</h2>
        <div className="mt-8 grid grid-cols-1 items-center gap-12 wrap-anywhere lg:mt-12 lg:grid-cols-[5fr_7fr]">
          <div className="max-w-[65ch] space-y-4">
            <p>{t("name.extended")}</p>
            <p>{t("name.synaptic")}</p>
            <p className="text-lead font-medium">{t("name.combined")}</p>
          </div>
          {/* Three edges into one node, so there are no relations between modules to list. */}
          <DrawLines>
            <SystemDiagram
              diagram={diagram}
              labels={{
                title: t("name.diagram"),
                text: t("name.diagramText"),
                parts: (system) => t("name.diagramParts", { system }),
                relations: "",
                relation: () => "",
              }}
            />
          </DrawLines>
        </div>
      </Section>

      <Section>
        <h2 className="text-heading">{t("founder.title")}</h2>
        <div className="mt-8 max-w-[65ch] wrap-anywhere">
          <h3 className="text-title">{t("founder.name")}</h3>
          <p className="text-muted-foreground">{t("founder.role")}</p>
          <p className="mt-4 text-lead">{t("founder.body")}</p>
          <Button
            asChild
            variant="link"
            className="mt-4 h-auto min-h-11 border-0 whitespace-normal"
          >
            <Link href="/work">{common("viewWork")}</Link>
          </Button>
        </div>
      </Section>

      <Section tone="surface">
        <div className="grid grid-cols-1 gap-12 wrap-anywhere lg:grid-cols-[7fr_5fr]">
          <div>
            <h2 className="text-heading">{t("vision.title")}</h2>
            <p className="mt-6 max-w-[55ch] text-lead">{t("vision.body")}</p>
          </div>
          <div className="lg:pt-2">
            <h2 className="text-title">{t("mission.title")}</h2>
            <p className="mt-3 max-w-[65ch] text-muted-foreground">{t("mission.body")}</p>
          </div>
        </div>
      </Section>

      <Section>
        <h2 className="text-heading">{t("values.title")}</h2>
        <dl className="mt-8 lg:mt-12">
          {VALUES.map((value) => (
            <div
              key={value}
              className="grid grid-cols-1 gap-x-6 gap-y-1 border-t py-6 wrap-anywhere md:grid-cols-12 md:items-baseline"
            >
              <dt className="text-title md:col-span-5">{t(`values.${value}.title`)}</dt>
              <dd className="max-w-[65ch] text-muted-foreground md:col-span-7">
                {t(`values.${value}.body`)}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <CtaBand />
    </>
  );
}
