import { useEffect, useRef } from "react"

// Calls `tick` every `ms` while the page is visible, and once more as soon as
// it becomes visible again, so a tab left in the background makes no requests.
export function useVisibleInterval(tick: () => void, ms: number, enabled = true) {
  const latest = useRef(tick)
  latest.current = tick

  useEffect(() => {
    if (!enabled) return
    let timer: ReturnType<typeof setInterval> | undefined
    const start = () => {
      clearInterval(timer)
      timer = setInterval(() => latest.current(), ms)
    }
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        latest.current()
        start()
      } else {
        clearInterval(timer)
      }
    }
    if (document.visibilityState === "visible") start()
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [ms, enabled])
}
