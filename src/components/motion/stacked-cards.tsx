"use client";

import { Children, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Cards that stack under the header while scrolling. The stack itself is CSS. Cards need an opaque
 * background. They stack only while the tallest one fits in the viewport, and then all get its
 * height, or a taller card would show below the one that covers it. No stack with reduced motion or
 * without JavaScript.
 *
 * A focused element in a covered card would stay hidden, because the browser considers a sticky
 * card in view. From the first keyboard focus inside, the cards are a plain list, and they stay one:
 * stacking them again on a mouse press would move the link away before the click.
 */
export function StackedCards({ children }: { children: React.ReactNode }) {
  const [flat, setFlat] = useState(false);
  const list = useRef<HTMLUListElement>(null);

  // Before the browser restores the scroll position, which counts on the final height.
  useLayoutEffect(() => {
    const items = [...list.current!.children] as HTMLElement[];
    const measure = () => {
      items.forEach((item) => (item.style.minHeight = ""));
      const tallest = Math.ceil(
        Math.max(...items.map((item) => item.getBoundingClientRect().height)),
      );
      // The last card sticks lowest. `clientHeight` does not change with the toolbar of a phone.
      const top = parseFloat(getComputedStyle(items.at(-1)!).top);
      const stacks = top + tallest <= document.documentElement.clientHeight;
      if (stacks) items.forEach((item) => (item.style.minHeight = `${tallest}px`));
      list.current!.toggleAttribute("data-fits", stacks);
    };
    measure();
    // The contents, not the cards: a pinned height would hide that they got smaller.
    const observer = new ResizeObserver(measure);
    for (const item of items) {
      for (const content of item.firstElementChild!.children) observer.observe(content);
    }
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [children]);

  return (
    <ul
      ref={list}
      className="group/stack flex flex-col gap-6"
      onFocus={({ target }) => target.matches(":focus-visible") && setFlat(true)}
    >
      {Children.toArray(children).map((card, index) => (
        <li
          key={index}
          className={cn(
            "grid",
            // The focus variant acts before React does, and without it.
            !flat && "motion-safe:group-not-has-focus-visible/stack:group-data-fits/stack:sticky",
          )}
          // Header, 16px of air, and a 16px edge of every card below.
          style={{ top: `${5 + index}rem` }}
        >
          {card}
        </li>
      ))}
    </ul>
  );
}
