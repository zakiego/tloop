import * as React from "react"
import {
  NumberInput as NumberInputPrimitive,
  NumberInputControl as NumberInputControlPrimitive,
  NumberInputGroup as NumberInputGroupPrimitive,
} from "@ui-sdk/react/number-input"

import { cnState } from "@/lib/utils"

const NumberInput = NumberInputPrimitive

function NumberInputGroup({ className, ...props }: React.ComponentProps<typeof NumberInputGroupPrimitive>) {
  return <NumberInputGroupPrimitive className={cnState("flex w-full min-w-0", className)} {...props} />
}

function NumberInputControl({ className, ...props }: React.ComponentProps<typeof NumberInputControlPrimitive>) {
  return (
    <NumberInputControlPrimitive
      className={cnState(
        "h-8 w-full min-w-0 rounded-lg border border-input bg-background px-2.5 py-1 font-mono text-base tabular-nums transition-[border-color] duration-150 outline-none pointer-coarse:h-10 placeholder:text-muted-foreground hover:border-foreground/40 aria-invalid:border-destructive md:text-sm",
        className,
      )}
      {...props}
    />
  )
}

export { NumberInput, NumberInputControl, NumberInputGroup }
