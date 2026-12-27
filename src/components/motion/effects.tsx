import { useRef } from "react";
import { duration, ease, gsap, ScrollTrigger, SplitText, useGSAP } from "./gsap";
import { finePointer } from "./magnetic";
import { motionOk, type EffectProps } from "./motion-effect";

export function SplitHeadingEffect({ target, late }: EffectProps) {
  const done = useRef(false);
  useGSAP(
    () => {
      // Moving a heading that is being read is worse than not moving it.
      if (late) return;
      gsap.matchMedia().add(motionOk, () => {
        if (done.current) return;
        SplitText.create(target.current, {
          type: "lines",
          autoSplit: true, // Splits again when the width or the font changes.
          onSplit: (split) =>
            gsap.from(split.lines, {
              y: 12,
              duration: duration.story,
              ease: ease.out,
              stagger: 0.06,
              // Back to plain text, so later resizes wrap natively.
              onComplete: () => {
                done.current = true;
                split.revert();
              },
            }),
        });
      });
    },
    { scope: target },
  );
  return null;
}

/** Dashes of a non-scaling stroke are measured on screen, not in the units of the path. */
function dashLength(path: SVGPathElement) {
  const total = path.getTotalLength();
  const matrix = path.getScreenCTM();
  if (!matrix || getComputedStyle(path).vectorEffect !== "non-scaling-stroke") return total;
  const steps = 64;
  let length = 0;
  let previous = path.getPointAtLength(0).matrixTransform(matrix);
  for (let step = 1; step <= steps; step++) {
    const point = path.getPointAtLength((total * step) / steps).matrixTransform(matrix);
    length += Math.hypot(point.x - previous.x, point.y - previous.y);
    previous = point;
  }
  // Sampling cuts corners. Too long is invisible, too short leaves a gap at the end.
  return length * 1.02;
}

// Fine enough to notice a quarter of a tall diagram.
const thresholds = Array.from({ length: 21 }, (_, i) => i / 20);

export function DrawLinesEffect({ target, late }: EffectProps) {
  const drawn = useRef(false);
  useGSAP(
    () => {
      const root = target.current!;
      // Lines that were already seen are not taken away to be drawn again.
      if (late && root.getBoundingClientRect().top < innerHeight) return;
      // Not on paper: a printed diagram needs its lines, seen before or not.
      gsap.matchMedia().add(`screen and ${motionOk}`, (context) => {
        if (drawn.current) return;
        const paths = gsap.utils.toArray<SVGPathElement>("[role=img] path:not([data-head])", root);
        // Arrow heads show where a line has arrived, so they wait for the lines.
        const heads = gsap.utils.toArray<SVGPathElement>("[role=img] path[data-head]", root);
        // Hidden with opacity, not with dashes: lengths are only known once an SVG is displayed,
        // and a resize before the start may display another one.
        gsap.set([...paths, ...heads], { opacity: 0 });
        const draw = () => {
          gsap.set(paths, { clearProps: "opacity" });
          gsap.fromTo(
            paths.filter((path) => path.getClientRects().length > 0),
            {
              strokeDasharray: (_, path) => `${dashLength(path)} ${2 * dashLength(path)}`,
              strokeDashoffset: (_, path) => dashLength(path),
            },
            {
              strokeDashoffset: 0,
              duration: duration.story,
              ease: ease.inOut,
              stagger: 0.06,
              // Whole lines again, whatever the size of the window becomes.
              clearProps: "strokeDasharray,strokeDashoffset",
              onComplete: () => {
                if (!heads.length) return;
                context.add(() => {
                  gsap.to(heads, { opacity: 1, duration: duration.base, clearProps: "opacity" });
                });
              },
            },
          );
        };
        // Not ScrollTrigger: it stays silent at scroll position 0 and keeps its position when
        // content above changes height. A quarter of the diagram or of the screen is always
        // reached, also at the end of a page.
        const observer = new IntersectionObserver(
          (entries) => {
            const { intersectionRatio, intersectionRect } = entries.at(-1)!;
            if (intersectionRatio < 0.25 && intersectionRect.height < innerHeight / 4) return;
            observer.disconnect();
            drawn.current = true;
            context.add(draw);
          },
          { threshold: thresholds },
        );
        observer.observe(root);
        return () => observer.disconnect();
      });
    },
    { scope: target },
  );
  return null;
}

/** Opening an answer or a late image moves the positions below it. Returns the cleanup. */
function refreshOnResize() {
  // `true` waits for 0.2s of quiet and for the end of a scroll, which a refresh would interrupt.
  const observer = new ResizeObserver(() => ScrollTrigger.refresh(true));
  observer.observe(document.body);
  return () => observer.disconnect();
}

export function StepMarkerEffect({ target }: EffectProps) {
  useGSAP(
    () => {
      const root = target.current!;
      gsap.matchMedia().add(`(min-width: 64rem) and ${motionOk}`, () => {
        const steps = gsap.utils.toArray<HTMLElement>("ol > li", root);
        const names = gsap.utils.toArray<HTMLElement>("ul > li", root);
        const header = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        // The last step that has reached the middle below the header, so there is no gap between
        // steps. The first one counts before that, the last one stays.
        const mark = () => {
          const reached = steps.filter(
            (step) => step.getBoundingClientRect().top <= (innerHeight + header) / 2,
          );
          const active = Math.max(0, reached.length - 1);
          names.forEach((name, index) => name.toggleAttribute("data-active", index === active));
        };
        ScrollTrigger.create({
          trigger: steps[0]!.parentElement,
          start: "top center",
          end: "bottom center",
          onUpdate: mark,
          onRefresh: mark,
        });
        mark();
        const stop = refreshOnResize();
        return () => {
          stop();
          names.forEach((name) => name.removeAttribute("data-active"));
        };
      });
    },
    { scope: target },
  );
  return null;
}

export function ScrollProgressEffect({ target }: EffectProps) {
  useGSAP(
    () => {
      const root = target.current!;
      gsap.matchMedia().add(motionOk, () => {
        gsap.fromTo(
          root.firstElementChild,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: root,
              start: "clamp(top bottom)",
              end: "bottom bottom",
              scrub: true,
            },
          },
        );
        return refreshOnResize();
      });
    },
    { scope: target },
  );
  return null;
}

const MAX_PULL = 6;

export function MagneticEffect({ target }: EffectProps) {
  useGSAP(
    () => {
      const root = target.current!;
      const button = root.firstElementChild as HTMLElement;
      gsap.matchMedia().add(finePointer, () => {
        // Written to `translate`: GSAP's own x and y set `scale: none` inline, which would switch
        // off the pressed state of the button.
        const offset = { x: 0, y: 0 };
        const vars = {
          duration: duration.base,
          ease: ease.out,
          onUpdate: () => void (button.style.translate = `${offset.x}px ${offset.y}px`),
        };
        const x = gsap.quickTo(offset, "x", vars);
        const y = gsap.quickTo(offset, "y", vars);

        const pull = (event: PointerEvent) => {
          const box = button.getBoundingClientRect();
          const dx = (event.clientX - box.x + offset.x) / (box.width / 2) - 1;
          const dy = (event.clientY - box.y + offset.y) / (box.height / 2) - 1;
          const strength = MAX_PULL / Math.max(1, Math.hypot(dx, dy));
          x(dx * strength);
          y(dy * strength);
        };
        const release = () => {
          x(0);
          y(0);
        };
        root.addEventListener("pointermove", pull);
        root.addEventListener("pointerleave", release);
        return () => {
          root.removeEventListener("pointermove", pull);
          root.removeEventListener("pointerleave", release);
          button.style.removeProperty("translate");
        };
      });
    },
    { scope: target },
  );
  return null;
}
