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
  return "running"
}

export function addCommand(): string {
  return 'tloop add --name "disk-check" --cmd "df -h" --interval 1h'
}
