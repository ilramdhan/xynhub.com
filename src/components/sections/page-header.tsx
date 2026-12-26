import { Container } from "@/components/layout/container";

/** `children` holds actions below the lead, `breadcrumb` is for detail pages. */
export function PageHeader({
  title,
  lead,
  breadcrumb,
  children,
}: {
  title: React.ReactNode;
  lead?: string;
  breadcrumb?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    // A following Section on the same background brings its own space.
    <div className="py-section has-[+[data-tone=default]]:pb-0">
      <Container>
        {breadcrumb && <div className="mb-6">{breadcrumb}</div>}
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
