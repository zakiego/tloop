import { useEffect, useRef, useState, type FormEvent } from "react"
import { CircleAlert } from "lucide-react"
import type { Task } from "@/lib/api"
import { splitInterval, type IntervalUnit } from "@/lib/format"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NumberInput, NumberInputControl, NumberInputGroup } from "@/components/ui/number-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

export interface TaskFormValues {
  name: string
  cmd: string
  interval: string
  /** null clears it on edit and leaves it out on create. */
  cwd: string | null
  hours: string | null
}

export interface TaskFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The task to edit, or null to create one. */
  task: Task | null
  onSave: (values: TaskFormValues) => Promise<unknown>
}

type FieldName = "name" | "cmd" | "interval" | "cwd" | "hours"
type Errors = Partial<Record<FieldName | "form", string>>

const UNITS: { value: IntervalUnit; label: string }[] = [
  { value: "s", label: "seconds" },
  { value: "m", label: "minutes" },
  { value: "h", label: "hours" },
  { value: "d", label: "days" },
]

// The API answers with one message. Put it next to the field it's about.
function fieldOf(message: string): FieldName | "form" {
  if (/hours/i.test(message)) return "hours"
  if (/interval/i.test(message)) return "interval"
  if (/folder/i.test(message)) return "cwd"
  if (/command/i.test(message)) return "cmd"
  if (/name/i.test(message)) return "name"
  return "form"
}

function hourRange(hours: string | undefined): [number | null, number | null] {
  const m = hours ? /^(\d{1,2})-(\d{1,2})$/.exec(hours) : null
  return m ? [Number(m[1]), Number(m[2])] : [null, null]
}

export function TaskFormDialog({ open, onOpenChange, task, onSave }: TaskFormDialogProps) {
  const [name, setName] = useState("")
  const [cmd, setCmd] = useState("")
  const [every, setEvery] = useState<number | null>(15)
  const [unit, setUnit] = useState<IntervalUnit>("m")
  const [cwd, setCwd] = useState("")
  const [from, setFrom] = useState<number | null>(null)
  const [until, setUntil] = useState<number | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const initial = useRef("")
  const snapshot = JSON.stringify([name, cmd, every, unit, cwd, from, until])

  useEffect(() => {
    if (!open) return
    const interval = task ? splitInterval(task.interval) : { value: "15", unit: "m" as const }
    const [start, end] = hourRange(task?.hours)
    setName(task?.name ?? "")
    setCmd(task?.cmd ?? "")
    setEvery(interval.value ? Number(interval.value) : null)
    setUnit(interval.unit)
    setCwd(task?.cwd ?? "")
    setFrom(start)
    setUntil(end)
    setErrors({})
    setSaving(false)
    setConfirmDiscard(false)
    initial.current = JSON.stringify([task?.name ?? "", task?.cmd ?? "", interval.value ? Number(interval.value) : null, interval.unit, task?.cwd ?? "", start, end])
  }, [open, task])

  // Escape, the close button or a click outside shouldn't throw away edits
  // without asking. Cancel is a deliberate choice, so it closes straight away.
  function requestClose(next: boolean) {
    if (saving) return
    if (!next && snapshot !== initial.current) {
      setConfirmDiscard(true)
      return
    }
    onOpenChange(next)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: Errors = {}
    if (!name.trim()) found.name = "Give the task a name."
    if (!cmd.trim()) found.cmd = "Enter the command to run."
    if (every === null || every < 1) found.interval = "Run it at least every 1 second."
    if ((from === null) !== (until === null)) found.hours = "Set both hours, or leave both empty."
    else if (from !== null && until !== null && from >= until) found.hours = "The start hour has to be before the end hour."
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    try {
      await onSave({
        name: name.trim(),
        cmd,
        interval: `${every}${unit}`,
        cwd: cwd.trim() || null,
        hours: from !== null && until !== null ? `${from}-${until}` : null,
      })
      onOpenChange(false)
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e)
      setErrors({ [fieldOf(message)]: message })
    } finally {
      setSaving(false)
    }
  }

  const invalid = (field: FieldName) => (errors[field] ? true : undefined)

  return (
    <>
      <Dialog open={open} onOpenChange={requestClose}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{task ? "Edit task" : "New task"}</DialogTitle>
            <DialogDescription>
              {task
                ? "Saving reloads the task's launchd job with your current PATH."
                : "It starts right away, runs once when it loads, then every interval."}
            </DialogDescription>
          </DialogHeader>

          <form noValidate onSubmit={submit} className="flex min-w-0 flex-col gap-4">
            <Field invalid={invalid("name")}>
              <FieldLabel>Name</FieldLabel>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="disk-check" autoComplete="off" />
              {errors.name && <FieldError match>{errors.name}</FieldError>}
            </Field>

            <Field invalid={invalid("cmd")}>
              <FieldLabel>Command</FieldLabel>
              <Textarea
                value={cmd}
                onChange={(e) => setCmd(e.target.value)}
                placeholder="df -h"
                rows={3}
                spellCheck={false}
                autoCapitalize="off"
                className="font-mono"
              />
              <FieldDescription>Runs with your shell, so pipes and variables work.</FieldDescription>
              {errors.cmd && <FieldError match>{errors.cmd}</FieldError>}
            </Field>

            <Field invalid={invalid("interval")}>
              <FieldLabel>Every</FieldLabel>
              <div className="flex gap-2">
                <NumberInput value={every} onValueChange={setEvery} min={1} step={1} className="min-w-0 flex-1">
                  <NumberInputGroup>
                    <NumberInputControl placeholder="15" />
                  </NumberInputGroup>
                </NumberInput>
                <Select value={unit} onValueChange={(value) => value && setUnit(value as IntervalUnit)} items={UNITS}>
                  <SelectTrigger aria-label="Unit" className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UNITS.map((u) => (
                      <SelectItem key={u.value} value={u.value}>
                        {u.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {errors.interval && <FieldError match>{errors.interval}</FieldError>}
            </Field>

            <Field invalid={invalid("cwd")}>
              <FieldLabel>Folder (optional)</FieldLabel>
              <Input
                value={cwd}
                onChange={(e) => setCwd(e.target.value)}
                placeholder="~/notes"
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                className="font-mono"
              />
              <FieldDescription>Where the command runs. Leave it empty for launchd's default, /.</FieldDescription>
              {errors.cwd && <FieldError match>{errors.cwd}</FieldError>}
            </Field>

            <div className="flex flex-col gap-1.5">
              <div className="grid grid-cols-2 gap-2">
                <Field invalid={invalid("hours")}>
                  <FieldLabel>From hour (optional)</FieldLabel>
                  <NumberInput value={from} onValueChange={setFrom} min={0} max={23} step={1}>
                    <NumberInputGroup>
                      <NumberInputControl placeholder="9" />
                    </NumberInputGroup>
                  </NumberInput>
                </Field>
                <Field invalid={invalid("hours")}>
                  <FieldLabel>Until hour</FieldLabel>
                  <NumberInput value={until} onValueChange={setUntil} min={1} max={24} step={1}>
                    <NumberInputGroup>
                      <NumberInputControl placeholder="21" />
                    </NumberInputGroup>
                  </NumberInput>
                </Field>
              </div>
              {errors.hours ? (
                <p role="alert" className="text-caption text-destructive-fg">
                  {errors.hours}
                </p>
              ) : (
                <p className="text-caption text-muted-foreground">
                  Runs only from the start hour until just before the end hour. Empty means all day.
                </p>
              )}
            </div>

            {errors.form && (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" />
                <AlertDescription>{errors.form}</AlertDescription>
              </Alert>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving} aria-busy={saving || undefined}>
                {saving ? "Saving…" : task ? "Save changes" : "Create task"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction variant="danger" onClick={() => onOpenChange(false)}>
              Discard changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
