import { useCallback, useEffect, useRef, useState } from "react"
import { ApiError, api, type RunCounts, type RunLog, type RunStatus, type RunSummary } from "@/lib/api"
import { useVisibleInterval } from "@/hooks/use-visible-interval"
import { REFRESH_MS } from "@/hooks/use-tasks"

export const PAGE_SIZE = 50
export const STRIP_SIZE = 120

export interface RunsState {
  runs: RunSummary[] | null
  counts: RunCounts | null
  next: string | null
  error: ApiError | null
  loadingOlder: boolean
  loadOlder: () => Promise<void>
  refresh: () => Promise<void>
}

const asError = (e: unknown) => (e instanceof ApiError ? e : new ApiError(String(e), 0))

// One task's runs, newest first, a page at a time. A refresh reloads only the
// newest page and keeps the older pages already loaded below it.
export function useRuns(taskId: string | null, status: RunStatus | undefined): RunsState {
  const [runs, setRuns] = useState<RunSummary[] | null>(null)
  const [counts, setCounts] = useState<RunCounts | null>(null)
  const [next, setNext] = useState<string | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const pages = useRef(1)
  const key = `${taskId}:${status ?? ""}`
  const current = useRef(key)
  current.current = key

  const refresh = useCallback(async () => {
    if (!taskId) return
    const asked = `${taskId}:${status ?? ""}`
    try {
      const page = await api.runs(taskId, { limit: PAGE_SIZE, status })
      if (current.current !== asked) return
      setCounts(page.counts)
      setError(null)
      setRuns((prev) => {
        if (pages.current === 1 || !prev || page.runs.length === 0) return page.runs
        const oldest = page.runs[page.runs.length - 1]!.file
        return [...page.runs, ...prev.filter((run) => run.file < oldest)]
      })
      if (pages.current === 1) setNext(page.next)
    } catch (e) {
      if (current.current === asked) setError(asError(e))
    }
  }, [taskId, status])

  const loadOlder = useCallback(async () => {
    if (!taskId || !next) return
    setLoadingOlder(true)
    try {
      const page = await api.runs(taskId, { limit: PAGE_SIZE, status, before: next })
      pages.current += 1
      setRuns((prev) => [...(prev ?? []), ...page.runs])
      setNext(page.next)
      setCounts(page.counts)
    } catch (e) {
      setError(asError(e))
    } finally {
      setLoadingOlder(false)
    }
  }, [taskId, status, next])

  useEffect(() => {
    pages.current = 1
    setRuns(null)
    setCounts(null)
    setNext(null)
    setError(null)
    void refresh()
  }, [refresh])
  useVisibleInterval(() => void refresh(), REFRESH_MS, taskId !== null)

  return { runs, counts, next, error, loadingOlder, loadOlder, refresh }
}

// The newest STRIP_SIZE runs for the history strip, whatever the filter.
export function useRunStrip(taskId: string | null): RunSummary[] | null {
  const [runs, setRuns] = useState<RunSummary[] | null>(null)
  const refresh = useCallback(async () => {
    if (!taskId) return
    try {
      const page = await api.runs(taskId, { limit: STRIP_SIZE })
      setRuns(page.runs)
    } catch {
      // The table below shows the error; the strip just stays as it was.
    }
  }, [taskId])
  useEffect(() => {
    setRuns(null)
    void refresh()
  }, [refresh])
  useVisibleInterval(() => void refresh(), REFRESH_MS, taskId !== null)
  return runs
}

export interface RunLogState {
  log: RunLog | null
  error: ApiError | null
  retry: () => void
}

// A finished run's log never changes, so it's read once. A run still going
// is read again with the runs refresh.
export function useRunLog(taskId: string, run: RunSummary | null): RunLogState {
  const [log, setLog] = useState<RunLog | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [attempt, setAttempt] = useState(0)
  const file = run?.file ?? null
  const live = run?.status === "running"

  useEffect(() => {
    setLog(null)
  }, [taskId, file])

  useEffect(() => {
    if (!file) return
    let cancelled = false
    setError(null)
    api.run(taskId, file).then(
      (data) => !cancelled && setLog(data),
      (e) => !cancelled && setError(asError(e)),
    )
    return () => {
      cancelled = true
    }
  }, [taskId, file, attempt])

  useVisibleInterval(() => setAttempt((n) => n + 1), REFRESH_MS, live)

  return { log, error, retry: () => setAttempt((n) => n + 1) }
}
