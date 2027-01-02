"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import "./picker.css";

const VARIANTS = [
  { slug: "bedah", name: "Bedah Kasus" },
  { slug: "indeks", name: "Indeks" },
  // The dock of this one sits at the bottom, so the picker moves up.
  { slug: "mulai", name: "Mulai dari Anda", top: true },
];

export function Picker() {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const current = VARIANTS.findIndex(({ slug }) => pathname.includes(`/prototypes/${slug}`));

  useLayoutEffect(() => {
    const move = () => {
      const item = nav.current?.querySelector<HTMLElement>("[data-active]");
      if (!item || !highlight.current) return;
      highlight.current.style.width = `${item.offsetWidth}px`;
      highlight.current.style.transform = `translateX(${item.offsetLeft}px)`;
    };
    move();
    window.addEventListener("resize", move);
    return () => window.removeEventListener("resize", move);
  }, [current]);

  // A full load, because each variant hides the site shell with its own global CSS and two of
  // them must never be on the page together. The URL keeps the choice and the open case study.
  const go = (index: number) => {
    const slug = VARIANTS.at(index % VARIANTS.length)?.slug;
    window.location.assign(pathname.replace(/(\/prototypes\/)[^/]+/, `$1${slug}`));
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return;
      const number = Number(event.key);
      if (number >= 1 && number <= VARIANTS.length) go(number - 1);
      else if (event.key === "ArrowRight") go(current + 1);
      else if (event.key === "ArrowLeft") go(current - 1);
      else if (event.key === "r" || event.key === "R") window.location.reload();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  if (current < 0) return null;
  return (
    <nav
      ref={nav}
      className="proto-picker"
      aria-label="Prototype variants"
      data-position={VARIANTS[current]?.top && "top"}
    >
      <span ref={highlight} className="proto-picker-highlight" aria-hidden="true" />
      {VARIANTS.map(({ slug, name }, index) => (
        <button
          key={slug}
          type="button"
          className="proto-picker-item"
          data-active={index === current ? "" : undefined}
          aria-current={index === current ? "true" : undefined}
          onClick={() => go(index)}
        >
          {name}
        </button>
      ))}
      <span className="proto-picker-divider" aria-hidden="true" />
      <button
        type="button"
        className="proto-picker-item proto-picker-replay"
        aria-label="Replay animation (R)"
        onClick={() => window.location.reload()}
      >
        ↻
      </button>
    </nav>
  );
}
