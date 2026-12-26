import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Without these names tailwind-merge reads `text-title` as a color and drops it next to one.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["display", "heading", "title", "lead"],
      ease: ["drawer"],
      spacing: ["section"],
      container: ["page"],
    },
    classGroups: { duration: [{ duration: ["press", "fast", "base", "sheet", "story"] }] },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
