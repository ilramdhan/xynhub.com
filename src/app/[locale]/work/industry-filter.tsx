"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

type Props = {
  legend: string;
  /** `count` is the whole sentence that announces the result of this choice. */
  all: { label: string; count: string };
  options: { value: string; label: string; count: string }[];
  /** Rendered on the server, one list item each. */
  items: { key: string; industry: string; node: React.ReactNode }[];
};

/** Narrows the list to the industry in the URL. */
export function IndustryFilter(props: Props) {
  return (
    // The static HTML holds the fallback, so it lists everything.
    <Suspense fallback={<View {...props} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl(props: Props) {
  const industry = useSearchParams().get("industry");
  const selected = props.options.find(({ value }) => value === industry)?.value;

  // Not the router: the page is the same, only the visible items change.
  const select = (value: string) => {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set("industry", value);
    else url.searchParams.delete("industry");
    window.history.replaceState(null, "", url);
  };

  return <View {...props} selected={selected} onSelect={select} />;
}

function View({
  legend,
  all,
  options,
  items,
  selected,
  onSelect,
}: Props & { selected?: string; onSelect?: (value: string) => void }) {
  const choices = [{ value: "", ...all }, ...options];
  const current = choices.find(({ value }) => value === (selected ?? ""))!;

  return (
    <>
      {/* Does nothing without JavaScript. */}
      <fieldset className="noscript:hidden">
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
                onChange={() => onSelect?.(value)}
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
          .filter(({ industry }) => !selected || industry === selected)
          .map(({ key, node }) => (
            <li key={key} className="border-t py-10 last:pb-0 lg:py-12">
              {node}
            </li>
          ))}
      </ul>
    </>
  );
}
