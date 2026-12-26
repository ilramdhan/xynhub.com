"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useEffectEvent, useRef, useState } from "react";

type Props = {
  legend: string;
  /** `count` is the whole sentence that announces the result of this choice. */
  all: { label: string; count: string };
  options: { value: string; label: string; count: string }[];
  /** Rendered on the server, one list item each. */
  items: { key: string; industry: string; node: React.ReactNode }[];
};

/** Narrows the list to the industry in the URL. The static HTML lists everything. */
export function IndustryFilter({ legend, all, options, items }: Props) {
  const [industry, setIndustry] = useState("");
  const fieldset = useRef<HTMLFieldSetElement>(null);
  const choices = [{ value: "", ...all }, ...options];
  const current = choices.find(({ value }) => value === industry) ?? choices[0]!;

  // Not the router: the page is the same, only the visible items change.
  const select = (value: string) => {
    setIndustry(value);
    const url = new URL(window.location.href);
    if (value) url.searchParams.set("industry", value);
    else url.searchParams.delete("industry");
    window.history.replaceState(null, "", url);
  };

  // A choice made before the scripts ran wins over the URL.
  const start = (fromUrl: string) => {
    const checked = fieldset.current?.querySelector<HTMLInputElement>(":checked")?.value;
    if (checked) select(checked);
    else setIndustry(fromUrl);
  };

  return (
    <>
      {/* Alone in its boundary: useSearchParams makes React discard the static HTML around it. */}
      <Suspense>
        <UrlIndustry onStart={start} onChange={setIndustry} />
      </Suspense>
      {/* Does nothing without JavaScript. */}
      <fieldset ref={fieldset} className="noscript:hidden">
        <legend className="mb-3 font-medium">{legend}</legend>
        <div className="flex flex-wrap gap-2">
          {choices.map(({ value, label }) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-input px-4 py-2 transition-colors hover:bg-accent has-checked:border-link has-checked:bg-accent has-checked:font-medium"
            >
              <input
                type="radio"
                name="industry"
                value={value}
                checked={current.value === value}
                onChange={() => select(value)}
                className="size-4 shrink-0"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <p role="status" className="mt-4 text-sm text-muted-foreground">
        {current.count}
      </p>
      <ul className="mt-6">
        {items
          .filter((item) => !current.value || item.industry === current.value)
          .map(({ key, node }) => (
            <li key={key} className="border-t py-10 last:pb-0 lg:py-12">
              {node}
            </li>
          ))}
      </ul>
    </>
  );
}

/** Reports the industry in the URL, also after the back button or a link to the same page. */
function UrlIndustry({
  onStart,
  onChange,
}: {
  onStart: (industry: string) => void;
  onChange: (industry: string) => void;
}) {
  const industry = useSearchParams().get("industry") ?? "";
  const started = useRef(false);
  const report = useEffectEvent((value: string) => {
    if (started.current) onChange(value);
    else onStart(value);
    started.current = true;
  });
  useEffect(() => report(industry), [industry]);
  return null;
}
