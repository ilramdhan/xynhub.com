import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

// Loading: `aria-disabled aria-busy` plus a spinning LoaderCircleIcon as the first child. Not
// `disabled`, which drops the keyboard focus. Enter still fires, so the handler must ignore it.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-transparent text-base font-medium whitespace-nowrap transition-[color,background-color,border-color,scale] duration-fast ease-out select-none active:duration-press motion-safe:active:scale-97 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:stroke-[1.75]",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover",
        outline:
          "border-input text-foreground hover:bg-accent aria-expanded:bg-accent aria-busy:text-muted-foreground",
        ghost:
          "text-foreground hover:bg-accent aria-expanded:bg-accent aria-busy:text-muted-foreground",
        link: "text-link underline decoration-1 underline-offset-4 hover:decoration-2",
      },
      size: {
        default: "h-11 px-5",
        lg: "h-13 px-6",
        icon: "size-11",
      },
    },
    compoundVariants: [{ variant: "link", className: "px-0" }],
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { Button };
