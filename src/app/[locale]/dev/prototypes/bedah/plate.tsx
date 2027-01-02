"use client";

import { type PointerEvent, useEffect, useId, useRef, useState } from "react";
import { type Diagram, left, linePath, PART } from "./diagram";
import s from "./bedah.module.css";

type Props = Pick<Diagram, "cols" | "rows" | "links"> & {
  name: string;
  hub?: string;
  inside: string;
  hint: string;
  hintTouch: string;
  parts: (Diagram["parts"][number] & { note: string })[];
};

type Body = { x: number; y: number; vx: number; vy: number; tx: number; ty: number };

/** Response in seconds and damping ratio. Only a thrown part overshoots. */
const spring = (response: number, damping: number) => {
  const w = (2 * Math.PI) / response;
  return { k: w * w, c: 2 * damping * w };
};
const SETTLE = spring(0.4, 1);
const THROW = spring(0.4, 0.72);
/** How far a part follows the one it is connected to. */
const TENSION = 0.28;
const LEAN = 14;

const canMove = () =>
  matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)").matches;

export function Plate({ name, hub, inside, hint, hintTouch, parts, cols, rows, links }: Props) {
  const [selected, setSelected] = useState<string>();
  const hubId = useId();
  const field = useRef<HTMLUListElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const engine = useRef<ReturnType<typeof start>>(null);

  useEffect(() => {
    const made = start(field.current!, lines.current!, { parts, cols, rows, links });
    engine.current = made;
    return made.stop;
  }, [parts, cols, rows, links]);

  const choose = (id: string | undefined) => {
    setSelected(id);
    engine.current?.lean(id);
  };

  const current = parts.find((part) => part.id === selected);
  const state = (id: string) => {
    if (!current) return undefined;
    if (id === current.id) return "selected";
    return current.from.includes(id) || current.to.includes(id) ? "linked" : "rest";
  };
  const lineState = (from: string, to: string) =>
    !current ? undefined : from === current.id || to === current.id ? "linked" : "rest";
  const row = new Map(parts.map((part, index) => [part.id, index]));
  const at = new Map(parts.map((part) => [part.id, part]));

  return (
    <div
      className={s.plate}
      role="group"
      aria-labelledby={hub && hubId}
      aria-label={hub ? undefined : name}
    >
      <div className={s.plateHead}>
        {hub && (
          <p id={hubId} className={s.hub}>
            {hub}
          </p>
        )}
        <p className={s.inside}>{inside}</p>
      </div>

      <div className={s.field} style={{ "--rows": rows, "--cols": cols } as React.CSSProperties}>
        <svg
          ref={lines}
          className={s.lines}
          viewBox={`0 0 ${cols * 100} ${rows * 100}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={name}
        >
          {links.map(({ from, to }) => (
            <path
              key={`${from} ${to}`}
              data-state={lineState(from, to)}
              d={linePath(cols, at.get(from)!, at.get(to)!)}
            />
          ))}
        </svg>
        {/* On a phone the same lines run beside the list of parts. */}
        <svg
          className={s.arcs}
          viewBox={`0 0 100 ${parts.length * 100}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={name}
        >
          {links.map(({ from, to }) => {
            const a = row.get(from)! * 100 + 64;
            const b = row.get(to)! * 100 + 36;
            const reach = Math.min(125, 40 + 28 * Math.abs(row.get(to)! - row.get(from)!));
            return (
              <path
                key={`${from} ${to}`}
                data-state={lineState(from, to)}
                d={`M0 ${a}C${reach} ${a} ${reach} ${b} 0 ${b}`}
              />
            );
          })}
        </svg>
        <ul ref={field} className={s.parts}>
          {parts.map((part) => (
            <li
              key={part.id}
              data-id={part.id}
              data-state={state(part.id)}
              style={
                {
                  "--x": `${(left(part.col, cols) / cols) * 100}%`,
                  "--y": `${((part.row + 0.5) / rows) * 100}%`,
                  "--w": `${(PART / cols) * 100}%`,
                } as React.CSSProperties
              }
            >
              {part.from.length > 0 && (
                <svg className={s.head} viewBox="0 0 12 14" aria-hidden="true">
                  <path d="M0 0L12 7L0 14Z" />
                </svg>
              )}
              <button
                type="button"
                className={s.part}
                aria-pressed={part.id === selected}
                onClick={() => {
                  if (engine.current?.pulled()) return;
                  choose(part.id === selected ? undefined : part.id);
                }}
                onPointerDown={(event: PointerEvent<HTMLButtonElement>) =>
                  engine.current?.grab(part.id, event.nativeEvent, () => setSelected(part.id))
                }
              >
                <span className={s.partName}>{part.label}</span>
                <span className={s.partNote}>{part.note}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <p className={s.caption} aria-live="polite">
        {current ? (
          <>
            <strong>{current.label}:</strong> <span>{current.note}</span>
          </>
        ) : (
          <>
            <span className={s.hintMouse}>{hint}</span>
            <span className={s.hintTouch}>{hintTouch}</span>
          </>
        )}
      </p>
    </div>
  );
}

/**
 * Springs for the parts and the lines between them. It writes to the DOM directly, React only knows
 * which part is selected. Every new target starts from the current position and speed.
 */
function start(
  field: HTMLUListElement,
  svg: SVGSVGElement,
  { parts, cols, rows, links }: Pick<Props, "parts" | "cols" | "rows" | "links">,
) {
  const items = new Map(
    [...field.children].map((li) => [(li as HTMLElement).dataset.id!, li as HTMLElement]),
  );
  const at = new Map(parts.map((part) => [part.id, part]));
  const body = new Map<string, Body>(
    parts.map(({ id }) => [id, { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 }]),
  );
  const abort = new AbortController();
  let frame = 0;
  let last = 0;
  let config = SETTLE;
  let held: string | undefined;
  let pulled = false;
  let endDrag: AbortController | undefined;

  const draw = () => {
    const unitX = (cols * 100) / (field.clientWidth || 1);
    const unitY = (rows * 100) / (field.clientHeight || 1);
    for (const [id, b] of body)
      items.get(id)!.style.translate = b.x || b.y ? `${b.x}px ${b.y}px` : "";
    links.forEach(({ from, to }, index) => {
      const a = body.get(from)!;
      const b = body.get(to)!;
      svg.children[index]!.setAttribute(
        "d",
        linePath(
          cols,
          at.get(from)!,
          at.get(to)!,
          { x: a.x * unitX, y: a.y * unitY },
          { x: b.x * unitX, y: b.y * unitY },
        ),
      );
    });
  };

  const tick = (now: number) => {
    // Small fixed steps keep the springs stable after a slow frame.
    const steps = Math.max(1, Math.min(8, Math.round((now - last) / 4)));
    last = now;
    let moving = false;
    for (const [id, b] of body) {
      if (id === held) continue;
      for (let i = 0; i < steps; i++) {
        b.vx += ((b.tx - b.x) * config.k - b.vx * config.c) * 0.004;
        b.vy += ((b.ty - b.y) * config.k - b.vy * config.c) * 0.004;
        b.x += b.vx * 0.004;
        b.y += b.vy * 0.004;
      }
      if (Math.hypot(b.tx - b.x, b.ty - b.y) < 0.1 && Math.hypot(b.vx, b.vy) < 2) {
        Object.assign(b, { x: b.tx, y: b.ty, vx: 0, vy: 0 });
      } else moving = true;
    }
    draw();
    frame = moving ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const near = (id: string) => [...at.get(id)!.from, ...at.get(id)!.to];

  /** The connected parts move a little toward the chosen one. */
  const lean = (id: string | undefined) => {
    const home = id ? at.get(id)! : undefined;
    const friends = id ? near(id) : [];
    for (const [other, b] of body) {
      b.tx = b.ty = 0;
      if (!home || !friends.includes(other) || !canMove()) continue;
      const part = at.get(other)!;
      const dx = ((home.col - part.col) / cols) * field.clientWidth;
      const dy = ((home.row - part.row) / rows) * field.clientHeight;
      const length = Math.hypot(dx, dy) || 1;
      b.tx = (dx / length) * LEAN;
      b.ty = (dy / length) * LEAN;
    }
    wake();
  };

  const grab = (id: string, down: globalThis.PointerEvent, onPull: () => void) => {
    pulled = false;
    // A finger scrolls the page.
    if (down.pointerType === "touch" || down.button !== 0 || !canMove()) return;
    const b = body.get(id)!;
    const origin = { x: down.clientX - b.x, y: down.clientY - b.y };
    const track = [{ t: down.timeStamp, x: down.clientX, y: down.clientY }];
    const part = at.get(id)!;
    const column = field.clientWidth / cols;
    const height = field.clientHeight;
    // Past the edge of the frame a part follows less and less.
    const hold = (value: number, min: number, max: number) => {
      const over = value < min ? value - min : value > max ? value - max : 0;
      return value - over + (over * 60) / (60 + Math.abs(over));
    };
    endDrag?.abort();
    endDrag = new AbortController();
    const { signal } = endDrag;

    addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerId !== down.pointerId) return;
        if (!pulled) {
          if (Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) < 5) return;
          pulled = true;
          held = id;
          lean(id);
          onPull();
          items.get(id)!.dataset.held = "";
        }
        b.x = hold(
          event.clientX - origin.x,
          -left(part.col, cols) * column,
          (cols - PART - left(part.col, cols)) * column,
        );
        b.y = hold(
          event.clientY - origin.y,
          (-part.row / rows) * height,
          ((rows - 1 - part.row) / rows) * height,
        );
        for (const other of near(id)) {
          body.get(other)!.tx = b.x * TENSION;
          body.get(other)!.ty = b.y * TENSION;
        }
        track.push({ t: event.timeStamp, x: event.clientX, y: event.clientY });
        if (track.length > 5) track.shift();
        config = SETTLE;
        draw();
        wake();
      },
      { signal },
    );
    const release = (event: globalThis.PointerEvent) => {
      if (event.pointerId !== down.pointerId) return;
      endDrag?.abort();
      if (!pulled) return;
      const from = track[0]!;
      const seconds = (event.timeStamp - from.t) / 1000;
      b.vx = seconds > 0 ? (event.clientX - from.x) / seconds : 0;
      b.vy = seconds > 0 ? (event.clientY - from.y) / seconds : 0;
      held = undefined;
      delete items.get(id)!.dataset.held;
      // The click comes right after this event, or not at all when the pointer left the part.
      setTimeout(() => (pulled = false));
      config = THROW;
      lean(id);
    };
    addEventListener("pointerup", release, { signal });
    addEventListener("pointercancel", release, { signal });
  };

  // The system opens up once, when it scrolls into view. Never when the visitor already sees it.
  if (canMove() && field.getBoundingClientRect().top > innerHeight) {
    for (const [id, b] of body) {
      const part = at.get(id)!;
      b.x = b.tx = (((cols - 1) / 2 - part.col) / cols) * field.clientWidth * 0.14;
      b.y = b.ty = (((rows - 1) / 2 - part.row) / rows) * field.clientHeight * 0.14;
    }
    draw();
    const view = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        view.disconnect();
        if (!held) lean(undefined);
      },
      { threshold: 0.4 },
    );
    view.observe(field);
    abort.signal.addEventListener("abort", () => view.disconnect());
  }

  // A narrower window turns the diagram into a list, where nothing may be shifted.
  addEventListener(
    "resize",
    () => {
      if (canMove()) return;
      for (const b of body.values()) Object.assign(b, { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 });
      draw();
    },
    { signal: abort.signal },
  );

  return {
    lean: (id: string | undefined) => {
      config = SETTLE;
      lean(id);
    },
    grab,
    /** The click that ends a pull is not a choice. */
    pulled: () => pulled,
    stop: () => {
      cancelAnimationFrame(frame);
      endDrag?.abort();
      abort.abort();
    },
  };
}
