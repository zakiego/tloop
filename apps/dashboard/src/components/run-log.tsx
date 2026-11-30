import { RotateCw } from "lucide-react"
import type { ApiError, RunSummary } from "@/lib/api"
import { useRunLog } from "@/hooks/use-runs"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export interface RunLogViewProps {
  content: string | null
  error: ApiError | null
  onRetry: () => void
  className?: string
}

export function RunLogView({ content, error, onRetry, className }: RunLogViewProps) {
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
  if (content === null) {
    return (
      <div className={cn("flex flex-col gap-2 rounded-lg border bg-code p-3", className)} aria-busy="true" aria-label="Loading the log">
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    )
  }
  return (
    <pre
      tabIndex={0}
      aria-label="Run log"
      className={cn(
        "max-h-80 overflow-auto rounded-lg border bg-code p-3 font-mono text-xs/relaxed whitespace-pre-wrap text-foreground-secondary [overflow-wrap:anywhere]",
        className,
      )}
    >
      {content.trimEnd() || "(empty log)"}
    </pre>
  )
}

export function RunLog({ taskId, run, className }: { taskId: string; run: RunSummary; className?: string }) {
  const { content, error, retry } = useRunLog(taskId, run)
  return <RunLogView content={content} error={error} onRetry={retry} className={className} />
}
