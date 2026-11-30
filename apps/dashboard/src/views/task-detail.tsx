import { useEffect, useState, type ReactNode } from "react"
import { ChevronRight, CircleAlert, Pencil, Play, RotateCw, Square, Trash2, X, Zap } from "lucide-react"
import type { RunSummary, Task } from "@/lib/api"
import type { RunsState } from "@/hooks/use-runs"
import { clockTime, dateTime, hoursLabel, relativeTime, runDate, runOutcome, shortDate } from "@/lib/format"
import { RunLog } from "@/components/run-log"
import { RunStatusLabel, TaskStatusLabel } from "@/components/status"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export interface TaskDetailProps {
  task: Task
  runs: RunsState
  now: Date
  onClose?: () => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onStart: (id: string) => Promise<unknown>
  onStop: (id: string) => Promise<unknown>
  onTrigger: (id: string) => Promise<unknown>
  /** Rendered by the drawer, which brings its own title part. */
  title?: ReactNode
}

type Pending = "toggle" | "trigger" | null

export function TaskDetail({ task, runs, now, onClose, onEdit, onDelete, onStart, onStop, onTrigger, title }: TaskDetailProps) {
  const [pending, setPending] = useState<Pending>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [openRun, setOpenRun] = useState<string | null>(null)

  useEffect(() => {
    setActionError(null)
    setNote(null)
    setOpenRun(null)
  }, [task.id])

  async function act(kind: Exclude<Pending, null>, work: () => Promise<unknown>, done?: string) {
    setPending(kind)
    setActionError(null)
    setNote(null)
    try {
      await work()
      if (done) setNote(done)
    } catch (e) {
      setActionError(e instanceof Error ? e.message : String(e))
    } finally {
      setPending(null)
    }
  }

  const loaded = task.status === "running"
  const triggerReason =
    task.status === "disabled" ? "Start the task to run it now." : task.status === "stopped" ? "launchd doesn't have this task loaded. Start it to run it now." : null

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          {title ?? <h2 className="text-title [overflow-wrap:anywhere]">{task.name}</h2>}
          <div className="flex items-center gap-3">
            <TaskStatusLabel status={task.status} />
            <code className="font-mono text-caption text-muted-foreground">{task.id}</code>
          </div>
        </div>
        {onClose && (
          <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
            <X aria-hidden="true" />
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          {loaded ? (
            <Button variant="outline" disabled={pending !== null} onClick={() => act("toggle", () => onStop(task.id))}>
              <Square aria-hidden="true" />
              {pending === "toggle" ? "Stopping…" : "Stop"}
            </Button>
          ) : (
            <Button variant="outline" disabled={pending !== null} onClick={() => act("toggle", () => onStart(task.id))}>
              <Play aria-hidden="true" />
              {pending === "toggle" ? "Starting…" : "Start"}
            </Button>
          )}
          <Button
            variant="outline"
            disabled={!loaded || pending !== null}
            aria-describedby={triggerReason ? `trigger-reason-${task.id}` : undefined}
            onClick={() =>
              act(
                "trigger",
                async () => {
                  await onTrigger(task.id)
                  setTimeout(() => void runs.refresh(), 1500)
                },
                "launchd is running it now. The log shows up under Runs in a moment.",
              )
            }
          >
            <Zap aria-hidden="true" />
            {pending === "trigger" ? "Starting run…" : "Run now"}
          </Button>
          <Button variant="ghost" onClick={() => onEdit(task)}>
            <Pencil aria-hidden="true" />
            Edit
          </Button>
          <Button variant="destructive-ghost" className="ms-auto" onClick={() => onDelete(task)}>
            <Trash2 aria-hidden="true" />
            Delete
          </Button>
        </div>
        {triggerReason && (
          <p id={`trigger-reason-${task.id}`} className="text-caption text-muted-foreground">
            {triggerReason}
          </p>
        )}
        {note && (
          <p role="status" className="text-caption text-foreground-secondary">
            {note}
          </p>
        )}
        {actionError && (
          <Alert variant="destructive">
            <CircleAlert aria-hidden="true" />
            <AlertDescription>{actionError}</AlertDescription>
          </Alert>
        )}
      </div>

      <dl className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 text-sm">
        <dt className="text-caption text-muted-foreground">Command</dt>
        <dd className="min-w-0">
          <pre className="rounded-lg border bg-code px-3 py-2 font-mono text-caption whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">
            {task.cmd}
          </pre>
        </dd>
        <Row label="Every" mono>
          {task.interval}
        </Row>
        <Row label="Hours" mono>
          {hoursLabel(task.hours)}
        </Row>
        <Row label="Folder" mono={Boolean(task.cwd)}>
          {task.cwd ?? <span className="text-muted-foreground">launchd's default, /</span>}
        </Row>
        <Row label="Created">{shortDate(new Date(task.createdAt))}</Row>
        <Row label="Logs" mono>
          ~/.tloop/logs/{task.id}/
        </Row>
      </dl>

      <section aria-labelledby={`runs-${task.id}`} className="flex flex-col gap-2">
        <div className="flex items-baseline gap-2">
          <h3 id={`runs-${task.id}`} className="text-heading">
            Runs
          </h3>
          <span className="font-mono text-caption text-muted-foreground">{task.runCount}</span>
        </div>
        <RunList runs={runs} taskId={task.id} now={now} openRun={openRun} onToggle={(file) => setOpenRun(openRun === file ? null : file)} />
      </section>
    </div>
  )
}

function Row({ label, mono = false, children }: { label: string; mono?: boolean; children: ReactNode }) {
  return (
    <>
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className={cn("min-w-0 [overflow-wrap:anywhere] text-foreground-secondary", mono && "font-mono text-caption")}>{children}</dd>
    </>
  )
}

function RunList({
  runs,
  taskId,
  now,
  openRun,
  onToggle,
}: {
  runs: RunsState
  taskId: string
  now: Date
  openRun: string | null
  onToggle: (file: string) => void
}) {
  if (runs.error && runs.runs === null) {
    return (
      <Alert variant="destructive">
        <CircleAlert aria-hidden="true" />
        <AlertDescription className="flex flex-wrap items-center gap-3">
          <span className="min-w-0 flex-1">{runs.error.message}</span>
          <Button size="sm" variant="outline" onClick={() => void runs.refresh()}>
            <RotateCw aria-hidden="true" />
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    )
  }
  if (runs.runs === null) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading runs">
        <Skeleton className="h-9" />
        <Skeleton className="h-9" />
        <Skeleton className="h-9" />
      </div>
    )
  }
  if (runs.runs.length === 0) {
    return (
      <p className="rounded-lg border border-dashed px-3 py-4 text-center text-caption text-muted-foreground">
        No runs yet. The first one starts when launchd loads the task.
      </p>
    )
  }
  return (
    <ul className="flex flex-col overflow-hidden rounded-lg border">
      {runs.runs.map((run) => (
        <RunItem key={run.file} run={run} taskId={taskId} now={now} open={openRun === run.file} onToggle={onToggle} />
      ))}
    </ul>
  )
}

function RunItem({
  run,
  taskId,
  now,
  open,
  onToggle,
}: {
  run: RunSummary
  taskId: string
  now: Date
  open: boolean
  onToggle: (file: string) => void
}) {
  const started = runDate(run.startedAt)
  const logId = `log-${taskId}-${run.file}`
  return (
    <li className="border-b last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? logId : undefined}
        onClick={() => onToggle(run.file)}
        className="flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-start transition-colors duration-150 hover:bg-white/[0.03] aria-expanded:bg-accent/60"
      >
        <ChevronRight
          aria-hidden="true"
          className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none [[aria-expanded=true]>&]:rotate-90"
        />
        <RunStatusLabel status={run.status} className="w-[5.5rem] shrink-0" />
        <span className="min-w-0 flex-1 truncate text-caption text-foreground-secondary" title={dateTime(started)}>
          {relativeTime(started, now)}
          <span className="text-muted-foreground"> · {clockTime(started, now)}</span>
        </span>
        <span className={cn("shrink-0 font-mono text-caption", run.status === "failed" ? "text-destructive-fg" : "text-muted-foreground")}>
          {runOutcome(run)}
        </span>
      </button>
      {open && (
        <div id={logId} className="flex flex-col gap-1.5 px-3 pb-3">
          <code className="font-mono text-overline text-faint">{run.file}</code>
          <RunLog taskId={taskId} run={run} />
        </div>
      )}
    </li>
  )
}
