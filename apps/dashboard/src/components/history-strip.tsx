import { memo } from "react"
import type { RunStatus, RunSummary } from "@/lib/api"
import { cn } from "@/lib/utils"

const TONE: Record<RunStatus, string> = {
  ok: "bg-success",
  failed: "bg-destructive",
  skipped: "bg-warning/70",
  running: "bg-brand",
}

function summary(statuses: RunStatus[]): string {
  const failed = statuses.filter((s) => s === "failed").length
  const skipped = statuses.filter((s) => s === "skipped").length
  if (statuses.length === 0) return "No runs yet"
  return `Last ${statuses.length} runs: ${statuses.length - failed - skipped} ok, ${failed} failed, ${skipped} skipped`
}

// A row of ticks, oldest on the left, padded with empty slots so every strip
// in a list lines up. Skipped runs are half height: nothing ran.
export const HistoryStrip = memo(function HistoryStrip({
  statuses,
  slots,
  className,
}: {
  statuses: RunStatus[]
  slots: number
  className?: string
}) {
  const shown = statuses.slice(-slots)
  const empty = slots - shown.length
  return (
    <span role="img" aria-label={summary(shown)} className={cn("flex h-4 items-end gap-px", className)}>
      {Array.from({ length: empty }, (_, i) => (
        <span key={`e${i}`} className="h-1 w-[3px] shrink-0 rounded-[1px] bg-white/[0.07]" />
      ))}
      {shown.map((status, i) => (
        <span key={i} className={cn("w-[3px] shrink-0 rounded-[1px]", TONE[status], status === "skipped" ? "h-1/2" : "h-full")} />
      ))}
    </span>
  )
})

// The wide strip in a task's Runs tab. Each tick opens that run's log, and
// the runs table below is the keyboard way to do the same.
export function RunStrip({
  runs,
  slots,
  openFile,
  onOpen,
}: {
  runs: RunSummary[] | null
  slots: number
  openFile: string | null
  onOpen: (run: RunSummary) => void
}) {
  const oldestFirst = (runs ?? []).slice(0, slots).reverse()
  const empty = slots - oldestFirst.length
  return (
    <div aria-hidden="true" className="flex h-8 items-end gap-[2px]">
      {Array.from({ length: empty }, (_, i) => (
        <span key={`e${i}`} className="h-1.5 min-w-0 flex-1 rounded-[2px] bg-white/[0.06]" />
      ))}
      {oldestFirst.map((run) => (
        <button
          key={run.file}
          type="button"
          tabIndex={-1}
          title={`${run.startedAt.replace("T", " ")} · ${run.status === "failed" ? `exit ${run.exitCode}` : run.status === "running" ? "in progress" : run.status}`}
          onClick={() => onOpen(run)}
          className={cn(
            "min-w-0 flex-1 cursor-pointer rounded-[2px] transition-opacity duration-150 hover:opacity-70",
            TONE[run.status],
            run.status === "skipped" ? "h-1/2" : "h-full",
            openFile === run.file && "outline-2 outline-offset-1 outline-foreground",
          )}
        />
      ))}
    </div>
  )
}
