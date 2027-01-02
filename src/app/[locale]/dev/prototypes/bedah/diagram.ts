import type { CaseStudy } from "@/server/api/generated";

export type Part = {
  id: string;
  label: string;
  /** Grid position. Rows can be halves, a part sits between the parts that lead to it. */
  col: number;
  row: number;
  from: string[];
  to: string[];
};

/**
 * Parts sit inside the system they belong to, so an edge to the center is a frame and not a line.
 * Only the edges between parts are drawn, left to right.
 */
export function readDiagram({ nodes, edges }: CaseStudy["diagram"]) {
  const label = new Map(nodes.map((node) => [node.id, node.label]));
  const valid = [
    ...new Map(edges.map((edge) => [`${edge.from} ${edge.to}`, edge])).values(),
  ].filter(({ from, to }) => from !== to && label.has(from) && label.has(to));
  const incoming = nodes
    .map(({ id }) => ({ id, count: valid.filter((edge) => edge.to === id).length }))
    .sort((a, b) => b.count - a.count);
  const [first, second] = incoming;
  const hubId = first && first.count > 1 && first.count !== second?.count ? first.id : undefined;

  const ids = nodes.map((node) => node.id).filter((id) => id !== hubId);
  // ponytail: an edge that leaves the center is not drawn. No case has one. Draw it from the frame
  // when one does.
  const links = valid.filter(({ from, to }) => from !== hubId && to !== hubId);

  // Longest path, so every line runs to the right. The bound ends a cycle.
  const depth = new Map(ids.map((id) => [id, 0]));
  for (let pass = 0; pass < ids.length; pass++) {
    for (const { from, to } of links) {
      depth.set(to, Math.min(ids.length, Math.max(depth.get(to)!, depth.get(from)! + 1)));
    }
  }

  const groups: string[][] = [];
  const seen = new Set<string>();
  for (const start of ids) {
    if (seen.has(start)) continue;
    const group = [start];
    seen.add(start);
    for (const id of group) {
      for (const { from, to } of links) {
        const next = from === id ? to : to === id ? from : undefined;
        if (next && !seen.has(next)) {
          seen.add(next);
          group.push(next);
        }
      }
    }
    groups.push(
      ids.filter((id) => group.includes(id)).sort((a, b) => depth.get(a)! - depth.get(b)!),
    );
  }
  const linked = groups.filter((group) => group.length > 1);
  const alone = groups.filter((group) => group.length === 1).flat();

  const longest = Math.max(0, ...linked.flat().map((id) => depth.get(id)!)) + 1;
  const cols = longest > 1 ? longest : Math.min(3, alone.length);
  const place = new Map<string, { col: number; row: number }>();
  let rows = 0;
  for (const group of linked) {
    const layers = Map.groupBy(group, (id) => depth.get(id)!);
    const height = Math.max(...[...layers.values()].map((layer) => layer.length));
    const last = Math.max(...layers.keys());
    for (const [level, layer] of layers) {
      layer.forEach((id, index) =>
        place.set(id, {
          col: Math.round((level / last) * (cols - 1)),
          row: rows + (height - layer.length) / 2 + index,
        }),
      );
    }
    rows += height;
  }
  for (let index = 0; index < alone.length; index += cols) {
    const line = alone.slice(index, index + cols);
    line.forEach((id, at) =>
      place.set(id, {
        col: line.length > 1 ? (at * (cols - 1)) / (line.length - 1) : 0,
        row: rows,
      }),
    );
    rows++;
  }

  return {
    hub: hubId && label.get(hubId),
    cols,
    rows,
    links,
    parts: [...linked.flat(), ...alone].map((id): Part => ({
      id,
      label: label.get(id)!,
      ...place.get(id)!,
      from: links.filter((edge) => edge.to === id).map((edge) => edge.from),
      to: links.filter((edge) => edge.from === id).map((edge) => edge.to),
    })),
    /** Parts that the data does not connect to the center. The text says so. */
    outside: ids
      .filter((id) => !valid.some((edge) => edge.from === id && edge.to === hubId))
      .map((id) => label.get(id)!),
  };
}

export type Diagram = ReturnType<typeof readDiagram>;

/** Width of a part as a share of its column. */
export const PART = 0.76;

/** Left edge of a part, in columns. The first and last part touch the sides of the field. */
export const left = (col: number, cols: number) =>
  cols > 1 ? (col * (cols - PART)) / (cols - 1) : 0;

/** In a box of 100 per column and row. Offsets are in the same unit. */
export function linePath(
  cols: number,
  a: { col: number; row: number },
  b: { col: number; row: number },
  da = { x: 0, y: 0 },
  db = { x: 0, y: 0 },
) {
  const x1 = (left(a.col, cols) + PART) * 100 + da.x;
  const y1 = (a.row + 0.5) * 100 + da.y;
  const x2 = left(b.col, cols) * 100 + db.x;
  const y2 = (b.row + 0.5) * 100 + db.y;
  const bend = (x2 - x1) / 2;
  return `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`;
}
