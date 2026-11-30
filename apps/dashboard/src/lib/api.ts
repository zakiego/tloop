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

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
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
  runs: (id: string, limit = 50) =>
    request<{ runs: RunSummary[] }>(`${task(id)}/runs?limit=${limit}`).then((r) => r.runs),
  run: (id: string, file: string) =>
    request<{ file: string; content: string }>(`${task(id)}/runs/${encodeURIComponent(file)}`).then((r) => r.content),
}
