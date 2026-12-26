"use client";

import { XIcon } from "lucide-react";
import { Dialog as SheetPrimitive } from "radix-ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const Sheet = SheetPrimitive.Root;
const SheetTrigger = SheetPrimitive.Trigger;
const SheetClose = SheetPrimitive.Close;

function SheetContent({
  className,
  children,
  closeLabel,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & { closeLabel: string }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-background/80 ease-drawer data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:duration-sheet data-[state=open]:fade-in-0" />
      <SheetPrimitive.Content
        // Radix warns about a missing description otherwise. Pass an id to override.
        aria-describedby={undefined}
        className={cn(
          "fixed inset-y-0 right-0 z-50 w-5/6 max-w-sm bg-popover text-popover-foreground shadow-lg ease-drawer data-[state=closed]:animate-out data-[state=closed]:duration-fast data-[state=closed]:slide-out-to-right data-[state=open]:animate-in data-[state=open]:duration-sheet data-[state=open]:slide-in-from-right",
          className,
        )}
        {...props}
      >
        {/* First, so it gets the initial focus. Radix skips links, and a later button can be out of view. */}
        <SheetPrimitive.Close asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={closeLabel}
            className="absolute top-4 right-4 bg-popover"
          >
            <XIcon aria-hidden />
          </Button>
        </SheetPrimitive.Close>
        {/* Scrolls on its own, so the close button stays in view. */}
        <div className="flex h-full flex-col gap-6 overflow-y-auto overscroll-contain p-6">
          {children}
        </div>
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  // The padding keeps a long title clear of the close button.
  return <SheetPrimitive.Title className={cn("pr-12 text-title", className)} {...props} />;
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetTitle };
