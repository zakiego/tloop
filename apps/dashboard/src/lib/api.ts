// The JSON API `tloop dashboard` serves (src/dashboard/server.ts). The session
// cookie rides along with same-origin requests, so nothing here holds a token.

export type TaskStatus = "running" | "stopped" | "disabled"
export type RunStatus = "ok" | "failed" | "skipped" | "running"

export interface RunSummary {
  file: string
  startedAt: string
  status: RunStatus
  exitCode: number | null
}

export interface Task {
  id: string
  name: string
  cmd: string
  cwd?: string
  interval: string
  hours?: string
  enabled: boolean
  createdAt: string
  status: TaskStatus
  runCount: number
  lastRun: RunSummary | null
  /** The last 20 outcomes, oldest first. */
  recent: RunStatus[]
}

export interface RunCounts {
  all: number
  ok: number
  failed: number
  skipped: number
  running: number
}

export interface RunPage {
  runs: RunSummary[]
  /** Pass as `before` for the next page, or null when there's nothing older. */
  next: string | null
  counts: RunCounts
}

export interface RunLog {
  file: string
  content: string
  size: number
  truncated: boolean
}

export interface RunQuery {
  limit?: number
  before?: string
  status?: RunStatus
}

export interface TaskInput {
  name: string
  cmd: string
  interval: string
  cwd?: string
  hours?: string
}

export interface TaskChanges {
  name?: string
  cmd?: string
  interval?: string
  cwd?: string | null
  hours?: string | null
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

export interface ApiRequest {
  method?: string
  body?: unknown
}

async function request<T>(path: string, init: ApiRequest = {}): Promise<T> {
  // Dev only: ?data=worst and friends answer from src/dev/fixtures.ts. The
  // branch is dead code in a production build, so the fixtures never ship.
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has("data")) {
    const { fixtureRequest } = await import("@/dev/fixtures")
    return fixtureRequest<T>(path, init)
  }
  let res: Response
  try {
    res = await fetch(path, {
      method: init.method ?? "GET",
      credentials: "same-origin",
      headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    })
  } catch {
    throw new ApiError("Can't reach tloop dashboard. Is it still running in your terminal?", 0)
  }
  const data = (await res.json().catch(() => null)) as ({ error?: string } & T) | null
  if (!res.ok) throw new ApiError(data?.error ?? `The dashboard answered ${res.status}`, res.status)
  return data as T
}

const task = (id: string) => `/api/tasks/${encodeURIComponent(id)}`

export const api = {
  meta: () => request<{ version: string }>("/api/meta"),
  tasks: () => request<{ tasks: Task[] }>("/api/tasks").then((r) => r.tasks),
  task: (id: string) => request<{ task: Task }>(task(id)).then((r) => r.task),
  create: (input: TaskInput) => request<{ task: Task }>("/api/tasks", { method: "POST", body: input }).then((r) => r.task),
  update: (id: string, changes: TaskChanges) =>
    request<{ task: Task }>(task(id), { method: "PATCH", body: changes }).then((r) => r.task),
  remove: (id: string) => request<{ deleted: string }>(task(id), { method: "DELETE" }),
  start: (id: string) => request<{ task: Task }>(`${task(id)}/start`, { method: "POST" }).then((r) => r.task),
  stop: (id: string) => request<{ task: Task }>(`${task(id)}/stop`, { method: "POST" }).then((r) => r.task),
  trigger: (id: string) => request<{ task: Task }>(`${task(id)}/trigger`, { method: "POST" }).then((r) => r.task),
  runs: (id: string, query: RunQuery = {}) => {
    const params = new URLSearchParams({ limit: String(query.limit ?? 50) })
    if (query.before) params.set("before", query.before)
    if (query.status) params.set("status", query.status)
    return request<RunPage>(`${task(id)}/runs?${params}`)
  },
  run: (id: string, file: string) => request<RunLog>(`${task(id)}/runs/${encodeURIComponent(file)}`),
}
