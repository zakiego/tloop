import { useEffect, useMemo, useState } from "react"
import { CircleAlert, MousePointerClick } from "lucide-react"
import type { ApiError, Task } from "@/lib/api"
import type { ViewState } from "@/hooks/use-view-state"
import { useMediaQuery } from "@/hooks/use-media-query"
import { filterCounts } from "@/lib/filter"
import { countOf, formatCount } from "@/lib/format"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { NoTasks, TaskListPane } from "@/views/task-list-pane"
import { TaskPane, type TaskActionsProps } from "@/views/task-pane"

export interface DashboardViewProps extends TaskActionsProps {
  tasks: Task[] | null
  error: ApiError | null
  onRetry: () => void
  view: ViewState
  onView: (patch: Partial<ViewState>, mode?: "push" | "replace") => void
  onNew: () => void
}

// Relative times ("4 min ago") move on their own between refreshes.
function useNow(ms = 30_000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), ms)
    return () => clearInterval(timer)
  }, [ms])
  return now
}

// Two panes on a wide screen: the task list on the left, the open task on
// the right, each scrolling on its own. On a phone the open task replaces the
// list, and the back button returns to it.
export function DashboardView({ tasks, error, onRetry, view, onView, onNew, ...actions }: DashboardViewProps) {
  const wide = useMediaQuery("(min-width: 768px)")
  const now = useNow()
  const selected = tasks?.find((t) => t.id === view.task) ?? null

  function open(id: string) {
    if (id === view.task) return
    // A phone pushes the task like a page, so Back closes it.
    onView({ task: id }, wide || view.task ? "replace" : "push")
  }

  function back() {
    if (history.state?.tloop) history.back()
    else onView({ task: null })
  }

  const list = (
    <TaskListPane
      tasks={tasks}
      error={error}
      onRetry={onRetry}
      q={view.q}
      filter={view.filter}
      sort={view.sort}
      onView={(patch) => onView(patch)}
      selectedId={view.task}
      onOpen={open}
      onNew={onNew}
      selectOnArrow={wide}
      now={now}
    />
  )

  // No tasks yet: one empty state across the whole screen, not squeezed into the list column.
  if (wide && tasks?.length === 0) {
    return (
      <main className="grid min-h-0 flex-1 place-items-center overflow-y-auto p-6">
        <div className="flex w-full max-w-md flex-col gap-3">
          {error && (
            <Alert variant="warning">
              <CircleAlert aria-hidden="true" />
              <AlertTitle>Couldn't refresh</AlertTitle>
              <AlertDescription>{error.message}</AlertDescription>
              <AlertAction>
                <Button size="sm" variant="outline" onClick={onRetry}>
                  Retry
                </Button>
              </AlertAction>
            </Alert>
          )}
          <NoTasks onNew={onNew} className="m-0 w-full" />
        </div>
      </main>
    )
  }

  if (!wide) {
    return (
      <main className="flex min-h-0 flex-1 flex-col">
        {selected ? <TaskPane key={selected.id} task={selected} now={now} fill={false} onBack={back} {...actions} /> : list}
      </main>
    )
  }

  return (
    <main className="grid min-h-0 flex-1 grid-cols-[22.5rem_minmax(0,1fr)] lg:grid-cols-[25rem_minmax(0,1fr)]">
      <div className="flex min-h-0 flex-col border-r">{list}</div>
      <div className="flex min-h-0 flex-col overflow-y-auto">
        {selected ? <TaskPane key={selected.id} task={selected} now={now} fill {...actions} /> : <NoSelection tasks={tasks} />}
      </div>
    </main>
  )
}

function NoSelection({ tasks }: { tasks: Task[] | null }) {
  const counts = useMemo(() => filterCounts(tasks ?? [], ""), [tasks])
  if (!tasks || tasks.length === 0) return null
  return (
    <div className="grid flex-1 place-items-center p-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <MousePointerClick aria-hidden="true" className="size-5 text-faint" />
        <p className="text-sm text-foreground-secondary">Select a task</p>
        <p className="text-caption text-muted-foreground tabular-nums">
          {countOf(counts.all, "task")} · {formatCount(counts.failing)} failing · {formatCount(counts.running)} running · {formatCount(counts.stopped)} stopped ·{" "}
          {formatCount(counts.disabled)} disabled
        </p>
      </div>
    </div>
  )
}
