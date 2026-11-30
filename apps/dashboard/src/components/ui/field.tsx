import * as React from "react"
import {
  Field as FieldPrimitive,
  FieldDescription as FieldDescriptionPrimitive,
  FieldError as FieldErrorPrimitive,
  FieldLabel as FieldLabelPrimitive,
} from "@ui-sdk/react/field"

import { cnState } from "@/lib/utils"

function Field({ className, ...props }: React.ComponentProps<typeof FieldPrimitive>) {
  return <FieldPrimitive className={cnState("flex w-full min-w-0 flex-col gap-1.5", className)} {...props} />
}

function FieldLabel({ className, ...props }: React.ComponentProps<typeof FieldLabelPrimitive>) {
  return (
    <FieldLabelPrimitive
      className={cnState("w-fit text-caption font-medium text-foreground-secondary select-none", className)}
      {...props}
    />
  )
}

function FieldDescription({ className, ...props }: React.ComponentProps<typeof FieldDescriptionPrimitive>) {
  return <FieldDescriptionPrimitive className={cnState("text-caption text-muted-foreground", className)} {...props} />
}

function FieldError({ className, ...props }: React.ComponentProps<typeof FieldErrorPrimitive>) {
  return <FieldErrorPrimitive className={cnState("text-caption text-destructive-fg", className)} {...props} />
}

export { Field, FieldDescription, FieldError, FieldLabel }
