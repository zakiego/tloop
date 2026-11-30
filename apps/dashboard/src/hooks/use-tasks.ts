import { useCallback, useEffect, useState } from "react"
import { ApiError, api, type Task, type TaskChanges, type TaskInput } from "@/lib/api"
import { useVisibleInterval } from "@/hooks/use-visible-interval"

export const REFRESH_MS = 10_000

export interface TaskActions {
  create: (input: TaskInput) => Promise<Task>
  update: (id: string, changes: TaskChanges) => Promise<Task>
  remove: (id: string) => Promise<void>
  start: (id: string) => Promise<Task>
  stop: (id: string) => Promise<Task>
  trigger: (id: string) => Promise<Task>
}

export interface TasksState {
  tasks: Task[] | null
  error: ApiError | null
  refresh: () => Promise<void>
  actions: TaskActions
}

// The task list, refreshed every 10 s while the page is visible. Every action
// writes its result into the list right away instead of waiting for a refresh.
export function useTasks(): TasksState {
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [error, setError] = useState<ApiError | null>(null)

  const refresh = useCallback(async () => {
    try {
      setTasks(await api.tasks())
      setError(null)
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(String(e), 0))
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])
  useVisibleInterval(() => void refresh(), REFRESH_MS, error?.status !== 401)

  const put = useCallback((task: Task) => {
    setTasks((list) => {
      if (!list) return [task]
      return list.some((t) => t.id === task.id) ? list.map((t) => (t.id === task.id ? task : t)) : [...list, task]
    })
    return task
  }, [])

  const [actions] = useState<TaskActions>(() => ({
    create: (input) => api.create(input).then(put),
    update: (id, changes) => api.update(id, changes).then(put),
    remove: async (id) => {
      await api.remove(id)
      setTasks((list) => list?.filter((t) => t.id !== id) ?? null)
    },
    start: (id) => api.start(id).then(put),
    stop: (id) => api.stop(id).then(put),
    trigger: (id) => api.trigger(id).then(put),
  }))

  return { tasks, error, refresh, actions }
}
