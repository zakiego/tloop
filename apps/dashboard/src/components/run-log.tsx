import { useEffect, useState } from "react"
import { Check, Copy, RotateCw, X } from "lucide-react"
import type { ApiError, RunLog, RunSummary } from "@/lib/api"
import { useRunLog } from "@/hooks/use-runs"
import { clockTime, formatBytes, runDate, runOutcome } from "@/lib/format"
import { RunStatusLabel } from "@/components/status"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

// The server sends at most this much of one log (MAX_LOG_BYTES in src/tasks.ts).
const MAX_LOG_BYTES = 256 * 1024

export interface RunLogViewProps {
  taskId: string
  log: RunLog | null
  error: ApiError | null
  onRetry: () => void
  className?: string
}

export function RunLogView({ taskId, log, error, onRetry, className }: RunLogViewProps) {
  if (error) {
    return (
      <div role="alert" className={cn("flex items-center gap-3 rounded-lg border border-destructive-border bg-destructive-bg px-3 py-2.5 text-caption text-destructive-fg", className)}>
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{error.message}</span>
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RotateCw aria-hidden="true" />
          Retry
        </Button>
      </div>
    )
  }
  if (log === null) {
    return (
      <div className={cn("flex flex-col gap-2 rounded-lg border bg-code p-3", className)} aria-busy="true" aria-label="Loading the log">
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    )
  }
  return (
    <div className={cn("flex min-h-0 flex-col gap-1.5", className)}>
      {log.truncated && (
        <p className="shrink-0 text-caption text-muted-foreground">
          Showing the last {formatBytes(MAX_LOG_BYTES)} of {formatBytes(log.size)}. Full log:{" "}
          <code className="font-mono text-foreground-secondary [overflow-wrap:anywhere]">
            ~/.tloop/logs/{taskId}/{log.file}
          </code>
        </p>
      )}
      <pre
        tabIndex={0}
        aria-label="Run log"
        className="min-h-0 flex-1 overflow-auto rounded-lg border bg-code p-3 font-mono text-xs/relaxed whitespace-pre-wrap text-foreground-secondary [overflow-wrap:anywhere]"
      >
        {log.content.trimEnd() || "(empty log)"}
      </pre>
    </div>
  )
}

function CopyButton({ text }: { text: string | null }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={copied ? "Copied" : "Copy log"}
      disabled={text === null}
      onClick={() => text !== null && navigator.clipboard.writeText(text).then(() => setCopied(true))}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
    </Button>
  )
}

// One run's log, opened from the runs table or the strip. Escape closes it.
export function RunLogPanel({ taskId, run, now, onClose, fill }: { taskId: string; run: RunSummary; now: Date; onClose: () => void; fill: boolean }) {
  const { log, error, retry } = useRunLog(taskId, run)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape" || e.defaultPrevented) return
      if ((e.target as HTMLElement).closest("[role=dialog],[role=alertdialog],input,textarea")) return
      onClose()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <section aria-label={`Log of the run at ${run.startedAt.replace("T", " ")}`} className={cn("flex flex-col gap-2", fill ? "min-h-0 flex-1" : "")}>
      <div className="flex shrink-0 items-center gap-3">
        <RunStatusLabel status={run.status} />
        <span className="text-caption text-foreground-secondary">{clockTime(runDate(run.startedAt), now)}</span>
        <span className={cn("font-mono text-caption", run.status === "failed" ? "text-destructive-fg" : "text-muted-foreground")}>{runOutcome(run)}</span>
        <code className="hidden min-w-0 truncate font-mono text-overline text-faint sm:inline">{run.file}</code>
        <span className="ms-auto flex items-center gap-1">
          <CopyButton text={log?.content ?? null} />
          <Button variant="ghost" size="icon-sm" aria-label="Close log" onClick={onClose}>
            <X aria-hidden="true" />
          </Button>
        </span>
      </div>
      <RunLogView taskId={taskId} log={log} error={error} onRetry={retry} className={fill ? "min-h-0 flex-1" : "max-h-[60vh]"} />
    </section>
  )
}
