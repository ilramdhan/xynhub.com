import { duration, ease, gsap, ScrollTrigger, SplitText, useGSAP } from "./gsap";
import { finePointer } from "./magnetic";
import { motionOk, type EffectProps } from "./motion-effect";

export function SplitHeadingEffect({ target, late }: EffectProps) {
  useGSAP(
    () => {
      // Moving a heading that is being read is worse than not moving it.
      if (late) return;
      gsap.matchMedia().add(motionOk, () => {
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
              onComplete: () => void split.revert(),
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

export function DrawLinesEffect({ target, late }: EffectProps) {
  useGSAP(
    () => {
      const root = target.current!;
      // Lines that were already seen are not taken away to be drawn again.
      if (late && root.getBoundingClientRect().top < innerHeight) return;
      gsap.matchMedia().add(motionOk, (context) => {
        const paths = gsap.utils.toArray<SVGPathElement>("path:not(marker path)", root);
        // Hidden with opacity, not with dashes: lengths are only known once an SVG is displayed,
        // and a resize before the start may display another one.
        gsap.set(paths, { opacity: 0 });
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
            },
          );
        };
        // One tick later: right after a client navigation the window still has the scroll position
        // of the previous page, and the lines would be drawn before anyone gets there.
        gsap.delayedCall(0, () => {
          ScrollTrigger.create({
            trigger: root,
            start: "clamp(top 75%)",
            once: true,
            onEnter: () => void context.add(draw),
          });
        });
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
