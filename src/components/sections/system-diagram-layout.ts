// Same shape as `SystemDiagram` in the contract. Components cannot import the generated types.
export type Diagram = {
  nodes: { id: string; label: string }[];
  edges: { from: string; to: string }[];
};

/** Height of a module box, in the units of the drawing. 16 units are 1rem. */
export const ROW = 44;

/** Places the modules of a system in one column. Drawing and text list both read from this. */
export function layoutDiagram({ nodes, edges: given }: Diagram) {
  const ids = new Set(nodes.map(({ id }) => id));
  const edges = given.filter(
    ({ from, to }, i) =>
      from !== to &&
      ids.has(from) &&
      ids.has(to) &&
      given.findIndex((other) => other.from === from && other.to === to) === i,
  );

  // The system is what most modules point to. A tie, or a single arrow, does not make a center.
  const incoming = (id?: string) => edges.filter(({ to }) => to === id).length;
  const [first, second] = nodes.toSorted((a, b) => incoming(b.id) - incoming(a.id));
  const most = incoming(first?.id);
  const center = most > 1 && most > incoming(second?.id) ? first : undefined;

  const flows = edges.filter(({ from, to }) => from !== center?.id && to !== center?.id);

  // Depth first, sources before targets, so that related modules end up next to each other.
  const order: string[] = [];
  const seen = new Set([center?.id]);
  const visit = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    for (const { from, to } of flows) if (to === id) visit(from);
    order.push(id);
    for (const { from, to } of flows) if (from === id) visit(to);
  };
  nodes.forEach(({ id }) => visit(id));

  // Diagrams of up to eight modules get the same height, so slides next to each other line up.
  const pitch = Math.min(96, Math.max(56, Math.round(392 / Math.max(1, order.length - 1))));
  const middle = (id: string) => order.indexOf(id) * pitch + ROW / 2;

  const modules = order.map((id) => ({
    id,
    label: nodes.find((node) => node.id === id)!.label,
    y: middle(id),
    linked: edges.some(
      ({ from, to }) => (from === id && to === center?.id) || (from === center?.id && to === id),
    ),
  }));

  // Neighbours get a straight arrow. The others go around the column, longer ones further out.
  const rows = flows.map(({ from, to }) => ({ from: order.indexOf(from), to: order.indexOf(to) }));
  const length = (row: { from: number; to: number }) => Math.abs(row.from - row.to);
  const steps = rows
    .filter((row) => length(row) === 1)
    .map(({ from, to }) => {
      const down = to > from;
      return { y1: from * pitch + (down ? ROW : 0), y2: to * pitch + (down ? 0 : ROW) };
    });
  const long = rows.filter((row) => length(row) > 1).sort((a, b) => length(a) - length(b));
  const arcs: { from: number; to: number; y1: number; y2: number; depth: number }[] = [];
  for (const { from, to } of long) {
    const overlapping = arcs.filter(
      (arc) =>
        Math.min(arc.from, arc.to) < Math.max(from, to) &&
        Math.max(arc.from, arc.to) > Math.min(from, to),
    );
    // Arrows into the same module enter at their own height.
    const same = long.filter((arc) => arc.to === to);
    const spread = Math.min(10, (ROW - 16) / Math.max(1, same.length - 1));
    const position = same.findIndex((arc) => arc.from === from) - (same.length - 1) / 2;
    arcs.push({
      from,
      to,
      y1: from * pitch + ROW / 2,
      y2: to * pitch + ROW / 2 + position * spread * Math.sign(to - from),
      depth: 1 + Math.max(0, ...overlapping.map((arc) => arc.depth)),
    });
  }

  return {
    center,
    modules,
    steps,
    arcs,
    /** How many arcs run side by side. */
    depth: Math.max(0, ...arcs.map((arc) => arc.depth)),
    height: Math.max(0, order.length - 1) * pitch + ROW,
    /** Everything the center lines do not already say, with its direction. */
    relations: edges.filter(({ to }) => to !== center?.id),
    parts: modules.filter(({ id }) =>
      edges.some(({ from, to }) => from === id && to === center?.id),
    ),
  };
}

/**
 * SVG text does not wrap. Two lines at most, the text list has the full label.
 * ponytail: counts characters, capitals as 1.4. Measure the text if a label still touches the edge.
 */
export function wrapLabel(label: string, room: number) {
  const capitals = label.match(/\p{Lu}/gu)?.length ?? 0;
  const max = Math.floor(room / (1 + (0.4 * capitals) / Math.max(1, label.length)));
  const lines: string[] = [];
  for (const word of label.trim().split(/\s+/)) {
    const joined = `${lines.at(-1)} ${word}`;
    if (lines.length > 0 && joined.length <= max) lines[lines.length - 1] = joined;
    else lines.push(word);
  }
  const shown = lines.length > 2 ? [lines[0]!, `${lines[1]}…`] : lines;
  return shown.map((line) => (line.length > max ? `${line.slice(0, max - 1)}…` : line));
}
