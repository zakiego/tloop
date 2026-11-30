import { useEffect, useState } from "react"
import { ArrowLeft, CircleAlert, Pencil, Play, Square, Trash2, Zap } from "lucide-react"
import type { Task } from "@/lib/api"
import { TaskStatusLabel } from "@/components/status"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"
import { DetailsTab } from "@/views/details-tab"
import { RunsTab } from "@/views/runs-tab"
import { cn } from "@/lib/utils"

export interface TaskActionsProps {
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onStart: (id: string) => Promise<unknown>
  onStop: (id: string) => Promise<unknown>
  onTrigger: (id: string) => Promise<unknown>
}

type Pending = "toggle" | "trigger" | null

// The open task. On a wide screen it fills the right pane and its runs scroll
// on their own; on a phone it's a full page with a back button.
export function TaskPane({
  task,
  now,
  fill,
  onBack,
  onEdit,
  onDelete,
  onStart,
  onStop,
  onTrigger,
}: TaskActionsProps & { task: Task; now: Date; fill: boolean; onBack?: () => void }) {
  const [tab, setTab] = useState<"runs" | "details">("runs")
  const [pending, setPending] = useState<Pending>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [triggered, setTriggered] = useState(0)

  useEffect(() => {
    setActionError(null)
    setNote(null)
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
  const triggerReason = task.status === "running" ? null : "Start the task to run it now"

  return (
    <article aria-labelledby={`task-title-${task.id}`} className={cn("flex flex-col", fill && "min-h-0 flex-1")}>
      <header className="flex shrink-0 flex-col gap-3 px-4 pt-4 sm:px-6">
        {onBack && (
          <Button variant="ghost" size="sm" className="-ms-2 self-start" onClick={onBack}>
            <ArrowLeft aria-hidden="true" />
            Tasks
          </Button>
        )}
        <div className="flex flex-col gap-1.5">
          <h2 id={`task-title-${task.id}`} title={task.name} className="line-clamp-2 text-title [overflow-wrap:anywhere]">
            {task.name}
          </h2>
          <div className="flex items-center gap-3">
            <TaskStatusLabel status={task.status} />
            <code className="font-mono text-caption text-muted-foreground">{task.id}</code>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
            title={triggerReason ?? undefined}
            aria-describedby={triggerReason ? `trigger-reason-${task.id}` : undefined}
            onClick={() =>
              act(
                "trigger",
                async () => {
                  await onTrigger(task.id)
                  setTriggered((n) => n + 1)
                },
                "launchd is running it now. The run shows up in a moment.",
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
          <Button variant="destructive-ghost" className="ms-auto max-sm:px-2" aria-label="Delete" onClick={() => onDelete(task)}>
            <Trash2 aria-hidden="true" />
            <span className="max-sm:hidden">Delete</span>
          </Button>
        </div>
        {triggerReason && (
          <p id={`trigger-reason-${task.id}`} className="sr-only">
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
      </header>

      <Tabs value={tab} onValueChange={(value) => value && setTab(value as "runs" | "details")} className={cn("mt-3 flex flex-col", fill && "min-h-0 flex-1")}>
        <TabsList aria-label="Task sections" className="px-4 sm:px-6">
          <TabsTab value="runs" count={task.runCount}>
            Runs
          </TabsTab>
          <TabsTab value="details">Details</TabsTab>
        </TabsList>
        <TabsPanel value="runs" className={cn("px-4 py-4 sm:px-6", fill && "flex min-h-0 flex-1 flex-col not-data-selected:hidden")}>
          <RunsTab key={task.id} task={task} now={now} fill={fill} refreshKey={triggered} />
        </TabsPanel>
        <TabsPanel value="details" className={cn("px-4 py-4 sm:px-6", fill && "min-h-0 flex-1 overflow-y-auto")}>
          <DetailsTab task={task} />
        </TabsPanel>
      </Tabs>
    </article>
  )
}
