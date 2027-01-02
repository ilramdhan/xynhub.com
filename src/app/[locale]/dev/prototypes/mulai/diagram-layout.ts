type Node = { id: string; label: string };
type Edge = { from: string; to: string };

/**
 * An edge to the hub means "part of", so the hub becomes the frame around everything else.
 * The remaining edges form flows: groups of nodes in layers, where every layer feeds the next.
 */
export function layoutDiagram(diagram: { nodes: Node[]; edges: Edge[] }) {
  const ids = new Set(diagram.nodes.map(({ id }) => id));
  const seen = new Set<string>();
  const edges = diagram.edges.filter(({ from, to }) => {
    const key = `${from} ${to}`;
    if (from === to || !ids.has(from) || !ids.has(to) || seen.has(key)) return false;
    return seen.add(key);
  });

  const incoming = (id: string) => edges.filter(({ to }) => to === id).length;
  const [first, second] = [...diagram.nodes].sort((a, b) => incoming(b.id) - incoming(a.id));
  const most = first ? incoming(first.id) : 0;
  const hub = first && most > 1 && (!second || incoming(second.id) < most) ? first : undefined;

  const relations = edges.filter(({ to }) => to !== hub?.id);
  const parts = diagram.nodes.filter(({ id }) => id !== hub?.id);

  // Longest path from a source. The loop is bounded, so a cycle cannot hang it.
  const depth = new Map(parts.map(({ id }) => [id, 0]));
  for (let pass = 1; pass < parts.length; pass++) {
    for (const { from, to } of relations) {
      if (from === hub?.id) continue;
      depth.set(to, Math.min(parts.length, Math.max(depth.get(to)!, depth.get(from)! + 1)));
    }
  }

  const flows: Node[][][] = [];
  const loose: Node[] = [];
  const placed = new Set<string>();
  for (const part of parts) {
    if (placed.has(part.id)) continue;
    const group = new Set([part.id]);
    for (const id of group) {
      for (const { from, to } of relations) {
        if (from === hub?.id) continue;
        if (from === id) group.add(to);
        if (to === id) group.add(from);
      }
    }
    group.forEach((id) => placed.add(id));
    if (group.size === 1) {
      loose.push(part);
      continue;
    }
    const layers: Node[][] = [];
    for (const node of parts)
      if (group.has(node.id)) (layers[depth.get(node.id)!] ??= []).push(node);
    flows.push(layers.filter(Boolean));
  }

  const attached = new Set(edges.filter(({ to }) => to === hub?.id).map(({ from }) => from));
  return {
    hub,
    flows,
    loose,
    relations,
    attached: parts.filter(({ id }) => attached.has(id)),
    apart: parts.filter(({ id }) => !attached.has(id)),
  };
}
