import { cn } from "@/lib/utils";

/** Announce the loading state on the parent, for example with `role="status"`. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div aria-hidden className={cn("animate-pulse rounded-lg bg-accent", className)} {...props} />
  );
}

export { Skeleton };
