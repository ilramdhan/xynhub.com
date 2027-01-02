import { useTranslations } from "next-intl";
import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import s from "./bedah.module.css";

export function Closing() {
  const t = useTranslations("layout.ctaBand");
  const common = useTranslations("common");
  return (
    <section className={`${s.wrap} ${s.closing}`}>
      <h2>{t("title")}</h2>
      <div>
        <p>{t("body")}</p>
        <div className={s.actions}>
          <Link href="/contact" className={s.primary}>
            {common("startProject")}
          </Link>
          <a href={site.whatsapp.href} className={s.secondary}>
            {common("whatsapp")}
          </a>
        </div>
      </div>
    </section>
  );
}
