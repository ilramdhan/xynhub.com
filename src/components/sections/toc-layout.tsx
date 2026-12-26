import { cn } from "@/lib/utils";

/**
 * Content with a list of its anchors: beside it and sticky from 1024px, above it on smaller
 * screens. `wrap` sets short labels next to each other there.
 */
export function TocLayout({
  label,
  items,
  wrap = false,
  children,
}: {
  label: string;
  items: { id: string; label: string }[];
  wrap?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-12 lg:grid-cols-12">
      <nav
        aria-labelledby="toc"
        // Scrolls on its own when it is taller than the window.
        className="wrap-anywhere lg:sticky lg:top-24 lg:col-span-4 lg:-m-1 lg:max-h-[calc(100dvh-(--spacing(32)))] lg:self-start lg:overflow-y-auto lg:p-1 xl:col-span-3"
      >
        <p id="toc" className="text-sm font-medium text-muted-foreground">
          {label}
        </p>
        <ul
          className={cn("mt-2 flex text-sm", wrap ? "flex-wrap gap-x-6 lg:flex-col" : "flex-col")}
        >
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className="inline-flex min-h-11 items-center py-2 hover:underline"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="lg:col-span-8 xl:col-start-5">{children}</div>
    </div>
  );
}
