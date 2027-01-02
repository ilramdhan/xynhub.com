import { expect, test } from "vitest";
import cases from "@/server/mock/fixtures/case-studies.id.json";
import { readDiagram } from "./diagram";

test.each(cases.map((item) => [item.slug, item.diagram] as const))("%s", (_, diagram) => {
  const { hub, parts, links, cols, rows } = readDiagram(diagram);
  expect(hub).toBeTruthy();
  expect(parts).toHaveLength(diagram.nodes.length - 1);
  expect(links.length + parts.length).toBe(diagram.edges.length);

  const at = new Map(parts.map((part) => [part.id, part]));
  for (const { from, to } of links) expect(at.get(from)!.col).toBeLessThan(at.get(to)!.col);
  for (const a of parts) {
    expect(a.col).toBeLessThan(cols);
    expect(a.row).toBeLessThan(rows);
    // No two parts overlap.
    for (const b of parts) {
      if (a !== b)
        expect(Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row))).toBeGreaterThanOrEqual(
          1,
        );
    }
  }
});

test("bad edges are ignored and a cycle ends", () => {
  const nodes = ["a", "b"].map((id) => ({ id, label: id }));
  const edge = (from: string, to: string) => ({ from, to });
  const { hub, links } = readDiagram({
    nodes,
    edges: [edge("a", "b"), edge("a", "b"), edge("b", "a"), edge("a", "a"), edge("a", "x")],
  });
  expect(hub).toBeUndefined();
  expect(links).toHaveLength(2);
});
