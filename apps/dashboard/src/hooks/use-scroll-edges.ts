import { useEffect, useState, type RefObject } from "react"

export interface ScrollEdges {
  /** There's more to scroll back to. */
  start: boolean
  /** There's more to scroll on to. */
  end: boolean
}

// Which ends of a scroller hide content, so a fade can mark them. A cut-off
// tab or row with no fade reads as a bug; a fade says "scroll for more".
export function useScrollEdges(ref: RefObject<HTMLElement | null>, axis: "x" | "y"): ScrollEdges {
  const [edges, setEdges] = useState<ScrollEdges>({ start: false, end: false })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const pos = axis === "x" ? el.scrollLeft : el.scrollTop
      const max = axis === "x" ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight
      const next = { start: pos > 1, end: pos < max - 1 }
      setEdges((prev) => (prev.start === next.start && prev.end === next.end ? prev : next))
    }
    update()
    el.addEventListener("scroll", update, { passive: true })
    const resize = new ResizeObserver(update)
    resize.observe(el)
    for (const child of Array.from(el.children)) resize.observe(child)
    return () => {
      el.removeEventListener("scroll", update)
      resize.disconnect()
    }
  }, [ref, axis])

  return edges
}

/** A mask that fades whichever ends still hide content. */
export function fadeMask({ start, end }: ScrollEdges, axis: "x" | "y", size = 24): string | undefined {
  if (!start && !end) return undefined
  const dir = axis === "x" ? "to right" : "to bottom"
  return `linear-gradient(${dir}, ${start ? "transparent" : "black"}, black ${size}px, black calc(100% - ${size}px), ${end ? "transparent" : "black"})`
}
