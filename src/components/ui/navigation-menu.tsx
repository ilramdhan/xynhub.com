"use client";

import { NavigationMenu as NavigationMenuPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

// ponytail: links only, the header has no submenus. Add Trigger, Content and Viewport with the first one.

const NavigationMenuItem = NavigationMenuPrimitive.Item;

/** Radix falls back to the English "Main", so the label is required. */
function NavigationMenu(
  props: React.ComponentProps<typeof NavigationMenuPrimitive.Root> & { "aria-label": string },
) {
  return <NavigationMenuPrimitive.Root {...props} />;
}

function NavigationMenuList({
  className,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.List>) {
  return (
    <NavigationMenuPrimitive.List
      className={cn("flex flex-wrap items-center gap-1", className)}
      {...props}
    />
  );
}

/** `active` also sets aria-current. */
function NavigationMenuLink({
  className,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.Link>) {
  return (
    <NavigationMenuPrimitive.Link
      className={cn(
        "flex h-11 items-center rounded-lg px-3 font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground data-active:text-foreground data-active:underline",
        className,
      )}
      {...props}
    />
  );
}

export { NavigationMenu, NavigationMenuList, NavigationMenuItem, NavigationMenuLink };
