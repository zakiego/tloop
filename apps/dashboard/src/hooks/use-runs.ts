import { useCallback, useEffect, useState } from "react"
import { ApiError, api, type RunSummary } from "@/lib/api"
import { useVisibleInterval } from "@/hooks/use-visible-interval"
import { REFRESH_MS } from "@/hooks/use-tasks"

export interface RunsState {
  runs: RunSummary[] | null
  error: ApiError | null
  refresh: () => Promise<void>
}

// One task's runs, newest first, refreshed with the list.
export function useRuns(taskId: string | null): RunsState {
  const [runs, setRuns] = useState<RunSummary[] | null>(null)
  const [error, setError] = useState<ApiError | null>(null)

  const refresh = useCallback(async () => {
    if (!taskId) return
    try {
      setRuns(await api.runs(taskId))
      setError(null)
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(String(e), 0))
    }
  }, [taskId])

  useEffect(() => {
    setRuns(null)
    setError(null)
    void refresh()
  }, [refresh])
  useVisibleInterval(() => void refresh(), REFRESH_MS, taskId !== null)

  return { runs, error, refresh }
}

export interface RunLogState {
  content: string | null
  error: ApiError | null
  retry: () => void
}

// A finished run's log never changes, so it's read once. A run still going
// is read again with the runs refresh.
export function useRunLog(taskId: string, run: RunSummary | null): RunLogState {
  const [content, setContent] = useState<string | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [attempt, setAttempt] = useState(0)
  const file = run?.file ?? null
  const live = run?.status === "running"

  useEffect(() => {
    if (!file) return
    let cancelled = false
    setError(null)
    api.run(taskId, file).then(
      (text) => !cancelled && setContent(text),
      (e) => !cancelled && setError(e instanceof ApiError ? e : new ApiError(String(e), 0)),
    )
    return () => {
      cancelled = true
    }
  }, [taskId, file, attempt])

  useEffect(() => {
    setContent(null)
  }, [taskId, file])

  useVisibleInterval(() => setAttempt((n) => n + 1), REFRESH_MS, live)

  return { content, error, retry: () => setAttempt((n) => n + 1) }
}
