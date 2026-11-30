import { AlertDialogClose } from "@ui-sdk/react/alert-dialog"
import type { Task } from "@/lib/api"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface DeleteTaskDialogProps {
  task: Task | null
  onOpenChange: (open: boolean) => void
  onConfirm: (task: Task) => Promise<unknown>
}

export function DeleteTaskDialog({ task, onOpenChange, onConfirm }: DeleteTaskDialogProps) {
  return (
    <AlertDialog open={task !== null} onOpenChange={onOpenChange} pendingAnnouncement="Deleting the task">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="[overflow-wrap:anywhere]">Delete “{task?.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes the task and its launchd job, so it stops running. Its logs stay in{" "}
            <code className="font-mono text-foreground-secondary">~/.tloop/logs/{task?.id}</code>.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogClose
          value="confirm"
          action={() => (task ? onConfirm(task) : undefined)}
          render={(props, state) => (
            <div className="flex flex-col gap-3">
              {state.error instanceof Error && (
                <p role="alert" className="text-caption text-destructive-fg [overflow-wrap:anywhere]">
                  {state.error.message}
                </p>
              )}
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <button {...props} className={cn(buttonVariants({ variant: "danger" }), "active:not-disabled:scale-[0.97]")}>
                  {state.pending ? "Deleting…" : state.error ? "Try again" : "Delete task"}
                </button>
              </AlertDialogFooter>
            </div>
          )}
        />
      </AlertDialogContent>
    </AlertDialog>
  )
}
