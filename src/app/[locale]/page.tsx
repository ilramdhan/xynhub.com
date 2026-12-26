import { useTranslations } from "next-intl";

// Placeholder until P3-1.
export default function HomePage() {
  const t = useTranslations("home");

  return (
    <main>
      <h1 className="text-display">{t("title")}</h1>
    </main>
  );
}
