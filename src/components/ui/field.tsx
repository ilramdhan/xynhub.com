import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

function FieldGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-6", className)} {...props} />;
}

const fieldVariants = cva("group/field flex", {
  variants: {
    orientation: {
      vertical: "flex-col gap-2",
      horizontal: "items-start gap-3",
    },
  },
  defaultVariants: { orientation: "vertical" },
});

/**
 * Set `data-disabled` when the control is disabled. The control needs `aria-describedby` with the
 * ids of its FieldDescription and FieldError, and `aria-invalid` when there is an error.
 */
function Field({
  className,
  orientation,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof fieldVariants>) {
  return <div className={cn(fieldVariants({ orientation }), className)} {...props} />;
}

/** Label and messages next to a checkbox. */
function FieldContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex min-w-0 flex-col gap-1", className)} {...props} />;
}

function FieldLabel({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      className={cn("text-sm font-medium group-data-disabled/field:opacity-50", className)}
      {...props}
    />
  );
}

function FieldDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

function FieldError({ className, children, ...props }: React.ComponentProps<"p">) {
  if (!children) return null;
  return (
    <p role="alert" className={cn("text-sm text-destructive", className)} {...props}>
      {children}
    </p>
  );
}

export { Field, FieldGroup, FieldContent, FieldLabel, FieldDescription, FieldError };
