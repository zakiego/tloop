import type { RunSummary } from "@/lib/api"

export type IntervalUnit = "s" | "m" | "h" | "d"

export function splitInterval(interval: string): { value: string; unit: IntervalUnit } {
  const m = /^(\d+)([smhd])$/.exec(interval)
  return m ? { value: m[1]!, unit: m[2] as IntervalUnit } : { value: "", unit: "m" }
}

export function hoursLabel(hours: string | undefined): string {
  return hours ?? "24/7"
}

// Run times come from the log file name, in the Mac's local time and with no zone.
export function runDate(startedAt: string): Date {
  return new Date(startedAt)
}

export function relativeTime(date: Date, now: Date = new Date()): string {
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000)
  if (seconds < 45) return "just now"
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return days === 1 ? "yesterday" : `${days} days ago`
  return shortDate(date)
}

export function shortDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

export function dateTime(date: Date): string {
  const time = date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
  return `${shortDate(date)}, ${time}`
}

// "13:14" today, "Nov 29, 13:14" on another day.
export function clockTime(date: Date, now: Date = new Date()): string {
  const time = date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })
  if (date.toDateString() === now.toDateString()) return time
  return `${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${time}`
}

export function runOutcome(run: RunSummary): string {
  if (run.status === "ok") return "exit 0"
  if (run.status === "failed") return `exit ${run.exitCode}`
  if (run.status === "skipped") return "skipped"
  return "in progress"
}

const numbers = new Intl.NumberFormat("en-US")
const plurals = new Intl.PluralRules("en-US")

export function formatCount(n: number): string {
  return numbers.format(n)
}

// "1 run", "8,640 runs". Every noun here takes a plain -s.
export function countOf(n: number, noun: string): string {
  return `${numbers.format(n)} ${plurals.select(n) === "one" ? noun : `${noun}s`}`
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

// Paths differ at the end, so keep both ends: "/Users/…/Work Notes 2026".
export function middleTruncate(text: string, max: number): string {
  if (text.length <= max) return text
  const keep = max - 1
  const head = Math.ceil(keep * 0.4)
  return `${text.slice(0, head)}…${text.slice(text.length - (keep - head))}`
}

export function lastRunTime(task: { lastRun: RunSummary | null }): number {
  return task.lastRun ? runDate(task.lastRun.startedAt).getTime() : Number.NEGATIVE_INFINITY
}

export function addCommand(): string {
  return 'tloop add --name "disk-check" --cmd "df -h" --interval 1h'
}
