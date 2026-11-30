import { lazy, Suspense, useEffect, useState } from "react"
import type { Task } from "@/lib/api"
import { api } from "@/lib/api"
import { useTasks } from "@/hooks/use-tasks"
import { useViewState } from "@/hooks/use-view-state"
import { AppHeader } from "@/components/app-header"
import { DeleteTaskDialog } from "@/components/delete-task-dialog"
import { SignIn } from "@/components/sign-in"
import { TaskFormDialog, type TaskFormValues } from "@/components/task-form-dialog"
import { DashboardView } from "@/views/dashboard-view"

// Dev only, and dead code in a production build.
const DataToggle = import.meta.env.DEV ? lazy(() => import("@/dev/data-toggle")) : null

export function App() {
  const { tasks, error, refresh, actions } = useTasks()
  const [view, setView] = useViewState()
  const [version, setVersion] = useState<string | null>(null)
  const [form, setForm] = useState<{ open: boolean; task: Task | null }>({ open: false, task: null })
  const [deleting, setDeleting] = useState<Task | null>(null)

  useEffect(() => {
    api.meta().then(
      (meta) => setVersion(meta.version),
      () => undefined,
    )
  }, [])

  const toggle = DataToggle && (
    <Suspense fallback={null}>
      <DataToggle />
    </Suspense>
  )

  if (error?.status === 401) {
    return (
      <>
        <SignIn />
        {toggle}
      </>
    )
  }

  async function save(values: TaskFormValues) {
    if (form.task) {
      await actions.update(form.task.id, values)
      return
    }
    const task = await actions.create({
      name: values.name,
      cmd: values.cmd,
      interval: values.interval,
      cwd: values.cwd ?? undefined,
      hours: values.hours ?? undefined,
    })
    setView({ task: task.id, q: "", filter: "all" })
  }

  return (
    <div className="flex h-dvh flex-col">
      <AppHeader version={version} tasks={tasks} />
      <DashboardView
        tasks={tasks}
        error={error}
        onRetry={() => void refresh()}
        view={view}
        onView={setView}
        onNew={() => setForm({ open: true, task: null })}
        onEdit={(task) => setForm({ open: true, task })}
        onDelete={setDeleting}
        onStart={actions.start}
        onStop={actions.stop}
        onTrigger={actions.trigger}
      />
      <TaskFormDialog open={form.open} task={form.task} onOpenChange={(open) => setForm((f) => ({ ...f, open }))} onSave={save} />
      <DeleteTaskDialog
        task={deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={async (task) => {
          await actions.remove(task.id)
          if (view.task === task.id) setView({ task: null })
        }}
      />
      {toggle}
    </div>
  )
}
