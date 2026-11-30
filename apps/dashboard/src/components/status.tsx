import { CircleCheck, CircleDashed, CircleMinus, CirclePause, CircleX, LoaderCircle, Square } from "lucide-react"
import type { RunStatus, TaskStatus } from "@/lib/api"
import { cn } from "@/lib/utils"

// A status is always an icon and a word. The color lives in the icon and the
// word stays neutral. Only a failed (red) or skipped (amber) run gets a hue;
// ok and a task's own state stay gray, with near white for running.
const TASK: Record<TaskStatus, { icon: typeof Square; className: string }> = {
  running: { icon: CircleDashed, className: "text-brand" },
  stopped: { icon: Square, className: "text-muted-foreground" },
  disabled: { icon: CirclePause, className: "text-muted-foreground" },
}

const RUN: Record<RunStatus, { icon: typeof Square; className: string; label: string }> = {
  ok: { icon: CircleCheck, className: "text-success-fg", label: "ok" },
  failed: { icon: CircleX, className: "text-destructive-fg", label: "failed" },
  skipped: { icon: CircleMinus, className: "text-warning-fg", label: "skipped" },
  // "in progress", so it never reads like a task's own "running" (loaded in launchd).
  running: { icon: LoaderCircle, className: "text-brand", label: "in progress" },
}

export function TaskStatusLabel({ status, className }: { status: TaskStatus; className?: string }) {
  const { icon: Icon, className: tone } = TASK[status]
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-caption", className)}>
      <Icon aria-hidden="true" className={cn("size-3.5 shrink-0", tone)} />
      <span className="text-foreground-secondary">{status}</span>
    </span>
  )
}

export function TaskStatusIcon({ status, className }: { status: TaskStatus; className?: string }) {
  const { icon: Icon, className: tone } = TASK[status]
  return <Icon role="img" aria-label={status} className={cn("size-3.5 shrink-0", tone, className)} />
}

export function RunStatusLabel({ status, className, hideWord = false }: { status: RunStatus; className?: string; hideWord?: boolean }) {
  const { icon: Icon, className: tone, label } = RUN[status]
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-caption", className)}>
      <Icon aria-hidden="true" className={cn("size-3.5 shrink-0", tone, status === "running" && "motion-safe:animate-spin")} />
      <span className={cn("text-foreground-secondary", hideWord && "sr-only")}>{label}</span>
    </span>
  )
}
