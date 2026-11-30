// Dev-only fixtures for the break-ui toggle (?data=worst and friends). They
// answer at the src/lib/api.ts boundary in the same shapes as the server, so
// the components under test can't tell them apart from `tloop dashboard`.
// Kept as a regression aid: flip to "Worst case" after touching the layout.
import { ApiError, type ApiRequest, type RunLog, type RunStatus, type RunSummary, type Task, type TaskStatus } from "@/lib/api"

export const MODES = ["demo", "worst", "empty", "one", "thousand"] as const
export type Mode = (typeof MODES)[number]

interface Fixture {
  id: string
  name: string
  cmd: string
  cwd?: string
  interval: string
  hours?: string
  enabled: boolean
  loaded: boolean
  createdAt: string
  /** Newest first. */
  runs: RunSummary[]
  logs?: Record<string, RunLog>
}

const NOW = Date.now()
const SECONDS = { s: 1, m: 60, h: 3600, d: 86400 } as const

function stamp(ms: number): string {
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

function startedAt(file: string): string {
  const m = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/.exec(file)!
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`
}

function seconds(interval: string): number {
  const m = /^(\d+)([smhd])$/.exec(interval)!
  return Number(m[1]) * SECONDS[m[2] as keyof typeof SECONDS]
}

function makeRuns(count: number, interval: string, outcome: (i: number) => { status: RunStatus; exitCode: number | null }, offsetSeconds = 7): RunSummary[] {
  const step = seconds(interval) * 1000
  return Array.from({ length: count }, (_, i) => {
    const file = `${stamp(NOW - offsetSeconds * 1000 - i * step)}.log`
    return { file, startedAt: startedAt(file), ...outcome(i) }
  })
}

const ok = { status: "ok" as const, exitCode: 0 }
const failed = (code = 1) => ({ status: "failed" as const, exitCode: code })
const skipped = { status: "skipped" as const, exitCode: null }

function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

function task(partial: Partial<Fixture> & Pick<Fixture, "id" | "name" | "cmd" | "interval">): Fixture {
  return { enabled: true, loaded: true, createdAt: new Date(NOW - 20 * 86400_000).toISOString(), runs: [], ...partial }
}

function demo(): Fixture[] {
  return [
    task({ id: "k3x9qa", name: "disk-check", cmd: "df -h /", interval: "15m", runs: makeRuns(28, "15m", (i) => (i === 1 ? failed() : ok)) }),
    task({
      id: "p7m2rd",
      name: "pull-notes",
      cmd: "git pull --ff-only && git log -1 --oneline",
      cwd: "~/notes",
      interval: "1h",
      hours: "9-21",
      runs: makeRuns(30, "1h", (i) => (i % 24 < 12 ? ok : skipped)),
    }),
    task({ id: "b4ck7p", name: "backup-photos", cmd: "rsync -a ~/Pictures/ /Volumes/Backup/Pictures/", interval: "1d", enabled: false, loaded: false, runs: makeRuns(8, "1d", () => ok) }),
    task({ id: "br3wup", name: "brew-update", cmd: "brew update && brew upgrade --quiet", interval: "6h", loaded: false }),
  ]
}

const BIG_LOG: RunLog = {
  file: "",
  size: 6_291_456,
  truncated: true,
  content: `${"PASS src/list.test.tsx\n  ✓ renders 1,000 rows (12 ms)\n  ✓ filters by status (4 ms)\n".repeat(3400)}FAIL src/deploy.test.ts\n  ✕ uploads the build (30001 ms)\n---\n[20261130-131400] Task completed with exit code: 1\n`,
}

function worst(): Fixture[] {
  const deployRuns = makeRuns(1, "1m", () => failed(1), 120)
  const tasks: Fixture[] = [
    task({
      id: "n1ght5",
      name: "nightly-postgres-snapshot-for-northwind-industries-holdings-production-cluster-eu-central-replica",
      cmd: "pg_dump -Fc app > /tmp/app.dump",
      interval: "30s",
      hours: "0-24",
      runs: makeRuns(8640, "30s", (i) => (i >= 300 && i < 340 ? failed(1) : ok)),
    }),
    task({
      id: "t3stdp",
      name: "test-and-deploy",
      cmd: "cd ~/Code/northwind/web && \\\n  pnpm install --frozen-lockfile && \\\n  pnpm test && \\\n  pnpm build",
      interval: "1m",
      runs: deployRuns,
      logs: { [deployRuns[0]!.file]: { ...BIG_LOG, file: deployRuns[0]!.file } },
    }),
    task({
      id: "p0stmx",
      name: "post-metrics",
      cmd: `curl -fsS -X POST https://metrics.example.com/v1/ingest -H 'Content-Type: application/json' -d '${JSON.stringify({ host: "mac-mini", tags: Array.from({ length: 40 }, () => "x".repeat(40)) })}'`,
      interval: "30s",
    }),
    task({
      id: "synco2",
      name: "sync-notes",
      cmd: "git pull --ff-only",
      cwd: "/Users/aleksandra.wisniewska-kowalczyk/Library/Mobile Documents/iCloud~md~obsidian/Documents/Work Notes 2026",
      interval: "1m",
      hours: "9-21",
      runs: makeRuns(60, "1m", (i) => (i < 20 ? skipped : i === 33 ? failed(128) : ok), 40),
    }),
    task({ id: "j00001", name: "j", cmd: "true", interval: "6h", runs: makeRuns(1, "6h", () => ok, 3 * 3600) }),
    task({ id: "jp4n01", name: "バックアップ 写真 📸", cmd: "rsync -a ~/Pictures/ /Volumes/NAS/写真/", interval: "1d", runs: makeRuns(3, "1d", () => ok, 9 * 3600) }),
    task({ id: "qu0te1", name: '"weekly" report, Q4 (final)', cmd: "python3 report.py --quarter 4", interval: "1d", runs: makeRuns(12, "1d", (i) => (i === 0 ? failed(2) : ok), 5 * 3600) }),
    task({ id: "d1sab1", name: "rotate-logs", cmd: "~/bin/rotate-logs.sh", interval: "1d", enabled: false, loaded: false, runs: makeRuns(40, "1d", () => ok, 86400 * 3) }),
    task({ id: "st0pd1", name: "ping-uptime", cmd: "curl -fsS https://status.example.com/ping", interval: "5m", loaded: false, runs: makeRuns(20, "5m", () => ok, 7200) }),
  ]
  const random = rng(42)
  const words = ["backup", "sync", "photos", "vault", "db", "snapshot", "pull", "notes", "disk", "clean", "downloads", "brew", "update", "export", "nas"]
  for (let i = 0; i < 20; i++) {
    const name = `${words[Math.floor(random() * words.length)]}-${words[Math.floor(random() * words.length)]}-${i}`
    tasks.push(task({ id: `w${String(i).padStart(5, "0")}`, name, cmd: `~/bin/${name}.sh`, interval: "15m", runs: makeRuns(30, "15m", () => (random() < 0.1 ? failed(1) : ok), 60 + Math.floor(random() * 840)) }))
  }
  return tasks
}

function one(): Fixture[] {
  return [task({ id: "0n3tsk", name: "disk-check", cmd: "df -h /", interval: "1h", runs: makeRuns(1, "1h", () => ok, 600) })]
}

function thousand(): Fixture[] {
  const random = rng(7)
  const words = ["backup", "sync", "photos", "obsidian", "vault", "db", "snapshot", "pull", "notes", "disk", "check", "rotate", "logs", "clean", "downloads", "brew", "update", "ping", "invoice", "export", "s3", "nas", "mirror"]
  const intervals = ["30s", "1m", "5m", "15m", "30m", "1h", "6h", "1d"]
  return Array.from({ length: 1000 }, (_, i) => {
    const name = Array.from({ length: 2 + Math.floor(random() * 3) }, () => words[Math.floor(random() * words.length)]).join("-")
    const interval = intervals[Math.floor(random() * intervals.length)]!
    const count = [0, 1, 3, 12, 30, 60][Math.floor(random() * 6)]!
    const failRate = random() < 0.05 ? 0.6 : 0.05
    const enabled = random() > 0.08
    return task({
      id: `t${String(i).padStart(5, "0")}`,
      name,
      cmd: `~/bin/${name}.sh --verbose`,
      interval,
      enabled,
      loaded: enabled && random() > 0.05,
      runs: makeRuns(count, interval, () => (random() < failRate ? failed(1) : ok), Math.floor(random() * 600)),
    })
  })
}

const BUILDERS: Record<Mode, () => Fixture[]> = { demo, worst, empty: () => [], one, thousand }
const stores = new Map<Mode, Fixture[]>()

function store(): Fixture[] {
  const mode = new URLSearchParams(window.location.search).get("data") as Mode
  if (!MODES.includes(mode)) throw new ApiError(`Unknown fixture "${mode}"`, 400)
  if (!stores.has(mode)) stores.set(mode, BUILDERS[mode]())
  return stores.get(mode)!
}

function status(t: Fixture): TaskStatus {
  if (!t.enabled) return "disabled"
  return t.loaded ? "running" : "stopped"
}

function view(t: Fixture): Task {
  return {
    id: t.id,
    name: t.name,
    cmd: t.cmd,
    cwd: t.cwd,
    interval: t.interval,
    hours: t.hours,
    enabled: t.enabled,
    createdAt: t.createdAt,
    status: status(t),
    runCount: t.runs.length,
    lastRun: t.runs[0] ?? null,
    recent: t.runs.slice(0, 20).map((r) => r.status).reverse(),
  }
}

function find(id: string): Fixture {
  const t = store().find((x) => x.id === id)
  if (!t) throw new ApiError(`task "${id}" not found`, 404)
  return t
}

function logFor(t: Fixture, run: RunSummary): RunLog {
  const existing = t.logs?.[run.file]
  if (existing) return existing
  const s = run.file.replace(".log", "")
  const content =
    run.status === "skipped"
      ? `[${s}] Outside working hours (${t.hours}), skipping\n`
      : `[${s}] Running task: ${t.id}\nCmd: ${t.cmd}\nShell: /bin/zsh\n---\n${run.status === "failed" ? "error: something went wrong\n" : "done\n"}---\n[${s}] Task completed with exit code: ${run.exitCode}\n`
  return { file: run.file, content, size: content.length, truncated: false }
}

const wait = () => new Promise((resolve) => setTimeout(resolve, 80))

export async function fixtureRequest<T>(path: string, init: ApiRequest): Promise<T> {
  await wait()
  const url = new URL(path, window.location.origin)
  const method = init.method ?? "GET"
  const parts = url.pathname.split("/").filter(Boolean).slice(1)
  const body = (init.body ?? {}) as Record<string, string | null | undefined>

  if (parts[0] === "meta") return { version: "0.0.0-dev" } as T
  const [, id, action, file] = parts
  const tasks = store()

  if (!id) {
    if (method === "GET") return { tasks: tasks.map(view) } as T
    if (!body.name?.trim()) throw new ApiError("the name can't be empty", 400)
    const created = task({ id: Math.random().toString(36).slice(2, 8), name: body.name.trim(), cmd: body.cmd ?? "", interval: body.interval ?? "15m", cwd: body.cwd ?? undefined, hours: body.hours ?? undefined })
    tasks.push(created)
    return { task: view(created) } as T
  }

  const t = find(id)
  if (!action) {
    if (method === "GET") return { task: view(t) } as T
    if (method === "DELETE") {
      tasks.splice(tasks.indexOf(t), 1)
      return { deleted: id } as T
    }
    for (const key of ["name", "cmd", "interval", "cwd", "hours"] as const) {
      if (body[key] === undefined) continue
      if (key === "cwd" || key === "hours") t[key] = body[key] || undefined
      else t[key] = body[key]!
    }
    return { task: view(t) } as T
  }

  if (action === "runs") {
    if (file) {
      const run = t.runs.find((r) => r.file === file)
      if (!run) throw new ApiError(`run "${file}" not found`, 404)
      return logFor(t, run) as T
    }
    const limit = Number(url.searchParams.get("limit") ?? 50)
    const before = url.searchParams.get("before")
    const wanted = url.searchParams.get("status") as RunStatus | null
    const counts = { all: t.runs.length, ok: 0, failed: 0, skipped: 0, running: 0 }
    for (const r of t.runs) counts[r.status]++
    const matching = t.runs.filter((r) => (!before || r.file < before) && (!wanted || r.status === wanted))
    const runs = matching.slice(0, limit)
    return { runs, next: matching.length > limit ? runs[runs.length - 1]!.file : null, counts } as T
  }

  if (action === "start") Object.assign(t, { enabled: true, loaded: true })
  if (action === "stop") Object.assign(t, { enabled: false, loaded: false })
  if (action === "trigger") {
    if (!t.loaded) throw new ApiError(`task "${t.name}" is not loaded in launchd. Use 'tloop start ${id}' first.`, 409)
    const f = `${stamp(Date.now())}.log`
    t.runs.unshift({ file: f, startedAt: startedAt(f), status: "ok", exitCode: 0 })
  }
  return { task: view(t) } as T
}
