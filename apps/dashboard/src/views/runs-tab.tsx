import { useCallback, useEffect, useRef, useState } from "react"
import { CircleAlert, RotateCw } from "lucide-react"
import type { RunStatus, RunSummary, Task } from "@/lib/api"
import { PAGE_SIZE, STRIP_SIZE, useRunStrip, useRuns } from "@/hooks/use-runs"
import { clockTime, countOf, dateTime, formatCount, relativeTime, runDate, runOutcome } from "@/lib/format"
import { RunStrip } from "@/components/history-strip"
import { RunLogPanel } from "@/components/run-log"
import { RunStatusLabel } from "@/components/status"
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTab } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

type RunFilter = "all" | "failed" | "skipped"

export function RunsTab({ task, now, fill, refreshKey }: { task: Task; now: Date; fill: boolean; refreshKey: number }) {
  const [filter, setFilter] = useState<RunFilter>("all")
  const [open, setOpen] = useState<RunSummary | null>(null)
  const status: RunStatus | undefined = filter === "all" ? undefined : filter
  const runs = useRuns(task.id, status)
  const strip = useRunStrip(task.id)
  const close = useCallback(() => setOpen(null), [])

  // A run started with "Run now" writes its log a moment later.
  const refreshRuns = useRef(runs.refresh)
  refreshRuns.current = runs.refresh
  const firstKey = useRef(refreshKey)
  useEffect(() => {
    if (refreshKey === firstKey.current) return
    const timer = setTimeout(() => void refreshRuns.current(), 1500)
    return () => clearTimeout(timer)
  }, [refreshKey])

  return (
    <div className={cn("flex flex-col gap-4", fill && "min-h-0 flex-1")}>
      <Card className="shrink-0">
        <CardHeader>
          <CardTitle>History</CardTitle>
          <span className="ms-auto flex items-center gap-3">
            <Legend tone="bg-success" label="ok" />
            <Legend tone="bg-destructive" label="failed" />
            <Legend tone="bg-warning/70" label="skipped" />
          </span>
        </CardHeader>
        <div className="px-4 py-3">
          <RunStrip runs={strip} slots={STRIP_SIZE} openFile={open?.file ?? null} onOpen={setOpen} />
        </div>
      </Card>

      {/* With a log open, the runs shrink to about 40% so the log gets the room. */}
      <Card className={cn(fill && (open ? "max-h-[40%] shrink-0" : "min-h-0 flex-1"))}>
        <Tabs value={filter} onValueChange={(value) => value && setFilter(value as RunFilter)} className="shrink-0 border-b border-hairline bg-strip px-4 pt-px">
          <TabsList aria-label="Filter runs" className="border-b-0">
            <TabsTab value="all" count={runs.counts?.all} className="h-10">
              All
            </TabsTab>
            <TabsTab value="failed" count={runs.counts?.failed} className="h-10">
              Failed
            </TabsTab>
            <TabsTab value="skipped" count={runs.counts?.skipped} className="h-10">
              Skipped
            </TabsTab>
          </TabsList>
        </Tabs>
        <RunTable runs={runs} filter={filter} now={now} openFile={open?.file ?? null} onOpen={(run) => setOpen(open?.file === run.file ? null : run)} />
      </Card>

      {open && <RunLogPanel key={open.file} taskId={task.id} run={open} now={now} onClose={close} fill={fill} />}
    </div>
  )
}

function Legend({ tone, label }: { tone: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className={cn("size-2 rounded-[2px]", tone)} />
      {label}
    </span>
  )
}

// Status, started and result line up in three columns under a sticky header.
const COLUMNS = "grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4"

function RunTable({
  runs,
  filter,
  now,
  openFile,
  onOpen,
}: {
  runs: ReturnType<typeof useRuns>
  filter: RunFilter
  now: Date
  openFile: string | null
  onOpen: (run: RunSummary) => void
}) {
  if (runs.error && runs.runs === null) {
    return (
      <div className="p-3">
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{runs.error.message}</AlertDescription>
          <AlertAction>
            <Button size="sm" variant="outline" onClick={() => void runs.refresh()}>
              <RotateCw aria-hidden="true" />
              Retry
            </Button>
          </AlertAction>
        </Alert>
      </div>
    )
  }
  if (runs.runs === null) {
    return (
      <div className="flex flex-col" aria-busy="true" aria-label="Loading runs">
        {["a", "b", "c"].map((key) => (
          <div key={key} className={cn(COLUMNS, "h-10 border-b border-hairline last:border-b-0")}>
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-3 w-10" />
          </div>
        ))}
      </div>
    )
  }
  if (runs.runs.length === 0) {
    return <p className="px-4 py-8 text-center text-caption text-muted-foreground">{filter === "all" ? "No runs yet" : `No ${filter} runs`}</p>
  }
  const total = runs.counts ? (filter === "all" ? runs.counts.all : runs.counts[filter]) : runs.runs.length
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div aria-hidden="true" className={cn(COLUMNS, "sticky top-0 z-10 h-9 border-b border-hairline bg-card text-caption font-medium text-muted-foreground")}>
          <span>Status</span>
          <span>Started</span>
          <span>Result</span>
        </div>
        <ul aria-label="Runs" className="flex flex-col">
          {runs.runs.map((run) => {
            const started = runDate(run.startedAt)
            const isOpen = run.file === openFile
            return (
              <li key={run.file} className="border-b border-hairline last:border-b-0">
                <button
                  type="button"
                  aria-pressed={isOpen}
                  onClick={() => onOpen(run)}
                  className={cn(COLUMNS, "h-10 w-full cursor-pointer text-start outline-none hover:bg-white/[0.025] focus-visible:inset-ring focus-visible:inset-ring-brand/60 aria-pressed:bg-accent")}
                >
                  <RunStatusLabel status={run.status} />
                  <span className="truncate text-caption text-foreground-secondary tabular-nums" title={dateTime(started)}>
                    {clockTime(started, now)}
                    <span className="text-muted-foreground"> · {relativeTime(started, now)}</span>
                  </span>
                  <span className={cn("font-mono text-caption", run.status === "failed" ? "text-destructive-fg" : "text-muted-foreground")}>{runOutcome(run)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      {/* Only while older runs exist: the tab already carries the total. */}
      {runs.next && (
        <CardFooter>
          <span className="tabular-nums">
            {formatCount(runs.runs.length)} of {countOf(total, "run")}
          </span>
          <Button size="sm" variant="outline" disabled={runs.loadingOlder} onClick={() => void runs.loadOlder()}>
            {runs.loadingOlder ? "Loading…" : `Load ${Math.min(PAGE_SIZE, total - runs.runs.length)} older`}
          </Button>
        </CardFooter>
      )}
    </>
  )
}
