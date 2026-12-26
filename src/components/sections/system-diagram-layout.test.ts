import { expect, test } from "vitest";
import { layoutDiagram, wrapLabel } from "./system-diagram-layout";

const diagram = (ids: string, ...edges: string[]) => ({
  nodes: [...ids].map((id) => ({ id, label: id })),
  edges: edges.map((edge) => ({ from: edge[0]!, to: edge[1]! })),
});
const order = (layout: ReturnType<typeof layoutDiagram>) => layout.modules.map(({ id }) => id);

test("related modules are neighbours, sources first, and every edge is drawn once", () => {
  // The shape of the semi-ERP: hr, finance, access, dashboard and pdf are part of x.
  const semiErp = diagram("xhfadp", "hx", "fx", "ax", "dx", "px", "hp", "fp");
  // The shape of the Kubernetes project: a pipeline g-b-c-k and three sources for one dashboard.
  const kubernetes = diagram(
    "xgbckplaf",
    ...["gx", "bx", "cx", "kx", "px", "lx", "ax", "fx"],
    ...["gb", "bc", "ck", "pf", "lf", "af"],
  );
  for (const [data, expected] of [
    [semiErp, "hfpad"],
    [kubernetes, "gbckplaf"],
  ] as const) {
    const layout = layoutDiagram(data);
    expect(layout.center?.id).toBe("x");
    expect(order(layout).join("")).toBe(expected);
    const links = layout.modules.filter(({ linked }) => linked).length;
    expect(links + layout.steps.length + layout.arcs.length).toBe(data.edges.length);
    expect(layout.parts.length + layout.relations.length).toBe(data.edges.length);
  }
});

test("without a clear center every node is a module", () => {
  for (const data of [
    diagram("abc"),
    diagram("abc", "ab", "bc"),
    diagram("abcd", "ac", "bc", "ad", "bd"),
  ]) {
    const layout = layoutDiagram(data);
    expect(layout.center).toBeUndefined();
    expect(order(layout).sort()).toEqual(data.nodes.map(({ id }) => id));
    expect(layout.modules.some(({ linked }) => linked)).toBe(false);
    expect(layout.relations).toEqual(data.edges);
  }
  expect(layoutDiagram(diagram("a"))).toMatchObject({ height: 44, depth: 0 });
});

test("odd edges: cycles, duplicates, loops, unknown nodes, out of the center", () => {
  const layout = layoutDiagram(
    diagram("xabcd", "ax", "bx", "ax", "aa", "az", "ab", "bc", "ca", "xd"),
  );
  expect(layout.center?.id).toBe("x");
  expect(order(layout)).toHaveLength(4);
  expect(layout.parts.map(({ id }) => id).sort()).toEqual(["a", "b"]);
  expect(layout.modules.find(({ id }) => id === "d")?.linked).toBe(true);
  expect(layout.relations).toHaveLength(4);
});

test("arcs that overlap never share a lane", () => {
  const { arcs } = layoutDiagram(diagram("abcde", "ae", "be", "ce", "de", "ad", "bd"));
  for (const a of arcs)
    for (const b of arcs)
      if (
        a !== b &&
        Math.min(a.from, a.to) < Math.max(b.from, b.to) &&
        Math.min(b.from, b.to) < Math.max(a.from, a.to)
      )
        expect(a.depth).not.toBe(b.depth);
});

test("labels take two lines at most", () => {
  expect(wrapLabel("Work order", 21)).toEqual(["Work order"]);
  expect(wrapLabel("Platform microservices", 14)).toEqual(["Platform", "microservices"]);
  expect(wrapLabel("Laporan biaya perawatan mesin per lini produksi", 14)).toEqual([
    "Laporan biaya",
    "perawatan…",
  ]);
  expect(wrapLabel("LAPORAN PAJAK BULANAN", 21)).toEqual(["LAPORAN PAJAK", "BULANAN"]);
  for (const line of wrapLabel("Pertanggungjawaban keberlanjutan perusahaan", 14))
    expect(line.length).toBeLessThanOrEqual(14);
});
