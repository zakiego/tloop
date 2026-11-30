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
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTab } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { fadeMask, useScrollEdges } from "@/hooks/use-scroll-edges"

type RunFilter = "all" | "failed" | "skipped"

export function RunsTab({ task, now, fill, refreshKey }: { task: Task; now: Date; fill: boolean; refreshKey: number }) {
  const [filter, setFilter] = useState<RunFilter>("all")
  const [open, setOpen] = useState<RunSummary | null>(null)
  const tableScroller = useRef<HTMLDivElement>(null)
  const tableMask = fadeMask(useScrollEdges(tableScroller, "y"), "y")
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
    <div className={cn("flex flex-col gap-3", fill && "min-h-0 flex-1")}>
      <div className="flex shrink-0 flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3 text-caption text-muted-foreground">
          <span>
            Last {formatCount(Math.min(STRIP_SIZE, task.runCount))} of {countOf(task.runCount, "run")}
          </span>
          <span className="flex items-center gap-3">
            <Legend tone="bg-success" label="ok" />
            <Legend tone="bg-destructive" label="failed" />
            <Legend tone="bg-warning/70" label="skipped" />
          </span>
        </div>
        <RunStrip runs={strip} slots={STRIP_SIZE} openFile={open?.file ?? null} onOpen={setOpen} />
      </div>

      <Tabs value={filter} onValueChange={(value) => value && setFilter(value as RunFilter)} className="shrink-0">
        <TabsList aria-label="Filter runs">
          <TabsTab value="all" count={runs.counts?.all}>
            All
          </TabsTab>
          <TabsTab value="failed" count={runs.counts?.failed}>
            Failed
          </TabsTab>
          <TabsTab value="skipped" count={runs.counts?.skipped}>
            Skipped
          </TabsTab>
        </TabsList>
      </Tabs>

      <div
        ref={tableScroller}
        style={tableMask ? { maskImage: tableMask, WebkitMaskImage: tableMask } : undefined}
        className={cn(fill && (open ? "max-h-[38%] shrink-0 overflow-y-auto overscroll-contain" : "min-h-0 flex-1 overflow-y-auto overscroll-contain"))}
      >
        <RunTable runs={runs} filter={filter} now={now} openFile={open?.file ?? null} onOpen={(run) => setOpen(open?.file === run.file ? null : run)} />
      </div>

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
    )
  }
  if (runs.runs === null) {
    return (
      <div className="flex flex-col gap-1.5" aria-busy="true" aria-label="Loading runs">
        <Skeleton className="h-8" />
        <Skeleton className="h-8" />
        <Skeleton className="h-8" />
      </div>
    )
  }
  if (runs.runs.length === 0) {
    return (
      <p className="rounded-lg border border-dashed px-3 py-4 text-center text-caption text-muted-foreground">
        {filter === "all" ? "No runs yet" : `No ${filter} runs`}
      </p>
    )
  }
  const total = runs.counts ? (filter === "all" ? runs.counts.all : runs.counts[filter]) : runs.runs.length
  return (
    <div className="flex flex-col gap-2">
      <ul aria-label="Runs" className="flex flex-col overflow-hidden rounded-lg border">
        {runs.runs.map((run) => {
          const started = runDate(run.startedAt)
          const isOpen = run.file === openFile
          return (
            <li key={run.file} className="border-b border-white/[0.05] last:border-b-0">
              <button
                type="button"
                aria-pressed={isOpen}
                onClick={() => onOpen(run)}
                className="grid h-8 w-full cursor-pointer grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3 px-3 text-start outline-none hover:bg-white/[0.03] focus-visible:inset-ring focus-visible:inset-ring-brand/60 aria-pressed:bg-accent"
              >
                <RunStatusLabel status={run.status} />
                <span className="truncate text-caption text-foreground-secondary" title={dateTime(started)}>
                  {clockTime(started, now)}
                  <span className="text-muted-foreground"> · {relativeTime(started, now)}</span>
                </span>
                <span className={cn("font-mono text-caption", run.status === "failed" ? "text-destructive-fg" : "text-muted-foreground")}>{runOutcome(run)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="flex items-center justify-between gap-3 text-caption text-muted-foreground">
        <span className="tabular-nums">
          {formatCount(runs.runs.length)} of {countOf(total, "run")}
        </span>
        {runs.next && (
          <Button size="sm" variant="outline" disabled={runs.loadingOlder} onClick={() => void runs.loadOlder()}>
            {runs.loadingOlder ? "Loading…" : `Load ${Math.min(PAGE_SIZE, total - runs.runs.length)} older`}
          </Button>
        )}
      </div>
    </div>
  )
}
