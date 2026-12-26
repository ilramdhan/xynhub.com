import { Container } from "@/components/layout/container";

/** `children` holds actions below the lead. */
export function PageHeader({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: string;
  children?: React.ReactNode;
}) {
  return (
    // A following Section on the same background brings its own space.
    <div className="py-section has-[+[data-tone=default]]:pb-0">
      <Container>
        <h1 className="max-w-4xl text-display">{title}</h1>
        {lead && <p className="mt-6 max-w-[65ch] text-lead text-muted-foreground">{lead}</p>}
        {children && (
          // Long labels wrap instead of widening a phone with enlarged text.
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 *:h-auto *:min-h-11 *:max-w-full *:shrink *:py-2 *:whitespace-normal">
            {children}
          </div>
        )}
      </Container>
    </div>
  );
}
