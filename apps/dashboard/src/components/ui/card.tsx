import type * as React from "react"

import { cn } from "@/lib/utils"

// A raised surface: a 1px ring, never a border plus a shadow. An optional
// header strip on the darker `strip` tone carries the card's label and actions.
// ui-sdk ships no card, so this is plain markup on the project's tokens.
function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card" className={cn("flex min-w-0 flex-col overflow-hidden rounded-xl bg-card ring-1 ring-line", className)} {...props} />
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn("flex min-h-10 shrink-0 items-center gap-3 border-b border-hairline bg-strip px-4 py-2 text-caption text-muted-foreground", className)}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 data-slot="card-title" className={cn("text-caption font-medium text-foreground-secondary", className)} {...props} />
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("flex min-h-11 shrink-0 items-center justify-between gap-3 border-t border-hairline bg-strip px-4 py-2 text-caption text-muted-foreground", className)}
      {...props}
    />
  )
}

export { Card, CardFooter, CardHeader, CardTitle }
