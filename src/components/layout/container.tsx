import { cn } from "@/lib/utils";

export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("mx-auto w-full max-w-page px-5 md:px-8 lg:px-10", className)} {...props} />
  );
}
