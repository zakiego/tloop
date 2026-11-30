import { useCallback, useSyncExternalStore } from "react"

export type Filter = "all" | "failing" | "running" | "stopped" | "disabled"
export type Sort = "last" | "failing" | "name" | "runs"

export interface ViewState {
  q: string
  filter: Filter
  sort: Sort
  task: string | null
}

const FILTERS: Filter[] = ["all", "failing", "running", "stopped", "disabled"]
const SORTS: Sort[] = ["last", "failing", "name", "runs"]
const CHANGE = "tloop:viewstate"

let cachedSearch = ""
let cached: ViewState = { q: "", filter: "all", sort: "last", task: null }

function read(): ViewState {
  const search = window.location.search
  if (search === cachedSearch) return cached
  const params = new URLSearchParams(search)
  const filter = params.get("filter") as Filter
  const sort = params.get("sort") as Sort
  cachedSearch = search
  cached = {
    q: params.get("q") ?? "",
    filter: FILTERS.includes(filter) ? filter : "all",
    sort: SORTS.includes(sort) ? sort : "last",
    task: params.get("task"),
  }
  return cached
}

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange)
  window.addEventListener(CHANGE, onChange)
  return () => {
    window.removeEventListener("popstate", onChange)
    window.removeEventListener(CHANGE, onChange)
  }
}

// Search, filter, sort and the open task live in the query string, so a
// reload keeps them and the back button closes a task opened on a phone.
export function useViewState(): [ViewState, (patch: Partial<ViewState>, mode?: "push" | "replace") => void] {
  const state = useSyncExternalStore(subscribe, read, read)
  const update = useCallback((patch: Partial<ViewState>, mode: "push" | "replace" = "replace") => {
    const params = new URLSearchParams(window.location.search)
    const next = { ...read(), ...patch }
    const defaults: ViewState = { q: "", filter: "all", sort: "last", task: null }
    for (const key of ["q", "filter", "sort", "task"] as const) {
      const value = next[key]
      if (value === null || value === defaults[key]) params.delete(key)
      else params.set(key, value)
    }
    const query = params.toString()
    const url = `${window.location.pathname}${query ? `?${query}` : ""}`
    if (mode === "push") history.pushState({ tloop: true }, "", url)
    else history.replaceState(history.state, "", url)
    window.dispatchEvent(new Event(CHANGE))
  }, [])
  return [state, update]
}
