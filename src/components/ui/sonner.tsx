"use client";

import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

// Colors are CSS variables that follow `.dark`, so sonner's own `theme` is not needed.
// `!` beats sonner's stylesheet, which is injected at runtime.
/** sonner falls back to the English "Notifications", so the label is required. */
function Toaster(props: ToasterProps & { containerAriaLabel: string }) {
  return (
    <Sonner
      icons={{
        success: <CircleCheckIcon aria-hidden strokeWidth={1.75} className="size-5" />,
        error: (
          <CircleAlertIcon aria-hidden strokeWidth={1.75} className="size-5 text-destructive" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
          fontFamily: "inherit",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "gap-3! text-sm! duration-base! ease-out! data-[removed=true]:duration-fast!",
          icon: "m-0! size-5!",
          description: "text-muted-foreground!",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
