// Everything that reads or changes a task, shared by the CLI commands and the
// dashboard's API so both validate the same way and touch launchd the same way.
import { closeSync, existsSync, fstatSync, openSync, readdirSync, readFileSync, readSync, statSync } from "fs";
import { addTask, generateId, getTask, loadConfig, parseInterval, removeTask, updateTask } from "./config.ts";
import { installPlist, isTaskLoaded, loadedTaskIds, loadTask, removePlist, triggerTask, unloadTask } from "./launchd.ts";
import { LOGS_DIR, type TaskConfig } from "./types.ts";

export type TaskStatus = "running" | "stopped" | "disabled";
export type RunStatus = "ok" | "failed" | "skipped" | "running";

export interface RunSummary {
  file: string;
  /** Local time the run started, from the file name: "2026-11-30T09:00:00". */
  startedAt: string;
  status: RunStatus;
  exitCode: number | null;
}

export interface TaskView extends TaskConfig {
  status: TaskStatus;
  runCount: number;
  lastRun: RunSummary | null;
  /** The last RECENT_RUNS outcomes, oldest first, for the history strip. */
  recent: RunStatus[];
}

export interface RunPage {
  runs: RunSummary[];
  /** Pass as `before` for the next page, or null when there's nothing older. */
  next: string | null;
  counts: Record<RunStatus, number> & { all: number };
}

export interface RunLog {
  content: string;
  /** Bytes in the whole file. */
  size: number;
  /** True when only the end of the file is in `content`. */
  truncated: boolean;
}

export interface TaskInput {
  name: string;
  cmd: string;
  interval: string;
  cwd?: string;
  hours?: string;
}

/** A field set to null is removed from the task. */
export interface TaskChanges {
  name?: string;
  cmd?: string;
  interval?: string;
  cwd?: string | null;
  hours?: string | null;
}

/** A problem with what the caller asked for, safe to show them as is. */
export class TaskError extends Error {
  constructor(
    message: string,
    readonly code: "invalid" | "not_found" | "not_loaded" | "launchd" = "invalid",
  ) {
    super(message);
  }
}

export const RECENT_RUNS = 20;
/** The most of one log the dashboard sends: its last 256 KB. */
export const MAX_LOG_BYTES = 256 * 1024;

const RUN_FILE = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})\.log$/;
const EXIT_LINE = /Task completed with exit code: (\d+)/;
const SKIP_LINE = /\] (Task disabled|Outside working hours \([^)]*\)), skipping$/m;
// The runner writes the skip line first and the exit line last, so the two
// ends of a file are enough to tell how a run went, however big its log is.
const EDGE_BYTES = 1024;

export function taskStatus(task: TaskConfig, loaded?: Set<string>): TaskStatus {
  if (!task.enabled) return "disabled";
  return (loaded ? loaded.has(task.id) : isTaskLoaded(task.id)) ? "running" : "stopped";
}

export function requireTask(id: string): TaskConfig {
  const task = getTask(id);
  if (!task) throw new TaskError(`task "${id}" not found`, "not_found");
  return task;
}

// A task can have tens of thousands of runs and the dashboard asks every few
// seconds, so the folder listing is kept until the folder changes, and a
// finished run's summary is kept for good (its log never changes again).
const listings = new Map<string, { mtimeMs: number; files: string[] }>();
const summaries = new Map<string, RunSummary>();

/** Run log file names for a task, oldest first. */
export function runFiles(id: string): string[] {
  const dir = `${LOGS_DIR}/${id}`;
  if (!existsSync(dir)) return [];
  const { mtimeMs } = statSync(dir);
  const cached = listings.get(dir);
  if (cached && cached.mtimeMs === mtimeMs) return cached.files;
  const files = readdirSync(dir).filter((f) => RUN_FILE.test(f)).sort();
  listings.set(dir, { mtimeMs, files });
  return files;
}

export function summarizeRun(file: string, content: string): RunSummary {
  const m = RUN_FILE.exec(file);
  const startedAt = m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}` : file;
  const exit = EXIT_LINE.exec(content);
  if (exit) {
    const exitCode = Number(exit[1]);
    return { file, startedAt, status: exitCode === 0 ? "ok" : "failed", exitCode };
  }
  if (SKIP_LINE.test(content)) return { file, startedAt, status: "skipped", exitCode: null };
  return { file, startedAt, status: "running", exitCode: null };
}

function readEdges(path: string): string {
  const fd = openSync(path, "r");
  try {
    const { size } = fstatSync(fd);
    if (size <= EDGE_BYTES * 2) return readFileSync(fd, "utf-8");
    const head = Buffer.alloc(EDGE_BYTES);
    const tail = Buffer.alloc(EDGE_BYTES);
    readSync(fd, head, 0, EDGE_BYTES, 0);
    readSync(fd, tail, 0, EDGE_BYTES, size - EDGE_BYTES);
    return `${head.toString("utf-8")}\n${tail.toString("utf-8")}`;
  } finally {
    closeSync(fd);
  }
}

function runSummary(id: string, file: string): RunSummary {
  const path = `${LOGS_DIR}/${id}/${file}`;
  const cached = summaries.get(path);
  if (cached) return cached;
  const summary = summarizeRun(file, readEdges(path));
  if (summary.status !== "running") summaries.set(path, summary);
  return summary;
}

/**
 * The newest runs first, `limit` at a time. `before` continues from a page's
 * `next`, and `status` keeps only runs that ended that way.
 */
export function listRuns(id: string, options: { limit?: number; before?: string; status?: RunStatus } = {}): RunPage {
  requireTask(id);
  const limit = options.limit ?? 50;
  const files = runFiles(id);
  const counts = { all: files.length, ok: 0, failed: 0, skipped: 0, running: 0 };
  for (const file of files) counts[runSummary(id, file).status]++;

  const runs: RunSummary[] = [];
  let next: string | null = null;
  for (let i = files.length - 1; i >= 0; i--) {
    const file = files[i]!;
    if (options.before && file >= options.before) continue;
    const run = runSummary(id, file);
    if (options.status && run.status !== options.status) continue;
    if (runs.length === limit) {
      next = runs[runs.length - 1]!.file;
      break;
    }
    runs.push(run);
  }
  return { runs, next, counts };
}

export function readRun(id: string, file: string, maxBytes = MAX_LOG_BYTES): RunLog {
  requireTask(id);
  // Only names the runner writes, so a request can't climb out of the log folder.
  if (!RUN_FILE.test(file)) throw new TaskError(`"${file}" isn't a run log`);
  const path = `${LOGS_DIR}/${id}/${file}`;
  if (!existsSync(path)) throw new TaskError(`run "${file}" not found`, "not_found");
  const fd = openSync(path, "r");
  try {
    const { size } = fstatSync(fd);
    if (size <= maxBytes) return { content: readFileSync(fd, "utf-8"), size, truncated: false };
    const tail = Buffer.alloc(maxBytes);
    readSync(fd, tail, 0, maxBytes, size - maxBytes);
    // Start on a whole line, so the first line isn't cut mid-character.
    const text = tail.toString("utf-8");
    return { content: text.slice(text.indexOf("\n") + 1), size, truncated: true };
  } finally {
    closeSync(fd);
  }
}

export function viewTask(task: TaskConfig, loaded?: Set<string>): TaskView {
  const files = runFiles(task.id);
  const recent = files.slice(-RECENT_RUNS).map((file) => runSummary(task.id, file));
  return {
    ...task,
    status: taskStatus(task, loaded),
    runCount: files.length,
    lastRun: recent[recent.length - 1] ?? null,
    recent: recent.map((run) => run.status),
  };
}

export function listTasks(): TaskView[] {
  const loaded = loadedTaskIds();
  return loadConfig().tasks.map((task) => viewTask(task, loaded));
}

function checkName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) throw new TaskError("the name can't be empty");
  if (/[\r\n]/.test(trimmed)) throw new TaskError("the name has to fit on one line");
  if (trimmed.length > 100) throw new TaskError("the name can be at most 100 characters");
  return trimmed;
}

function checkCmd(cmd: string): string {
  if (!cmd.trim()) throw new TaskError("the command can't be empty");
  return cmd;
}

function checkInterval(interval: string): string {
  let seconds: number;
  try {
    seconds = parseInterval(interval);
  } catch (e) {
    throw new TaskError((e as Error).message);
  }
  if (seconds < 1) throw new TaskError(`Invalid interval: "${interval}". It has to be at least 1s`);
  return interval;
}

function checkHours(hours: string): string {
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(hours);
  if (!m) throw new TaskError('--hours must be in format "9-21" (24h)');
  const start = Number(m[1]);
  const end = Number(m[2]);
  // The runner skips a run when the hour is before start or at or after end,
  // so start has to come before end or the task would never run.
  if (end > 24 || start >= end) throw new TaskError(`--hours "${hours}" never runs: the start has to be before the end, both from 0 to 24`);
  return hours;
}

function checkCwd(cwd: string): string {
  // The CLI gets ~ expanded by the shell. The dashboard sends it as typed.
  const path = cwd.startsWith("~/") || cwd === "~" ? `${process.env.HOME}${cwd.slice(1)}` : cwd;
  if (!existsSync(path) || !statSync(path).isDirectory()) throw new TaskError(`the folder "${cwd}" doesn't exist`);
  return path;
}

function reload(task: TaskConfig): void {
  unloadTask(task.id);
  installPlist(task);
  loadTask(task.id);
}

export function createTask(input: TaskInput): TaskConfig {
  const task: TaskConfig = {
    id: generateId(),
    name: checkName(input.name),
    cmd: checkCmd(input.cmd),
    interval: checkInterval(input.interval),
    cwd: input.cwd ? checkCwd(input.cwd) : undefined,
    hours: input.hours ? checkHours(input.hours) : undefined,
    enabled: true,
    createdAt: new Date().toISOString(),
  };
  addTask(task);
  installPlist(task);
  loadTask(task.id);
  return task;
}

export function editTask(id: string, changes: TaskChanges): TaskConfig {
  requireTask(id);
  const updates: Partial<TaskConfig> = {};
  if (changes.name !== undefined) updates.name = checkName(changes.name);
  if (changes.cmd !== undefined) updates.cmd = checkCmd(changes.cmd);
  if (changes.interval !== undefined) updates.interval = checkInterval(changes.interval);
  if (changes.cwd) updates.cwd = checkCwd(changes.cwd);
  if (changes.hours) updates.hours = checkHours(changes.hours);
  if (changes.cwd === null) updates.cwd = undefined;
  if (changes.hours === null) updates.hours = undefined;
  if (Object.keys(updates).length === 0) throw new TaskError("no changes specified");

  const updated = updateTask(id, updates)!;
  if (updated.enabled) reload(updated);
  return updated;
}

export function startTask(id: string): TaskConfig {
  const task = requireTask(id);
  const started = updateTask(id, { enabled: true })!;
  installPlist({ ...task, enabled: true });
  loadTask(id);
  return started;
}

export function stopTask(id: string): TaskConfig {
  requireTask(id);
  unloadTask(id);
  return updateTask(id, { enabled: false })!;
}

export function deleteTask(id: string): TaskConfig {
  const task = removeTask(id);
  if (!task) throw new TaskError(`task "${id}" not found`, "not_found");
  removePlist(id);
  return task;
}

export function triggerTaskNow(id: string): TaskConfig {
  const task = requireTask(id);
  if (!isTaskLoaded(id)) {
    throw new TaskError(`task "${task.name}" is not loaded in launchd. Use 'tloop start ${id}' first.`, "not_loaded");
  }
  if (!triggerTask(id)) throw new TaskError(`failed to trigger task "${task.name}"`, "launchd");
  return task;
}
