import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { renderProse } from "./prose";

const render = (markdown: string) => {
  const { content, headings } = renderProse(markdown, { table: "Tabel", code: "Kode" });
  return { html: renderToStaticMarkup(content), headings };
};

describe("renderProse", () => {
  it("leaves raw HTML and unsafe URLs inactive", () => {
    const { html } = render(
      [
        "<script>alert(1)</script>",
        '<img src="x" onerror="alert(1)">',
        'Text <a href="/x" onclick="alert(1)">inline</a> <iframe src="https://example.com"></iframe>',
        "[one](javascript:alert(1)) [two](JaVaScRiPt:alert(1)) [three](data:text/html,x)",
        "<javascript:alert(1)>",
        "[four][ref]",
        "![picture](data:image/svg+xml,x)",
        "[ref]: vbscript:x",
      ].join("\n\n"),
    );
    expect(html).not.toMatch(/<script|<img|<iframe|onerror|onclick|javascript:(?!alert\(1\)<)/i);
    expect(html).not.toMatch(/(href|src)="(javascript|data|vbscript):/i);
    expect(html).toContain("inline");
    expect(html).toContain("picture");
  });

  it("gives every H2 the id that the contents list points to", () => {
    const { html, headings } = render(
      [
        "# Title",
        "## A **bold** `code` [link](/id/contact)",
        "```\n## not a heading\n```",
        "## Twice",
        "## Twice",
        "## Twice 2",
        "## Main",
        "### Third level",
        "## ???",
      ].join("\n\n"),
    );
    expect(headings.map(({ id }) => id)).toEqual([
      "title",
      "a-bold-code-link",
      "twice",
      "twice-2",
      "twice-2-2",
      "main-2",
      "section",
    ]);
    expect(headings[1]!.label).toBe("A bold code link");
    expect([...html.matchAll(/<h2[^>]* id="([^"]+)"/g)].map((m) => m[1])).toEqual(
      headings.map(({ id }) => id),
    );
    expect(html).not.toContain("<h1");
  });

  it("keeps wide content inside a named, focusable scroller", () => {
    const { html } = render("| a | b |\n| - | - |\n| 1 | 2 |\n\n```\nlong line\n```");
    expect(html).toMatch(
      /<div tabindex="0" role="group" aria-label="Tabel" class="[^"]*overflow-x-auto/,
    );
    expect(html).toMatch(
      /<pre tabindex="0" role="group" aria-label="Kode" class="[^"]*overflow-x-auto/,
    );
  });

  it("connects footnotes with their references", () => {
    const { html } = render("Text[^1]\n\n[^1]: Note");
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    const targets = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    expect(targets).toHaveLength(2);
    expect(ids).toEqual(expect.arrayContaining(targets));
  });

  it("keeps internal links in the tab and marks external ones", () => {
    const { html } = render("[in](/id/contact) [out](https://example.com) [here](#a)");
    expect(html).toContain('href="/id/contact">in</a>');
    expect(html).toMatch(/rel="noopener noreferrer">out<\/a>/);
    expect(html).toMatch(/<a href="#a" class="[^"]*">here<\/a>/);
    expect(html).not.toContain("target=");
  });
});
