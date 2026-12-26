import { useTranslations } from "next-intl";

// Unknown locales such as /foo.bar get the prerendered 404 instead of a cacheable empty one.
// Not in the layout: there it would also block slugs published after the build.
export const dynamicParams = false;

// Placeholder until P3-1.
export default function HomePage() {
  const t = useTranslations("home");

  return (
    <main>
      <h1 className="text-display">{t("title")}</h1>
    </main>
  );
}
