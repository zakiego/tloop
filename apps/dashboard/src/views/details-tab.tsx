import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import type { Task } from "@/lib/api"
import { hoursLabel, middleTruncate, shortDate } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function DetailsTab({ task }: { task: Task }) {
  return (
    <dl className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 text-sm">
      <dt className="text-caption text-muted-foreground">Command</dt>
      <dd className="min-w-0">
        <Command key={task.id} cmd={task.cmd} />
      </dd>
      <Row label="Every" mono>
        {task.interval}
      </Row>
      <Row label="Hours" mono>
        {hoursLabel(task.hours)}
      </Row>
      <Row label="Folder" mono={Boolean(task.cwd)}>
        {task.cwd ? <span title={task.cwd}>{middleTruncate(task.cwd, 56)}</span> : <span className="text-muted-foreground">launchd's default, /</span>}
      </Row>
      <Row label="Created">{shortDate(new Date(task.createdAt))}</Row>
      <Row label="ID" mono>
        {task.id}
      </Row>
      <Row label="Logs" mono>
        ~/.tloop/logs/{task.id}/
      </Row>
      <Row label="Plist" mono>
        ~/Library/LaunchAgents/com.tloop.task.{task.id}.plist
      </Row>
    </dl>
  )
}

// Long commands are clamped to 8 lines until asked, so the rest of the page
// stays in view.
function Command({ cmd }: { cmd: string }) {
  const text = useRef<HTMLSpanElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [clamped, setClamped] = useState(false)

  useLayoutEffect(() => {
    const el = text.current
    if (el && !expanded) setClamped(el.scrollHeight > el.clientHeight + 1)
  }, [cmd, expanded])

  return (
    <div className="flex flex-col items-start gap-1.5">
      <pre className="w-full rounded-lg border bg-code px-3 py-2 font-mono text-caption whitespace-pre-wrap text-foreground [overflow-wrap:anywhere]">
        <span ref={text} className={cn("block", !expanded && "line-clamp-8")}>
          {cmd}
        </span>
      </pre>
      {(clamped || expanded) && (
        <Button size="xs" variant="ghost" onClick={() => setExpanded(!expanded)}>
          {expanded ? "Show less" : "Show all"}
        </Button>
      )}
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
