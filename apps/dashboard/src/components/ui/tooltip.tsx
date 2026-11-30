import * as React from "react"
import {
  Tooltip,
  TooltipContent as TooltipContentPrimitive,
  TooltipTrigger as TooltipTriggerPrimitive,
} from "@ui-sdk/react/tooltip"

import { partRender } from "@/components/ui/button"
import { cnState } from "@/lib/utils"

// A render={<Button />} trigger becomes a plain styled button, so the
// tooltip's trigger is the one control on that element.
function TooltipTrigger({ render, ...props }: React.ComponentProps<typeof TooltipTriggerPrimitive>) {
  return <TooltipTriggerPrimitive render={partRender(render)} {...props} />
}

// Fades and grows out of its trigger. The next tooltip in a group opens at
// once, and less motion keeps only the fade.
function TooltipContent({ className, ...props }: React.ComponentProps<typeof TooltipContentPrimitive>) {
  return (
    <TooltipContentPrimitive
      sideOffset={6}
      className={cnState(
        "z-50 max-w-64 origin-(--transform-origin) rounded-md bg-popover px-2.5 py-1.5 text-caption text-foreground shadow-(--shadow-elevated) transition-[opacity,scale] duration-150 ease-emphasized data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 data-instant:transition-none motion-reduce:data-starting-style:scale-100",
        className,
      )}
      {...props}
    />
  )
}

export { Tooltip, TooltipContent, TooltipTrigger }
