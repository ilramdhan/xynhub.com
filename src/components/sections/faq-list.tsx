import { ChevronDownIcon } from "lucide-react";

/** Native disclosure, see D-33. globals.css animates the height where the browser can. */
export function FaqList({ items }: { items: { id: string; question: string; answer: string }[] }) {
  return (
    // A long word would otherwise push the chevron off a phone with enlarged text.
    <div className="wrap-anywhere">
      {items.map(({ id, question, answer }) => (
        <details key={id} className="group border-b first:border-t">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-4 font-medium underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">
            {question}
            <ChevronDownIcon
              aria-hidden
              strokeWidth={1.75}
              className="size-5 shrink-0 text-muted-foreground transition-transform duration-fast ease-out group-open:rotate-180 group-open:duration-base"
            />
          </summary>
          <p className="max-w-[65ch] pb-6 text-muted-foreground">{answer}</p>
        </details>
      ))}
    </div>
  );
}
