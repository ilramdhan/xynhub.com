import { Children } from "react";

/**
 * Cards that stack under the header while scrolling. CSS only. Cards need an opaque background and
 * must fit in the viewport, so there is no stack on short screens or with reduced motion. Give them
 * one height: a taller card shows below the shorter one that covers it.
 *
 * A focused element in a covered card would stay hidden, because the browser considers a sticky
 * card in view. While the keyboard focus is inside, the cards are a plain list.
 */
export function StackedCards({ children }: { children: React.ReactNode }) {
  return (
    <ul className="group/stack flex flex-col gap-6">
      {Children.toArray(children).map((card, index) => (
        <li
          key={index}
          className="grid motion-safe:[@media(min-height:40rem)]:group-not-has-focus-visible/stack:sticky"
          // Header, 16px of air, and a 16px edge of every card below.
          style={{ top: `${5 + index}rem` }}
        >
          {card}
        </li>
      ))}
    </ul>
  );
}
