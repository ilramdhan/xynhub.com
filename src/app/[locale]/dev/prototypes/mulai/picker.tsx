"use client";

import { CheckIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { useSyncExternalStore } from "react";
import { Link } from "@/i18n/navigation";
import { problems, tones } from "./copy";
import styles from "./mulai.module.css";

// The choice lives in the hash, so it can be shared and the back button works. The last valid one is
// kept, because "change my choice" moves the hash back to the question.
let picked: string | null = null;

function read() {
  const slug = window.location.hash.slice(1);
  if (!slug) picked = null;
  else if (Object.hasOwn(tones, slug)) picked = slug;
  return picked;
}

function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => {
    window.removeEventListener("hashchange", listener);
    picked = null;
  };
}

const usePicked = () => useSyncExternalStore(subscribe, read, () => null);

/** A plain anchor: next/link does not update `:target`, which the styles use. */
export function Choice({
  slug,
  first,
  children,
}: {
  slug: string;
  first?: boolean;
  children: ReactNode;
}) {
  const choice = usePicked();
  const current = choice ? choice === slug : first;
  return (
    <a href={`#${slug}`} aria-current={current ? "true" : undefined} className={styles.choice}>
      <CheckIcon aria-hidden />
      {children}
    </a>
  );
}

/** Takes the focus when its choice is followed, as the target of the link. */
export function Answer({
  slug,
  first,
  children,
}: {
  slug: string;
  first?: boolean;
  children: ReactNode;
}) {
  const choice = usePicked();
  const shown = choice ? choice === slug : first;
  return (
    <section
      id={slug}
      tabIndex={-1}
      aria-labelledby={`${slug}-title`}
      data-tone={tones[slug]}
      data-shown={shown || undefined}
      className={styles.answer}
    >
      {children}
    </section>
  );
}

/** Carries the chosen need to the contact form. */
export function StartLink(props: Omit<ComponentProps<typeof Link>, "href">) {
  const choice = usePicked();
  const service = problems.find(({ slug }) => slug === choice)?.service ?? choice;
  return <Link href={service ? `/contact?service=${service}` : "/contact"} {...props} />;
}
