import type { Task } from "@/lib/api"
import type { Filter, Sort } from "@/hooks/use-view-state"
import { lastRunTime } from "@/lib/format"

export function isFailing(task: Task): boolean {
  return task.lastRun?.status === "failed"
}

function matches(task: Task, filter: Filter): boolean {
  if (filter === "all") return true
  if (filter === "failing") return isFailing(task)
  return task.status === filter
}

function searchHit(task: Task, needle: string): boolean {
  if (!needle) return true
  return task.name.toLowerCase().includes(needle) || task.cmd.toLowerCase().includes(needle) || task.id.includes(needle)
}

const byName = (a: Task, b: Task) => a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true })
const byLastRun = (a: Task, b: Task) => lastRunTime(b) - lastRunTime(a) || byName(a, b)

const SORTERS: Record<Sort, (a: Task, b: Task) => number> = {
  last: byLastRun,
  failing: (a, b) => Number(isFailing(b)) - Number(isFailing(a)) || byLastRun(a, b),
  name: byName,
  runs: (a, b) => b.runCount - a.runCount || byName(a, b),
}

export function visibleTasks(tasks: Task[], q: string, filter: Filter, sort: Sort): Task[] {
  const needle = q.trim().toLowerCase()
  return tasks.filter((t) => searchHit(t, needle) && matches(t, filter)).sort(SORTERS[sort])
}

export function filterCounts(tasks: Task[], q: string): Record<Filter, number> {
  const needle = q.trim().toLowerCase()
  const counts: Record<Filter, number> = { all: 0, failing: 0, running: 0, stopped: 0, disabled: 0 }
  for (const task of tasks) {
    if (!searchHit(task, needle)) continue
    counts.all++
    if (isFailing(task)) counts.failing++
    counts[task.status]++
  }
  return counts
}
