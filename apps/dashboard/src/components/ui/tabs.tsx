import * as React from "react"
import {
  Tabs as TabsPrimitive,
  TabsIndicator as TabsIndicatorPrimitive,
  TabsList as TabsListPrimitive,
  TabsPanel as TabsPanelPrimitive,
  TabsTab as TabsTabPrimitive,
} from "@ui-sdk/react/tabs"

import { formatCount } from "@/lib/format"
import { fadeMask, useScrollEdges } from "@/hooks/use-scroll-edges"
import { cn, cnState } from "@/lib/utils"

// Line tabs: plain labels on one hairline, a 2px bar under the selected one.
const Tabs = TabsPrimitive

function TabsList({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof TabsListPrimitive>, "children"> & { children?: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const mask = fadeMask(useScrollEdges(ref, "x"), "x")
  return (
    <TabsListPrimitive
      ref={ref}
      style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
      className={cnState("relative flex shrink-0 items-stretch gap-3.5 overflow-x-auto border-b [scrollbar-width:none]", className)}
      {...props}
    >
      {children}
      <TabsIndicatorPrimitive className="absolute bottom-0 left-(--active-tab-left) h-0.5 w-(--active-tab-width) rounded-full bg-foreground transition-[left,width] duration-200 ease-[cubic-bezier(0.77,0,0.175,1)] not-data-visible:hidden data-[activation-direction=none]:transition-none motion-reduce:transition-none" />
    </TabsListPrimitive>
  )
}

function TabsTab({
  className,
  count,
  children,
  ...props
}: Omit<React.ComponentProps<typeof TabsTabPrimitive>, "children"> & { count?: number; children?: React.ReactNode }) {
  return (
    <TabsTabPrimitive
      className={cnState(
        "inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 text-caption font-medium whitespace-nowrap text-muted-foreground outline-none transition-colors duration-150 hover:text-foreground-secondary focus-visible:text-foreground data-selected:text-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-3.5 [&_svg]:shrink-0",
        className,
      )}
      {...props}
    >
      {children}
      {count !== undefined && <span className={cn("font-mono text-overline font-normal tabular-nums text-faint")}>{formatCount(count)}</span>}
    </TabsTabPrimitive>
  )
}

function TabsPanel({ className, ...props }: React.ComponentProps<typeof TabsPanelPrimitive>) {
  return <TabsPanelPrimitive className={cnState("outline-none", className)} {...props} />
}

export { Tabs, TabsList, TabsTab, TabsPanel }
