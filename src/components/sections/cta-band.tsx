import { useTranslations } from "next-intl";
import { Container } from "@/components/layout/container";
import { Magnetic } from "@/components/motion/magnetic";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

// Lets a label wrap when it does not fit, for example at 320px with enlarged text.
const wrap = "h-auto min-h-13 max-w-full shrink py-3 text-center whitespace-normal";

/** `service` is preselected in the contact form. */
export function CtaBand({ service }: { service?: string }) {
  const t = useTranslations("layout.ctaBand");
  const common = useTranslations("common");

  return (
    // The default focus ring has the same color as the band.
    <section className="bg-primary py-section text-primary-foreground [--ring:var(--primary-foreground)]">
      <Container>
        {/* "Memperluas" at the display size is wider than a phone and would break mid-word. */}
        <h2 className="max-w-4xl text-heading md:text-display">{t("title")}</h2>
        <div className="mt-8 flex flex-col gap-8 lg:mt-12 lg:flex-row lg:items-end lg:justify-between">
          <p className="max-w-xl text-lead">{t("body")}</p>
          <div className="flex flex-col gap-4 sm:flex-row lg:shrink-0">
            <Magnetic>
              <Button
                asChild
                size="lg"
                className={cn(
                  wrap,
                  "bg-primary-foreground text-primary hover:bg-primary-foreground/90 hover:text-primary-hover",
                )}
              >
                <Link href={service ? { pathname: "/contact", query: { service } } : "/contact"}>
                  {common("startProject")}
                </Link>
              </Button>
            </Magnetic>
            <Button
              asChild
              size="lg"
              variant="outline"
              className={cn(
                wrap,
                "border-primary-foreground text-primary-foreground hover:bg-primary-hover",
              )}
            >
              <a href={site.whatsapp.href}>{common("whatsapp")}</a>
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
