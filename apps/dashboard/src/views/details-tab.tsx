import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import type { Task } from "@/lib/api"
import { hoursLabel, middleTruncate, shortDate } from "@/lib/format"
import { CopyButton } from "@/components/copy-button"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export function DetailsTab({ task }: { task: Task }) {
  return (
    // A settings-style card: one row per value, split by hairlines.
    <Card>
      <dl className="flex flex-col divide-y divide-hairline text-sm">
        <Row label="Command">
          <Command key={task.id} cmd={task.cmd} />
        </Row>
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
        <Row label="ID" mono copy={task.id}>
          {task.id}
        </Row>
        <Row label="Logs" mono copy={`~/.tloop/logs/${task.id}/`}>
          ~/.tloop/logs/{task.id}/
        </Row>
        <Row label="Plist" mono copy={`~/Library/LaunchAgents/com.tloop.task.${task.id}.plist`}>
          ~/Library/LaunchAgents/com.tloop.task.{task.id}.plist
        </Row>
      </dl>
    </Card>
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
    <div className="flex w-full min-w-0 flex-col items-start gap-1.5">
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

// Label beside the value from sm up, above it on a phone so a long value gets the full width.
function Row({ label, mono = false, copy, children }: { label: string; mono?: boolean; copy?: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1 px-4 py-3 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-caption text-muted-foreground sm:leading-6">{label}</dt>
      <dd className={cn("flex min-w-0 items-start gap-1 text-foreground-secondary sm:leading-6", mono && "font-mono text-caption")}>
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{children}</span>
        {copy && <CopyButton text={copy} label={`Copy ${label === "ID" ? "ID" : `${label.toLowerCase()} path`}`} size="icon-xs" />}
      </dd>
    </div>
  )
}
