import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, type KeyboardEvent } from "react"
import { useVirtualizer } from "@tanstack/react-virtual"
import { CircleAlert, Plus, RotateCw, Search, Terminal, X } from "lucide-react"
import type { ApiError, Task } from "@/lib/api"
import type { Filter, Sort } from "@/hooks/use-view-state"
import { filterCounts, visibleTasks } from "@/lib/filter"
import { addCommand, countOf, formatCount, relativeTime, runDate, runOutcome } from "@/lib/format"
import { CopyButton } from "@/components/copy-button"
import { HistoryStrip } from "@/components/history-strip"
import { RunStatusLabel, TaskStatusIcon } from "@/components/status"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTab } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

export const ROW_HEIGHT = 64

const FILTER_TABS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "failing", label: "Failing" },
  { value: "running", label: "Running" },
  { value: "stopped", label: "Stopped" },
  { value: "disabled", label: "Disabled" },
]

const SORTS: { value: Sort; label: string }[] = [
  { value: "last", label: "Last run" },
  { value: "failing", label: "Failing first" },
  { value: "name", label: "Name" },
  { value: "runs", label: "Most runs" },
]

export interface TaskListPaneProps {
  tasks: Task[] | null
  error: ApiError | null
  onRetry: () => void
  q: string
  filter: Filter
  sort: Sort
  onView: (patch: { q?: string; filter?: Filter; sort?: Sort }) => void
  selectedId: string | null
  onOpen: (id: string) => void
  onNew: () => void
  /** On wide screens the arrow keys open the next task; on a phone they only move focus. */
  selectOnArrow: boolean
  now: Date
}

export function TaskListPane(props: TaskListPaneProps) {
  const { tasks, error, onRetry, q, filter, sort, onView, selectedId, onOpen, onNew, selectOnArrow, now } = props
  const search = useRef<HTMLInputElement>(null)
  const deferredQ = useDeferredValue(q)
  const counts = useMemo(() => filterCounts(tasks ?? [], deferredQ), [tasks, deferredQ])
  const shown = useMemo(() => visibleTasks(tasks ?? [], deferredQ, filter, sort), [tasks, deferredQ, filter, sort])

  useEffect(() => {
    function onKey(e: globalThis.KeyboardEvent) {
      const target = e.target as HTMLElement
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable || target.closest("[role=dialog]")) return
      e.preventDefault()
      search.current?.focus()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  return (
    <section aria-label="Tasks" className="flex min-h-0 flex-col">
      {/* No tasks: nothing to search, filter or sort, and the empty state has New task. */}
      <div className={cn("flex shrink-0 flex-col gap-2 border-b px-3 pt-3", tasks?.length === 0 && "hidden")}>
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint" />
            <Input
              ref={search}
              type="search"
              aria-label="Search tasks"
              placeholder="Search name, command or ID…"
              value={q}
              onChange={(e) => onView({ q: e.currentTarget.value })}
              onKeyDown={(e) => e.key === "Escape" && q && onView({ q: "" })}
              className="ps-8 pe-8 [&::-webkit-search-cancel-button]:hidden"
            />
            {q ? (
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label="Clear search"
                onClick={() => onView({ q: "" })}
                className="absolute top-1/2 right-1 -translate-y-1/2"
              >
                <X aria-hidden="true" />
              </Button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border px-1 font-mono text-[11px] text-faint">/</kbd>
            )}
          </div>
          <Button size="icon" aria-label="New task" onClick={onNew}>
            <Plus aria-hidden="true" />
          </Button>
        </div>
        <div className="flex items-end gap-2">
          <Tabs value={filter} onValueChange={(value) => value && onView({ filter: value as Filter })} className="min-w-0 flex-1">
            <TabsList aria-label="Filter tasks" className="border-b-0 max-sm:pe-6 max-sm:[mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)]">
              {FILTER_TABS.map((tab) => (
                <TabsTab key={tab.value} value={tab.value} count={tasks ? counts[tab.value] : undefined}>
                  {tab.label}
                </TabsTab>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </div>
      <div className={cn("flex shrink-0 items-center justify-between gap-2 px-3 py-1.5 text-caption text-muted-foreground", tasks?.length === 0 && "hidden")}>
        <span className="tabular-nums">{tasks && (shown.length === tasks.length ? countOf(tasks.length, "task") : `${formatCount(shown.length)} of ${countOf(tasks.length, "task")}`)}</span>
        <Select value={sort} onValueChange={(value) => value && onView({ sort: value as Sort })} items={SORTS}>
          <SelectTrigger size="sm" aria-label="Sort tasks" className="border-transparent bg-transparent text-caption text-muted-foreground hover:border-border">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {SORTS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error && tasks !== null && (
        <Alert variant="warning" className="mx-3 mb-2 w-auto">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>Couldn't refresh</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
          <AlertAction>
            <Button size="sm" variant="outline" onClick={onRetry}>
              Retry
            </Button>
          </AlertAction>
        </Alert>
      )}

      {tasks === null && error ? (
        <div className="p-3">
          <Alert variant="destructive">
            <CircleAlert aria-hidden="true" />
            <AlertTitle>Couldn't load your tasks</AlertTitle>
            <AlertDescription>{error.message}</AlertDescription>
            <AlertAction>
              <Button size="sm" variant="outline" onClick={onRetry}>
                <RotateCw aria-hidden="true" />
                Retry
              </Button>
            </AlertAction>
          </Alert>
        </div>
      ) : tasks === null ? (
        <ListSkeleton />
      ) : tasks.length === 0 ? (
        <NoTasks onNew={onNew} />
      ) : shown.length === 0 ? (
        <NoMatches q={deferredQ} filter={filter} onClear={() => onView({ q: "", filter: "all" })} />
      ) : (
        <VirtualRows tasks={shown} selectedId={selectedId} onOpen={onOpen} selectOnArrow={selectOnArrow} now={now} />
      )}
    </section>
  )
}

function VirtualRows({
  tasks,
  selectedId,
  onOpen,
  selectOnArrow,
  now,
}: {
  tasks: Task[]
  selectedId: string | null
  onOpen: (id: string) => void
  selectOnArrow: boolean
  now: Date
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const virtualizer = useVirtualizer({
    count: tasks.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
    getItemKey: (index) => tasks[index]!.id,
    initialRect: { width: 400, height: 800 },
  })

  const focusRow = useCallback(
    (index: number) => {
      virtualizer.scrollToIndex(index, { align: "auto" })
      requestAnimationFrame(() => scroller.current?.querySelector<HTMLElement>(`[data-index="${index}"] button`)?.focus())
    },
    [virtualizer],
  )

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return
    const focused = (e.target as HTMLElement).closest<HTMLElement>("[data-index]")
    const from = focused ? Number(focused.dataset.index) : tasks.findIndex((t) => t.id === selectedId)
    const to =
      e.key === "Home" ? 0 : e.key === "End" ? tasks.length - 1 : Math.min(Math.max(from + (e.key === "ArrowDown" ? 1 : -1), 0), tasks.length - 1)
    e.preventDefault()
    focusRow(to)
    if (selectOnArrow) onOpen(tasks[to]!.id)
  }

  return (
    <div ref={scroller} onKeyDown={onKeyDown} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <ul aria-label="Task list" className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((item) => {
          const task = tasks[item.index]!
          return (
            <li
              key={item.key}
              data-index={item.index}
              className="absolute inset-x-0 top-0"
              style={{ height: item.size, transform: `translateY(${item.start}px)` }}
            >
              <TaskRow task={task} selected={task.id === selectedId} onOpen={onOpen} now={now} />
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const TaskRow = memo(function TaskRow({ task, selected, onOpen, now }: { task: Task; selected: boolean; onOpen: (id: string) => void; now: Date }) {
  const last = task.lastRun
  return (
    <button
      type="button"
      onClick={() => onOpen(task.id)}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "flex h-full w-full cursor-pointer flex-col justify-center gap-1.5 border-b border-white/[0.04] px-3 text-start outline-none hover:bg-white/[0.025] focus-visible:bg-white/[0.04] focus-visible:inset-ring focus-visible:inset-ring-brand/60 aria-[current=true]:bg-accent",
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <TaskStatusIcon status={task.status} />
        <span title={task.name} className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
          {task.name}
        </span>
        <span className="shrink-0 font-mono text-overline text-muted-foreground">{task.interval}</span>
      </span>
      <span className="flex min-w-0 items-center gap-2 ps-5.5">
        <HistoryStrip statuses={task.recent} slots={20} className="shrink-0" />
        <span className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-caption">
          {last ? (
            <>
              <RunStatusLabel status={last.status} hideWord />
              <span className="truncate text-foreground-secondary">{relativeTime(runDate(last.startedAt), now)}</span>
              <span className={cn("shrink-0 font-mono", last.status === "failed" ? "text-destructive-fg" : "text-muted-foreground")}>{runOutcome(last)}</span>
            </>
          ) : (
            <span className="text-muted-foreground">No runs yet</span>
          )}
        </span>
      </span>
    </button>
  )
})

function ListSkeleton() {
  return (
    <div className="flex flex-col" aria-busy="true" aria-label="Loading tasks">
      {["a", "b", "c", "d", "e", "f"].map((key) => (
        <div key={key} className="flex h-16 flex-col justify-center gap-2 border-b border-white/[0.04] px-3">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-3 w-56 max-w-full" />
        </div>
      ))}
    </div>
  )
}

export function NoTasks({ onNew, className }: { onNew: () => void; className?: string }) {
  const command = addCommand()
  return (
    <Empty className={cn("m-3 w-auto border bg-panel", className)}>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Terminal aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>No tasks yet</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={onNew}>
          <Plus aria-hidden="true" />
          New task
        </Button>
        <p className="text-caption text-muted-foreground">Or from your terminal:</p>
        {/* Each flag stays whole on a phone, and copying keeps the real spaces. */}
        <div className="flex w-full items-start gap-1 rounded-lg border bg-code py-1 ps-3 pe-1">
          <code className="min-w-0 flex-1 py-1 text-start font-mono text-caption text-foreground-secondary">
            {command.split(/ (?=--)/).map((part, i) => (
              <span key={part}>
                {i > 0 && " "}
                <span className="whitespace-nowrap">{part}</span>
              </span>
            ))}
          </code>
          <CopyButton text={command} label="Copy command" />
        </div>
      </EmptyContent>
    </Empty>
  )
}

function NoMatches({ q, filter, onClear }: { q: string; filter: Filter; onClear: () => void }) {
  const label = FILTER_TABS.find((t) => t.value === filter)!.label.toLowerCase()
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <p className="text-sm text-foreground-secondary [overflow-wrap:anywhere]">
        {q.trim() ? <>No tasks match “{q.trim()}”</> : <>No {label} tasks</>}
      </p>
      <Button size="sm" variant="outline" onClick={onClear}>
        <X aria-hidden="true" />
        {q.trim() ? "Clear search" : "Show all"}
      </Button>
    </div>
  )
}
