import { FileCog, Laptop, type LucideIcon, RefreshCw, ScrollText, SquareTerminal, Terminal } from "lucide-react"
import type { ReactNode } from "react"

// The docs diagrams (docs/style/writing.md, Docs pages: a diagram is a drawn
// component with an icon on each box). Everything stacks in one column, so
// nothing scrolls sideways at 390px. The drawing is hidden from assistive
// tech, and the MDX children are its text description, read once and kept in
// the per-page Markdown export.

type IconType = LucideIcon | (({ className }: { className?: string }) => ReactNode)

function Diagram({ children, description }: { children: ReactNode; description: ReactNode }) {
  return (
    <figure className="not-prose my-6">
      <div className="rounded-xl border border-fd-border bg-fd-card p-4 sm:p-6">
        <div aria-hidden="true" className="mx-auto flex w-full max-w-md flex-col">
          {children}
        </div>
      </div>
      <figcaption className="sr-only">{description}</figcaption>
    </figure>
  )
}

function Node({ icon: Icon, title, detail, accent = false }: { icon: IconType; title: ReactNode; detail?: ReactNode; accent?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-lg border border-fd-border bg-fd-background px-3 py-2.5">
      <span
        className={`flex size-8 shrink-0 items-center justify-center rounded-md bg-fd-muted ${accent ? "text-[#5ccfe6]" : "text-fd-foreground"}`}
      >
        <Icon className="size-4" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-medium text-fd-foreground">{title}</span>
        {detail ? (
          <span translate="no" className="font-mono text-xs break-words text-fd-muted-foreground">
            {detail}
          </span>
        ) : null}
      </span>
    </div>
  )
}

function Arrow({ label }: { label?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-1 pl-[27px]">
      <span className="flex flex-col items-center">
        <span className="h-4 w-px bg-fd-muted-foreground" />
        <span className="size-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-fd-muted-foreground" />
      </span>
      {label ? <span className="text-xs text-fd-muted-foreground">{label}</span> : null}
    </div>
  )
}

function Group({ icon: Icon, label, children }: { icon: IconType; label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-dashed border-fd-muted-foreground/50 p-3">
      <div className="mb-3 flex items-center gap-1.5 text-xs font-medium text-fd-muted-foreground">
        <Icon className="size-3.5 shrink-0" />
        {label}
      </div>
      {children}
    </div>
  )
}

/** How it works: from `tloop add` to one log file per run. */
export function RunDiagram({ children }: { children: ReactNode }) {
  return (
    <Diagram description={children}>
      <Node icon={Terminal} title="tloop add" detail="saves the task in ~/.tloop/config.json" accent />
      <Arrow label="writes a plist and loads it" />
      <Group icon={Laptop} label="Your Mac">
        <Node icon={RefreshCw} title="launchd" detail="com.tloop.task.<id>, once at load, then every interval" />
        <Arrow />
        <Node icon={FileCog} title="runner.sh" detail="reads the task, skips when stopped or outside --hours, moves to --cwd" />
        <Arrow />
        <Node icon={SquareTerminal} title="Your shell" detail={'$SHELL -c "<cmd>"'} />
      </Group>
      <Arrow label="output and exit code" />
      <Node icon={ScrollText} title="One log per run" detail="~/.tloop/logs/<id>/<timestamp>.log" />
    </Diagram>
  )
}
