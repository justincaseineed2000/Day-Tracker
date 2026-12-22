import type { ComponentProps, ReactElement, ReactNode } from "react";
import { Popover as Base } from "@base-ui/react/popover";
import { cn } from "@/lib/utils";

export const Popover = Base.Root;

export function PopoverTrigger({
  asChild,
  children,
  ...props
}: Omit<ComponentProps<typeof Base.Trigger>, "children"> & {
  asChild?: boolean;
  children?: ReactNode;
}) {
  return asChild ? (
    <Base.Trigger {...props} render={children as ReactElement<Record<string, unknown>>} />
  ) : (
    <Base.Trigger {...props}>{children}</Base.Trigger>
  );
}

export function PopoverContent({
  className,
  align = "center",
  children,
}: {
  className?: string;
  align?: "start" | "center" | "end";
  children?: ReactNode;
}) {
  return (
    <Base.Portal>
      <Base.Positioner align={align} sideOffset={6} className="z-50">
        <Base.Popup
          className={cn("rounded-md border border-slate-200 bg-white p-4 shadow-md outline-none", className)}
        >
          {children}
        </Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
}
