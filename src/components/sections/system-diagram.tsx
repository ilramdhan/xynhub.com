import { ChevronDownIcon } from "lucide-react";
import { Fragment } from "react";
import { layoutDiagram, ROW, wrapLabel, type Diagram } from "./system-diagram-layout";

type Layout = ReturnType<typeof layoutDiagram>;

const MODULE = 188;
const CENTER = 140;
const LANE = 12;
// 14px DM Sans at weight 500 averages just over 7 units per character.
const fits = (width: number) => Math.floor((width - 28) / 7.4);
const rem = (units: number) => `${units / 16}rem`;

/**
 * Modules on the left, the system on the right, or stacked in a narrow container. Sizes are in rem,
 * so the wide drawing grows with the text. The stacked one is limited by the width of its container.
 */
export function SystemDiagram({
  diagram,
  labels,
}: {
  diagram: Diagram;
  labels: {
    /** Names the drawing for screen readers. */
    title: string;
    /** Opens the text list. */
    text: string;
    parts: (system: string) => string;
    relations: string;
    relation: (from: string, to: string) => string;
  };
}) {
  const layout = layoutDiagram(diagram);
  const { center, modules, parts, relations } = layout;
  const label = (id: string) => diagram.nodes.find((node) => node.id === id)!.label;
  const others = modules.filter((module) => !parts.includes(module));

  return (
    <div className="@container">
      <div role="img" aria-label={labels.title}>
        <Wide layout={layout} />
        <Stacked layout={layout} />
      </div>
      <details className="group mt-4 text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg text-muted-foreground underline decoration-1 underline-offset-4 hover:decoration-2">
          {labels.text}
          <ChevronDownIcon
            aria-hidden
            strokeWidth={1.75}
            className="size-5 transition-transform duration-fast ease-out group-open:rotate-180 group-open:duration-base"
          />
        </summary>
        <div className="flex flex-wrap gap-x-12 gap-y-4 pt-2">
          {others.length > 0 && (
            <ul>
              {others.map(({ id }) => (
                <li key={id}>{label(id)}</li>
              ))}
            </ul>
          )}
          {center && (
            <div>
              <p className="text-muted-foreground">{labels.parts(center.label)}</p>
              <ul>
                {parts.map(({ id }) => (
                  <li key={id}>{label(id)}</li>
                ))}
              </ul>
            </div>
          )}
          {relations.length > 0 && (
            <div>
              <p className="text-muted-foreground">{labels.relations}</p>
              <ul>
                {relations.map(({ from, to }) => (
                  <li key={`${from} ${to}`}>{labels.relation(label(from), label(to))}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}

function Wide({ layout }: { layout: Layout }) {
  const { center, modules, depth, height } = layout;
  const left = depth && depth * LANE + 6;
  const width = left + MODULE;
  const linked = modules.filter((module) => module.linked);
  const port = (i: number) => height / 2 + (i - (linked.length - 1) / 2) * 7;
  const centerHeight = Math.max(64, linked.length * 7 + 20);
  // A single module would be lower than the system next to it.
  const top = Math.min(0, (height - centerHeight) / 2);
  const box = height - 2 * top;
  const size = { height: rem(box), "aria-hidden": true };

  return (
    <div className="hidden @md:flex">
      <svg {...size} viewBox={`0 ${top} ${width} ${box}`} width={rem(width)} className="shrink-0">
        <Modules layout={layout} x={left} side={-1} />
      </svg>
      {center && (
        <>
          {/* Stretches to whatever width is left. */}
          <svg
            {...size}
            viewBox={`0 ${top} 100 ${box}`}
            preserveAspectRatio="none"
            className="min-w-0 flex-1 fill-none stroke-link stroke-[1.5]"
          >
            {linked.map(({ id, y }, i) => (
              <path
                key={id}
                vectorEffect="non-scaling-stroke"
                d={`M0 ${y}C50 ${y} 50 ${port(i)} 100 ${port(i)}`}
              />
            ))}
          </svg>
          <svg
            {...size}
            viewBox={`0 ${top} ${CENTER} ${box}`}
            width={rem(CENTER)}
            className="shrink-0"
          >
            <Center
              label={center.label}
              y={(height - centerHeight) / 2}
              width={CENTER}
              height={centerHeight}
            />
          </svg>
        </>
      )}
    </div>
  );
}

function Stacked({ layout }: { layout: Layout }) {
  const { center, modules, depth, height } = layout;
  const left = center ? 22 : 1;
  const width = Math.max(250, left + MODULE + depth * LANE + 6);
  const barTop = height + 36;
  const [first, ...rest] = modules.filter((module) => module.linked);

  return (
    <svg
      viewBox={`0 0 ${width} ${center ? barTop + 48 : height}`}
      aria-hidden
      className="h-auto w-full max-w-76 @md:hidden"
    >
      {center && first && (
        <path
          className="fill-none stroke-link stroke-[1.5]"
          d={`M${left} ${first.y}H14Q8 ${first.y} 8 ${first.y + 6}V${barTop}${rest
            .map(({ y }) => `M8 ${y}H${left}`)
            .join("")}`}
        />
      )}
      <Modules layout={layout} x={left} side={1} />
      {center && <Center label={center.label} y={barTop} width={width} height={48} />}
    </svg>
  );
}

/** The column of modules and the arrows between them. `side` is where long arrows go around it. */
function Modules({ layout, x, side }: { layout: Layout; x: number; side: -1 | 1 }) {
  const { modules, steps, arcs } = layout;
  const edge = side === 1 ? x + MODULE : x;
  const stepX = x + 22;

  return (
    <>
      <g className="fill-none stroke-foreground stroke-[1.5]" strokeLinecap="round">
        {steps.map(({ y1, y2 }) => {
          const s = Math.sign(y2 - y1);
          return (
            <Fragment key={`${y1} ${y2}`}>
              <path d={`M${stepX} ${y1}V${y2 - s}`} />
              <path
                data-head
                d={`M${stepX - 4} ${y2 - s * 6}L${stepX} ${y2 - s}L${stepX + 4} ${y2 - s * 6}`}
              />
            </Fragment>
          );
        })}
        {arcs.map(({ y1, y2, depth }) => {
          const s = Math.sign(y2 - y1);
          const lane = edge + side * LANE * depth;
          const inner = lane - side * 6;
          const tip = edge + side;
          return (
            <Fragment key={`${y1} ${y2}`}>
              <path
                d={`M${edge} ${y1}H${inner}Q${lane} ${y1} ${lane} ${y1 + s * 6}V${y2 - s * 6}Q${lane} ${y2} ${inner} ${y2}H${tip}`}
              />
              <path
                data-head
                d={`M${tip + side * 5} ${y2 - 4}L${tip} ${y2}L${tip + side * 5} ${y2 + 4}`}
              />
            </Fragment>
          );
        })}
      </g>
      {modules.map(({ id, label, y }) => (
        <g key={id}>
          <rect
            className="fill-background stroke-border"
            x={x + 0.5}
            y={y - ROW / 2 + 0.5}
            width={MODULE - 1}
            height={ROW - 1}
            rx={8}
          />
          <Label
            className="fill-foreground"
            x={x + 14}
            y={y}
            lines={wrapLabel(label, fits(MODULE))}
          />
        </g>
      ))}
    </>
  );
}

function Center({
  label,
  y,
  width,
  height,
}: {
  label: string;
  y: number;
  width: number;
  height: number;
}) {
  return (
    <>
      <rect className="fill-primary" y={y} width={width} height={height} rx={8} />
      <Label
        className="fill-primary-foreground [text-anchor:middle]"
        x={width / 2}
        y={y + height / 2}
        lines={wrapLabel(label, fits(width))}
      />
    </>
  );
}

function Label({
  lines,
  x,
  y,
  className,
}: {
  lines: string[];
  x: number;
  y: number;
  className: string;
}) {
  return (
    // In drawing units, not `text-sm`, so that the text scales together with its box.
    <text className={className} fontSize={14} fontWeight={500} dominantBaseline="central">
      {lines.map((line, i) => (
        <tspan key={i} x={x} y={y + (i - (lines.length - 1) / 2) * 17}>
          {line}
        </tspan>
      ))}
    </text>
  );
}
