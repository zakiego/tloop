import { useMemo } from "react"
import { CircleAlert, ListChecks } from "lucide-react"
import type { Task } from "@/lib/api"
import { isFailing } from "@/lib/filter"
import { countOf, formatCount } from "@/lib/format"
import { TloopMark } from "@/components/tloop-mark"

export function AppHeader({ version, tasks }: { version: string | null; tasks: Task[] | null }) {
  const failing = useMemo(() => tasks?.filter(isFailing).length ?? 0, [tasks])
  return (
    <header className="z-30 flex h-14 shrink-0 items-center gap-2.5 border-b bg-background px-4">
      <TloopMark className="size-6" />
      <span className="text-heading">tloop</span>
      {version && <span className="font-mono text-overline text-faint">v{version}</span>}
      {tasks && tasks.length > 0 && (
        <span className="ms-auto flex items-center gap-3 text-caption tabular-nums">
          <span className="hidden items-center gap-1.5 text-muted-foreground sm:flex">
            <ListChecks aria-hidden="true" className="size-3.5" />
            {countOf(tasks.length, "task")}
          </span>
          {failing > 0 && (
            <span className="flex items-center gap-1.5 text-destructive-fg">
              <CircleAlert aria-hidden="true" className="size-3.5" />
              {formatCount(failing)} failing
            </span>
          )}
        </span>
      )}
    </header>
  )
}
