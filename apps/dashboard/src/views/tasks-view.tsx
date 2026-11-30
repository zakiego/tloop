import { useEffect, useState } from "react"
import type { ApiError, Task } from "@/lib/api"
import type { RunsState } from "@/hooks/use-runs"
import { useMediaQuery } from "@/hooks/use-media-query"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { TaskDetail } from "@/views/task-detail"
import { TaskList } from "@/views/task-list"

export interface TasksViewProps {
  tasks: Task[] | null
  error: ApiError | null
  onRetry: () => void
  selectedId: string | null
  onSelect: (id: string | null) => void
  /** Runs of the selected task. */
  runs: RunsState
  onNew: () => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onStart: (id: string) => Promise<unknown>
  onStop: (id: string) => Promise<unknown>
  onTrigger: (id: string) => Promise<unknown>
}

// Relative times ("4 min ago") move on their own between refreshes.
function useNow(ms = 30_000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), ms)
    return () => clearInterval(timer)
  }, [ms])
  return now
}

// The main screen: the task list, and the open task beside it on wide screens
// or in a drawer under 768px. Everything it shows and does comes in as props.
export function TasksView(props: TasksViewProps) {
  const { tasks, error, onRetry, selectedId, onSelect, runs, onNew, ...actions } = props
  const wide = useMediaQuery("(min-width: 768px)")
  const now = useNow()
  const selected = tasks?.find((t) => t.id === selectedId) ?? null

  const detail = selected && (
    <TaskDetail task={selected} runs={runs} now={now} {...actions} onClose={wide ? () => onSelect(null) : undefined} />
  )

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className={selected && wide ? "grid grid-cols-[minmax(0,1fr)_minmax(0,24rem)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]" : ""}>
        <TaskList
          tasks={tasks}
          error={error}
          onRetry={onRetry}
          selectedId={selectedId}
          onSelect={(id) => onSelect(id === selectedId ? null : id)}
          onNew={onNew}
          now={now}
        />
        {selected && wide && (
          <aside
            aria-label={`Task ${selected.name}`}
            className="sticky top-20 max-h-[calc(100dvh-6rem)] self-start overflow-y-auto overscroll-contain rounded-xl border bg-panel p-5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-right-4 motion-safe:duration-200"
          >
            {detail}
          </aside>
        )}
      </div>

      {!wide && (
        <Drawer open={selected !== null} onOpenChange={(open) => !open && onSelect(null)} showSwipeHandle>
          <DrawerContent className="max-h-[calc(100dvh-3rem)]">
            {selected && (
              <div className="overflow-y-auto overscroll-contain p-4 pt-2">
                <TaskDetail
                  task={selected}
                  runs={runs}
                  now={now}
                  {...actions}
                  title={<DrawerTitle className="text-title [overflow-wrap:anywhere]">{selected.name}</DrawerTitle>}
                />
              </div>
            )}
          </DrawerContent>
        </Drawer>
      )}
    </main>
  )
}
