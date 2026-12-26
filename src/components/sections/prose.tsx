import Link from "next/link";
import type { ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

export type Heading = { id: string; label: string };

/** The part of a Markdown syntax tree that headings need. */
type Node = {
  type: string;
  depth?: number;
  value?: string;
  alt?: string | null;
  children?: Node[];
  data?: { hProperties?: { id: string } };
};

const textOf = (node: Node): string =>
  node.type === "html" ? "" : (node.children?.map(textOf).join("") ?? node.value ?? node.alt ?? "");

/** Sets the ids on the very tree that gets rendered, so the contents list cannot drift from it. */
function headingIds(headings: Heading[]) {
  // "main" belongs to the layout, "toc" to the contents list.
  const used = new Set(["main", "toc"]);

  return function visit(node: Node) {
    if (node.type !== "heading") {
      node.children?.forEach(visit);
      return;
    }
    // The page owns the only H1.
    node.depth = Math.max(node.depth!, 2);
    if (node.depth !== 2) return;

    const label = textOf(node).trim();
    const slug =
      label
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, "") || "section";
    let id = slug;
    for (let n = 2; used.has(id); n++) id = `${slug}-${n}`;
    used.add(id);
    node.data = { hProperties: { id } };
    headings.push({ id, label });
  };
}

/** An element with fixed attributes, without the `node` that react-markdown also passes. */
const element = (
  name: keyof React.JSX.IntrinsicElements,
  fixed: React.HTMLAttributes<HTMLElement>,
) =>
  function Element(props: object) {
    const rest: { node?: unknown } = { ...props };
    delete rest.node;
    // Typed as one tag, the union of all of them accepts no props.
    const Tag = name as "div";
    return <Tag {...fixed} {...rest} />;
  };

const cell = "border-b py-3 pr-4 align-top last:pr-0";

const components = (labels: { table: string; code: string }): Components => {
  // Focusable, so that the keyboard can scroll what does not fit.
  const scroller = (label: string) => ({ tabIndex: 0, role: "group", "aria-label": label });
  const Table = element("table", {
    // Words stay whole here, a table that gets too wide scrolls instead.
    className: "w-full text-left text-sm wrap-normal",
  });

  return {
    h2: element("h2", { className: "mt-12 mb-4 scroll-mt-4 text-title" }),
    h3: element("h3", { className: "mt-8 mb-2 font-medium" }),
    p: element("p", { className: "mt-4" }),
    ul: element("ul", { className: "mt-4 grid list-disc gap-2 pl-6" }),
    ol: element("ol", { className: "mt-4 grid list-decimal gap-2 pl-6" }),
    blockquote: element("blockquote", { className: "mt-4 pl-6 text-muted-foreground" }),
    hr: element("hr", { className: "mt-8" }),
    code: element("code", { className: "rounded-lg bg-surface px-1 font-mono" }),
    pre: element("pre", {
      ...scroller(labels.code),
      className: "mt-4 overflow-x-auto rounded-lg bg-surface p-4 *:p-0",
    }),
    table: (props) => (
      <div {...scroller(labels.table)} className="mt-4 overflow-x-auto">
        <Table {...props} />
      </div>
    ),
    th: element("th", { className: `${cell} font-medium` }),
    td: element("td", { className: cell }),
    // The other attributes connect footnotes with their references.
    // ponytail: the hidden "Footnotes" heading stays English. Translate it once an article has one.
    a: ({ node, href = "", ...rest }) => {
      void node;
      const props = { ...rest, href, className: "text-link underline" };
      // Article links carry their locale already, so this is not the locale aware Link.
      if (/^\/(?![/\\])/.test(href)) return <Link {...props} />;
      return <a {...props} rel={href.startsWith("#") ? undefined : "noopener noreferrer"} />;
    },
    // ponytail: no images, only the alt text. next.config allows no remote host and no article has
    // one. Render next/image here once the API delivers dimensions.
    img: ({ alt }) => <>{alt}</>,
  };
};

/**
 * Markdown of articles and legal documents, without raw HTML. react-markdown drops unsafe URLs.
 * `headings` are the H2s, for the contents list.
 */
export function renderProse(
  markdown: string,
  labels: { table: string; code: string },
): { content: ReactNode; headings: Heading[] } {
  const headings: Heading[] = [];
  // Called, not rendered: it has no hooks, and the headings have to be known right away.
  const content = Markdown({
    children: markdown,
    skipHtml: true,
    remarkPlugins: [remarkGfm, () => headingIds(headings)],
    components: components(labels),
  });

  return {
    content: <div className="max-w-[65ch] wrap-anywhere *:first:mt-0">{content}</div>,
    headings,
  };
}
