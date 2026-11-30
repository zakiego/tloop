import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// tailwind-merge doesn't know the type roles in app.css, so it would read
// `text-caption` as a color and drop it next to `text-muted-foreground`.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["title", "heading", "caption", "overline"] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

type StateClassName<S> = string | ((state: S) => string | undefined) | undefined

// ui-sdk parts also take `className` as a function of their state.
export function cnState<S>(own: string, className: StateClassName<S>) {
  if (typeof className === "function") {
    return (state: S) => cn(own, className(state))
  }
  return cn(own, className)
}
