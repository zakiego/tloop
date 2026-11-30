// Everything that reads or changes a task, shared by the CLI commands and the
// dashboard's API so both validate the same way and touch launchd the same way.
import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import { addTask, generateId, getTask, loadConfig, parseInterval, removeTask, updateTask } from "./config.ts";
import { installPlist, isTaskLoaded, loadTask, removePlist, triggerTask, unloadTask } from "./launchd.ts";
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

const RUN_FILE = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})\.log$/;
const EXIT_LINE = /Task completed with exit code: (\d+)/;
const SKIP_LINE = /\] (Task disabled|Outside working hours \([^)]*\)), skipping$/m;

export function taskStatus(task: TaskConfig): TaskStatus {
  if (!task.enabled) return "disabled";
  return isTaskLoaded(task.id) ? "running" : "stopped";
}

export function requireTask(id: string): TaskConfig {
  const task = getTask(id);
  if (!task) throw new TaskError(`task "${id}" not found`, "not_found");
  return task;
}

/** Run log file names for a task, oldest first. */
export function runFiles(id: string): string[] {
  const dir = `${LOGS_DIR}/${id}`;
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => RUN_FILE.test(f)).sort();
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

/** The newest runs first, at most `limit`. */
export function listRuns(id: string, limit = 50): RunSummary[] {
  requireTask(id);
  return runFiles(id)
    .reverse()
    .slice(0, limit)
    .map((file) => summarizeRun(file, readFileSync(`${LOGS_DIR}/${id}/${file}`, "utf-8")));
}

export function readRun(id: string, file: string): string {
  requireTask(id);
  // Only names the runner writes, so a request can't climb out of the log folder.
  if (!RUN_FILE.test(file)) throw new TaskError(`"${file}" isn't a run log`);
  const path = `${LOGS_DIR}/${id}/${file}`;
  if (!existsSync(path)) throw new TaskError(`run "${file}" not found`, "not_found");
  return readFileSync(path, "utf-8");
}

export function viewTask(task: TaskConfig): TaskView {
  const files = runFiles(task.id);
  const last = files[files.length - 1];
  return {
    ...task,
    status: taskStatus(task),
    runCount: files.length,
    lastRun: last ? summarizeRun(last, readFileSync(`${LOGS_DIR}/${task.id}/${last}`, "utf-8")) : null,
  };
}

export function listTasks(): TaskView[] {
  return loadConfig().tasks.map(viewTask);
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
