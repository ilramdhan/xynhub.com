import { cn } from "@/lib/utils";
import { Container } from "./container";

export function Section({
  tone = "default",
  className,
  children,
  ...props
}: React.ComponentProps<"section"> & { tone?: "default" | "surface" }) {
  return (
    <section
      data-tone={tone}
      className={cn("py-section", tone === "surface" && "bg-surface", className)}
      {...props}
    >
      <Container>{children}</Container>
    </section>
  );
}
