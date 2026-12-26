import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const cardVariants = cva("flex flex-col gap-6 rounded-2xl p-6 text-card-foreground", {
  variants: {
    variant: {
      surface: "bg-card",
      outline: "border bg-background",
    },
  },
  defaultVariants: { variant: "surface" },
});

function Card({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof cardVariants>) {
  return <div className={cn(cardVariants({ variant }), className)} {...props} />;
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-2", className)} {...props} />;
}

/** Put the heading element inside, its level depends on the page. */
function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("text-title", className)} {...props} />;
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-muted-foreground", className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mt-auto flex flex-wrap items-center gap-4", className)} {...props} />;
}

export { Card, CardHeader, CardTitle, CardDescription, CardFooter };
