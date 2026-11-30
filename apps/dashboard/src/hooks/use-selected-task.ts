import { useCallback, useSyncExternalStore } from "react"

// The open task lives in the hash (#task=abc123), so a reload keeps it open
// and the back button closes it.
function read(): string | null {
  return new URLSearchParams(window.location.hash.slice(1)).get("task")
}

export function useSelectedTask(): [string | null, (id: string | null) => void] {
  const selected = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("hashchange", onChange)
      return () => window.removeEventListener("hashchange", onChange)
    },
    read,
    () => null,
  )
  const select = useCallback((id: string | null) => {
    if (id) {
      window.location.hash = `task=${encodeURIComponent(id)}`
      return
    }
    // replaceState doesn't fire hashchange on its own.
    history.replaceState(null, "", window.location.pathname + window.location.search)
    window.dispatchEvent(new HashChangeEvent("hashchange"))
  }, [])
  return [selected, select]
}
