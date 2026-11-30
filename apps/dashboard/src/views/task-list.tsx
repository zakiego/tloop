import { CircleAlert, Plus, RotateCw, Terminal } from "lucide-react"
import type { ApiError, Task } from "@/lib/api"
import { addCommand, hoursLabel, relativeTime, runDate, runOutcome } from "@/lib/format"
import { RunStatusLabel, TaskStatusLabel } from "@/components/status"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export interface TaskListProps {
  tasks: Task[] | null
  error: ApiError | null
  onRetry: () => void
  selectedId: string | null
  onSelect: (id: string) => void
  onNew: () => void
  now: Date
}

const COLUMNS = "@3xl/list:grid-cols-[minmax(0,1fr)_7.5rem_8rem_11rem_3.5rem]"

export function TaskList({ tasks, error, onRetry, selectedId, onSelect, onNew, now }: TaskListProps) {
  return (
    <section aria-labelledby="tasks-heading" className="@container/list flex min-w-0 flex-col gap-4">
      <div className="flex items-center gap-3">
        <h1 id="tasks-heading" className="text-title">
          Tasks
        </h1>
        {tasks && tasks.length > 0 && <span className="font-mono text-caption text-muted-foreground">{tasks.length}</span>}
        <Button className="ms-auto" onClick={onNew}>
          <Plus aria-hidden="true" />
          New task
        </Button>
      </div>

      {error && tasks !== null && (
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

      {tasks === null && error ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>Couldn't load your tasks</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
          <AlertAction>
            <Button size="sm" variant="outline" onClick={onRetry}>
              <RotateCw aria-hidden="true" />
              Retry
            </Button>
          </AlertAction>
        </Alert>
      ) : tasks === null ? (
        <ListSkeleton />
      ) : tasks.length === 0 ? (
        <EmptyTasks onNew={onNew} />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-panel">
          <div
            aria-hidden="true"
            className={cn(
              "hidden gap-4 border-b px-4 py-2 text-overline text-faint @3xl/list:grid",
              COLUMNS,
            )}
          >
            <span>Task</span>
            <span>Status</span>
            <span>Schedule</span>
            <span>Last run</span>
            <span className="text-end">Runs</span>
          </div>
          <ul className="divide-y">
            {tasks.map((task) => (
              <li key={task.id}>
                <TaskRow task={task} selected={task.id === selectedId} onSelect={onSelect} now={now} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function TaskRow({ task, selected, onSelect, now }: { task: Task; selected: boolean; onSelect: (id: string) => void; now: Date }) {
  const last = task.lastRun
  return (
    <button
      type="button"
      onClick={() => onSelect(task.id)}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "grid w-full cursor-pointer grid-cols-1 items-center gap-x-4 gap-y-1.5 px-4 py-3 text-start transition-colors duration-150 hover:bg-white/[0.03] aria-[current=true]:bg-accent/70",
        COLUMNS,
      )}
    >
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-sm font-medium text-foreground">{task.name}</span>
        <code className="truncate font-mono text-caption text-muted-foreground">{task.cmd}</code>
      </span>

      <span className="flex min-w-0 items-center gap-3 @3xl/list:contents">
        <TaskStatusLabel status={task.status} />
        <span className="flex items-center gap-2 font-mono text-caption text-foreground-secondary @3xl/list:flex-col @3xl/list:items-start @3xl/list:gap-0">
          <span>every {task.interval}</span>
          <span className="text-muted-foreground">{hoursLabel(task.hours)}</span>
        </span>
      </span>
      <span className="flex min-w-0 items-center gap-3 @3xl/list:contents">
        <span className="flex min-w-0 items-center gap-2 text-caption">
          {last ? (
            <>
              <RunStatusLabel status={last.status} hideWord />
              <span className="text-foreground-secondary">{relativeTime(runDate(last.startedAt), now)}</span>
              <span className={cn("font-mono", last.status === "failed" ? "text-destructive-fg" : "text-muted-foreground")}>
                {runOutcome(last)}
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">No runs yet</span>
          )}
        </span>
        <span className="ms-auto font-mono text-caption text-muted-foreground tabular-nums @3xl/list:ms-0 @3xl/list:text-end">
          <span className="@3xl/list:hidden">runs </span>
          {task.runCount}
        </span>
      </span>
    </button>
  )
}

function ListSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border bg-panel" aria-busy="true" aria-label="Loading tasks">
      {["a", "b", "c", "d"].map((key) => (
        <div key={key} className="flex flex-col gap-2 border-b px-4 py-3.5 last:border-b-0">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-3 w-64 max-w-full" />
        </div>
      ))}
    </div>
  )
}

function EmptyTasks({ onNew }: { onNew: () => void }) {
  return (
    <Empty className="border bg-panel">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Terminal aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>No tasks yet</EmptyTitle>
        <EmptyDescription>Add a shell command and how often it runs. launchd takes it from there.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={onNew}>
          <Plus aria-hidden="true" />
          New task
        </Button>
        <p className="text-caption text-muted-foreground">Or from your terminal:</p>
        {/* Each flag stays whole on a phone, and copying keeps the real spaces. */}
        <code className="block w-full rounded-lg border bg-code px-3 py-2 text-start font-mono text-caption text-foreground-secondary">
          {addCommand()
            .split(/ (?=--)/)
            .map((part, i) => (
              <span key={part}>
                {i > 0 && " "}
                <span className="whitespace-nowrap">{part}</span>
              </span>
            ))}
        </code>
      </EmptyContent>
    </Empty>
  )
}
