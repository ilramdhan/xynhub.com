import { ChevronDownIcon, LinkIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Native disclosure, see D-33. globals.css animates the height where the browser can.
 * With `linkLabel` every question gets its id as an anchor and a link to it below the answer.
 */
export function FaqList({
  items,
  linkLabel,
}: {
  items: { id: string; question: string; answer: string }[];
  linkLabel?: (question: string) => string;
}) {
  return (
    // A long word would otherwise push the chevron off a phone with enlarged text.
    <div className="wrap-anywhere">
      {items.map(({ id, question, answer }) => (
        <details key={id} id={linkLabel && id} className="group border-b first:border-t">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-4 font-medium underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">
            {question}
            <ChevronDownIcon
              aria-hidden
              strokeWidth={1.75}
              className="size-5 shrink-0 text-muted-foreground transition-transform duration-fast ease-out group-open:rotate-180 group-open:duration-base"
            />
          </summary>
          <p className={cn("max-w-[65ch] text-muted-foreground", !linkLabel && "pb-6")}>{answer}</p>
          {linkLabel && (
            <a
              href={`#${id}`}
              aria-label={linkLabel(question)}
              className="mb-2 -ml-3 inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
            >
              <LinkIcon aria-hidden strokeWidth={1.75} className="size-5" />
            </a>
          )}
        </details>
      ))}
    </div>
  );
}
