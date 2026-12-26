"use client";

import { useEffect } from "react";

/** Opens the question that the URL points to and brings it below the header. */
export function OpenFromHash() {
  useEffect(() => {
    const open = () => {
      const target = document.getElementById(window.location.hash.slice(1));
      // Going back to an open question keeps the scroll position that the browser restores.
      if (!(target instanceof HTMLDetailsElement) || target.open) return;
      target.open = true;
      target.scrollIntoView();
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  return null;
}
