import { getLocale, getTranslations } from "next-intl/server";
import type { CaseStudy } from "@/server/api/generated";
import { copy } from "./copy";
import s from "./indeks.module.css";

type Data = CaseStudy["diagram"];
type Node = Data["nodes"][number];
type Edge = Data["edges"][number];

/** Without repeats, self references and unknown nodes. */
function cleanEdges({ nodes, edges }: Data): Edge[] {
  const ids = new Set(nodes.map(({ id }) => id));
  const seen = new Set<string>();
  return edges.filter(({ from, to }) => {
    const key = `${from} ${to}`;
    if (from === to || !ids.has(from) || !ids.has(to) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** The node that most others point to: the system itself. Undefined on a tie. */
export function centerOf(data: Data): string | undefined {
  const edges = cleanEdges(data);
  const ranked = data.nodes
    .map(({ id }) => ({ id, count: edges.filter(({ to }) => to === id).length }))
    .sort((a, b) => b.count - a.count);
  const [first, second] = ranked;
  return first && first.count > 1 && first.count !== second?.count ? first.id : undefined;
}

/** Connected parts together, each split in layers from first to last. Lone parts come last. */
function groupsOf(nodes: Node[], edges: Edge[]) {
  const group = new Map(nodes.map(({ id }) => [id, id]));
  const depth = new Map(nodes.map(({ id }) => [id, 0]));
  // ponytail: the number of passes is bounded, so a cycle ends with an arbitrary order.
  nodes.forEach(() =>
    edges.forEach(({ from, to }) => {
      const [a, b] = [group.get(from)!, group.get(to)!];
      if (a !== b) group.forEach((value, key) => value === b && group.set(key, a));
      depth.set(to, Math.min(nodes.length - 1, Math.max(depth.get(to)!, depth.get(from)! + 1)));
    }),
  );
  const groups = [...new Set(group.values())].map((key) => {
    const members = nodes.filter(({ id }) => group.get(id) === key);
    return [...new Set(members.map(({ id }) => depth.get(id)!))]
      .sort((a, b) => a - b)
      .map((d) => members.filter(({ id }) => depth.get(id) === d));
  });
  return {
    linked: groups.filter((layers) => layers.length > 1),
    lone: groups.filter((layers) => layers.length === 1).flat(2),
  };
}

type Placed = Node & { x: number; y: number };
const H = 52;
const WIDE = { width: 1040, node: 206, gapX: 72, gapY: 16 };
const TALL = { width: 288, node: 236, gapY: 12 };

/** Layers run from left to right. */
function wideLayout(nodes: Node[], edges: Edge[]) {
  const { linked, lone } = groupsOf(nodes, edges);
  const placed: Placed[] = [];
  const step = WIDE.node + WIDE.gapX;
  let top = 0;
  for (const layers of linked) {
    const most = Math.max(...layers.map((layer) => layer.length));
    const height = most * (H + WIDE.gapY) - WIDE.gapY;
    layers.forEach((layer, column) => {
      const offset = (height - (layer.length * (H + WIDE.gapY) - WIDE.gapY)) / 2;
      layer.forEach((node, row) =>
        placed.push({ ...node, x: column * step, y: top + offset + row * (H + WIDE.gapY) }),
      );
    });
    top += height + 48;
  }
  // Lone parts fill the two free columns on the right, or the whole width when nothing connects.
  const beside = linked.length > 0 && linked.every((layers) => layers.length === 2);
  const perRow = beside ? 2 : linked.length > 0 ? 4 : 3;
  const loneStep = linked.length > 0 ? step : (WIDE.width - WIDE.node) / (perRow - 1);
  if (beside) top = 0;
  lone.forEach((node, index) =>
    placed.push({
      ...node,
      x: (beside ? 2 * step : 0) + (index % perRow) * loneStep,
      y: top + Math.floor(index / perRow) * (H + WIDE.gapY),
    }),
  );
  const at = new Map(placed.map((node) => [node.id, node]));
  // ponytail: lines do not avoid boxes when they skip a layer. No case study has that yet.
  const lines = edges.map(({ from, to }) => {
    const [a, b] = [at.get(from)!, at.get(to)!];
    const [y1, y2, x2] = [a.y + H / 2, b.y + H / 2, b.x - 2];
    return {
      line: `M${a.x + WIDE.node} ${y1}H${x2 - WIDE.gapX / 2}V${y2}H${x2 - 6}`,
      head: `M${x2 - 9} ${y2 - 6}L${x2} ${y2}L${x2 - 9} ${y2 + 6}Z`,
    };
  });
  return { placed, lines, height: Math.max(...placed.map(({ y }) => y)) + H };
}

/** One column for phones. Arrows go straight down, or through the margin when they pass a box. */
function tallLayout(nodes: Node[], edges: Edge[]) {
  const { linked, lone } = groupsOf(nodes, edges);
  const placed: Placed[] = [];
  let y = 0;
  const straight = new Set<Edge>();
  for (const layers of linked) {
    const order = layers.flat();
    order.forEach((node, index) => {
      const into = edges.filter(({ to }) => to === node.id);
      const direct = into.length === 1 && into[0]!.from === order[index - 1]?.id;
      if (direct) {
        straight.add(into[0]!);
        y += 20;
      }
      placed.push({ ...node, x: 0, y });
      y += H + TALL.gapY;
    });
    y += 20;
  }
  for (const node of lone) {
    placed.push({ ...node, x: 0, y });
    y += H + TALL.gapY;
  }
  const at = new Map(placed.map((node) => [node.id, node]));
  const targets = [...new Set(edges.filter((e) => !straight.has(e)).map(({ to }) => to))];
  const lines = edges.map((edge) => {
    const [a, b] = [at.get(edge.from)!, at.get(edge.to)!];
    if (straight.has(edge)) {
      const x = 28;
      return {
        line: `M${x} ${a.y + H}V${b.y - 8}`,
        head: `M${x - 6} ${b.y - 11}L${x} ${b.y - 2}L${x + 6} ${b.y - 11}Z`,
      };
    }
    // One line in the margin per target, so several parts that go to one place share it.
    const lane = TALL.node + 30 + (targets.indexOf(edge.to) % 2) * 14;
    const x = TALL.node + 2;
    return {
      line: `M${TALL.node} ${a.y + H / 2}H${lane}V${b.y + H / 2}H${x + 6}`,
      head: `M${x + 9} ${b.y + H / 2 - 6}L${x} ${b.y + H / 2}L${x + 9} ${b.y + H / 2 + 6}Z`,
    };
  });
  return { placed, lines, height: Math.max(...placed.map((node) => node.y)) + H };
}

/** SVG text does not wrap. Long labels split at the space nearest to the middle. */
function wrap(label: string) {
  if (label.length <= 22 || !label.includes(" ")) return [label];
  const middle = label.length / 2;
  const space = [...label.matchAll(/ /g)]
    .map(({ index }) => index)
    .reduce((a, b) => (Math.abs(a - middle) <= Math.abs(b - middle) ? a : b));
  return [label.slice(0, space), label.slice(space + 1)];
}

function Drawing({
  layout: { placed, lines, height },
  width,
  node,
  className,
  name,
}: {
  layout: ReturnType<typeof wideLayout>;
  width: number;
  node: number;
  className?: string;
  name: string;
}) {
  return (
    <svg
      role="img"
      aria-label={name}
      viewBox={`-1 -1 ${width + 2} ${height + 2}`}
      className={className}
    >
      {lines.map(({ line, head }) => (
        <g key={line}>
          <path d={line} className={s.line} />
          <path d={head} className={s.arrowHead} />
        </g>
      ))}
      {placed.map(({ id, label, x, y }) => {
        const rows = wrap(label);
        return (
          <g key={id}>
            <rect x={x} y={y} width={node} height={H} className={s.box} />
            {rows.map((row, index) => (
              <text key={row} x={x + 14} y={y + H / 2 + 5.5 + (index - (rows.length - 1) / 2) * 19}>
                {row}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

export async function Diagram({ diagram, title }: { diagram: Data; title: string }) {
  const [t, locale] = await Promise.all([getTranslations("workDetail"), getLocale()]);
  const c = copy[locale];
  const edges = cleanEdges(diagram);
  const centerId = centerOf(diagram);
  const center = diagram.nodes.find(({ id }) => id === centerId);
  const parts = diagram.nodes.filter(({ id }) => id !== centerId);
  const relations = edges.filter(({ from, to }) => from !== centerId && to !== centerId);
  const inside = parts.filter(({ id }) => edges.some((e) => e.from === id && e.to === centerId));
  const outside = parts.filter((part) => !inside.includes(part));
  // An edge that leaves the center is not drawn, so the text says it as a relation.
  const spoken = edges.filter(({ to }) => to !== centerId);
  const label = (id: string) => diagram.nodes.find((node) => node.id === id)!.label;

  return (
    <>
      <p className={s.diagramNote}>
        {center && c.inside.replace("{system}", center.label)} {relations.length > 0 && c.arrows}
      </p>
      <div className={s.frame}>
        <Drawing
          layout={wideLayout(parts, relations)}
          width={WIDE.width}
          node={WIDE.node}
          className={s.wide}
          name={t("diagram", { title })}
        />
        <Drawing
          layout={tallLayout(parts, relations)}
          width={TALL.width}
          node={TALL.node}
          className={s.tall}
          name={t("diagram", { title })}
        />
      </div>
      <details className={s.faq}>
        <summary>
          <span>{t("diagramText")}</span>
        </summary>
        <div className={s.asText}>
          {center && inside.length > 0 && (
            <div>
              <p>{t("diagramParts", { system: center.label })}</p>
              <ul>
                {inside.map(({ id, label: text }) => (
                  <li key={id}>{text}</li>
                ))}
              </ul>
            </div>
          )}
          {outside.length > 0 && (
            <ul>
              {outside.map(({ id, label: text }) => (
                <li key={id}>{text}</li>
              ))}
            </ul>
          )}
          {spoken.length > 0 && (
            <div>
              <p>{t("diagramRelations")}</p>
              <ul>
                {spoken.map(({ from, to }) => (
                  <li key={`${from} ${to}`}>
                    {t("diagramRelation", { from: label(from), to: label(to) })}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </details>
    </>
  );
}
