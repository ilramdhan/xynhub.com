"use client";

import { Children, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Cards that stack under the header while scrolling. The stack itself is CSS. Cards need an opaque background and
 * must fit in the viewport, so there is no stack on short screens or with reduced motion. Give them
 * one height: a taller card shows below the shorter one that covers it.
 *
 * A focused element in a covered card would stay hidden, because the browser considers a sticky
 * card in view. From the first keyboard focus inside, the cards are a plain list, and they stay one:
 * stacking them again on a mouse press would move the link away before the click.
 */
export function StackedCards({ children }: { children: React.ReactNode }) {
  const [flat, setFlat] = useState(false);
  return (
    <ul
      className="group/stack flex flex-col gap-6"
      onFocus={({ target }) => target.matches(":focus-visible") && setFlat(true)}
    >
      {Children.toArray(children).map((card, index) => (
        <li
          key={index}
          className={cn(
            "grid",
            // The focus variant acts before React does, and without it.
            !flat &&
              "motion-safe:[@media(min-height:40rem)]:group-not-has-focus-visible/stack:sticky",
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
