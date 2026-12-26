"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

/**
 * Buttons for a scroll-snap track that works without them. The track is rendered on the server, its
 * children are the slides, and they all start one slide width apart.
 */
export function CarouselControls({
  trackId,
  previous,
  next,
}: {
  trackId: string;
  previous: string;
  next: string;
}) {
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const track = document.getElementById(trackId)!;
    const sync = () => {
      setAtStart(track.scrollLeft < 8);
      setAtEnd(track.scrollLeft > track.scrollWidth - track.clientWidth - 8);
    };
    // Chromium leaves a focused element in the next slide half outside the track. Not for the
    // mouse: the slide would move away between pressing and releasing.
    const reveal = ({ target }: FocusEvent) => {
      if (!(target instanceof Element) || !target.matches(":focus-visible")) return;
      const slide = [...track.children].findIndex((child) => child.contains(target));
      if (slide >= 0) track.scrollTo({ left: slide * slideWidth(track) });
    };
    // Also reports once on observe: the visitor may have scrolled before this code loaded.
    const resize = new ResizeObserver(sync);
    resize.observe(track);
    track.addEventListener("scroll", sync, { passive: true });
    track.addEventListener("focusin", reveal);
    return () => {
      resize.disconnect();
      track.removeEventListener("scroll", sync);
      track.removeEventListener("focusin", reveal);
    };
  }, [trackId]);

  const go = (direction: -1 | 1) => {
    const track = document.getElementById(trackId)!;
    const width = slideWidth(track);
    const position = track.scrollLeft / width;
    // Rounds away from the direction, so a second click during the scroll counts as well.
    const from = direction === 1 ? Math.ceil(position - 0.05) : Math.floor(position + 0.05);
    track.scrollTo({ left: (from + direction) * width });
  };

  return (
    // aria-disabled keeps the focus on a button that has just reached the end.
    <div className="flex gap-2 noscript:hidden">
      <Button
        variant="outline"
        size="icon"
        aria-label={previous}
        aria-controls={trackId}
        aria-disabled={atStart}
        className="aria-disabled:opacity-50"
        onClick={() => !atStart && go(-1)}
      >
        <ArrowLeftIcon aria-hidden />
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label={next}
        aria-controls={trackId}
        aria-disabled={atEnd}
        className="aria-disabled:opacity-50"
        onClick={() => !atEnd && go(1)}
      >
        <ArrowRightIcon aria-hidden />
      </Button>
    </div>
  );
}

function slideWidth(track: HTMLElement) {
  const [first, second] = track.children as unknown as HTMLElement[];
  return second && first ? second.offsetLeft - first.offsetLeft : track.clientWidth;
}
