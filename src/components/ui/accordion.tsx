"use client";

import { ChevronDownIcon } from "lucide-react";
import { Accordion as AccordionPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

const Accordion = AccordionPrimitive.Root;

function AccordionItem({
  className,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return <AccordionPrimitive.Item className={cn("not-last:border-b", className)} {...props} />;
}

function AccordionTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header>
      <AccordionPrimitive.Trigger
        className={cn(
          "group flex min-h-11 w-full items-center justify-between gap-4 rounded-lg py-4 text-left font-medium underline-offset-4 hover:underline disabled:pointer-events-none disabled:opacity-50",
          className,
        )}
        {...props}
      >
        {children}
        <ChevronDownIcon
          aria-hidden
          strokeWidth={1.75}
          className="size-5 shrink-0 text-muted-foreground transition-transform duration-fast ease-out group-data-[state=open]:rotate-180 group-data-[state=open]:duration-base"
        />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

function AccordionContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content
      className="-mx-1 overflow-hidden ease-out data-[state=closed]:animate-accordion-up data-[state=closed]:duration-fast data-[state=open]:animate-accordion-down data-[state=open]:duration-base"
      {...props}
    >
      {/* Padding on the animated element would keep it from reaching zero height. px-1 and pt-1 leave
          room for the focus ring of a link. */}
      <div className={cn("max-w-prose px-1 pt-1 pb-4 text-muted-foreground", className)}>
        {children}
      </div>
    </AccordionPrimitive.Content>
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
