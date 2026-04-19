import { mkdirSync, existsSync, readFileSync, writeFileSync } from "fs";
import { TLOOP_DIR, CONFIG_PATH, LOGS_DIR, type TloopConfig, type TaskConfig } from "./types";

export function ensureDirs(): void {
  mkdirSync(TLOOP_DIR, { recursive: true });
  mkdirSync(LOGS_DIR, { recursive: true });
}

export function loadConfig(): TloopConfig {
  ensureDirs();
  if (!existsSync(CONFIG_PATH)) {
    const empty: TloopConfig = { tasks: [] };
    writeFileSync(CONFIG_PATH, JSON.stringify(empty, null, 2));
    return empty;
  }
  return JSON.parse(readFileSync(CONFIG_PATH, "utf-8"));
}

export function saveConfig(config: TloopConfig): void {
  ensureDirs();
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
}

export function addTask(task: TaskConfig): void {
  const config = loadConfig();
  config.tasks.push(task);
  saveConfig(config);
}

export function removeTask(id: string): TaskConfig | null {
  const config = loadConfig();
  const idx = config.tasks.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  const [removed] = config.tasks.splice(idx, 1);
  saveConfig(config);
  return removed ?? null;
}

export function getTask(id: string): TaskConfig | null {
  const config = loadConfig();
  return config.tasks.find((t) => t.id === id) ?? null;
}

export function updateTask(id: string, updates: Partial<TaskConfig>): TaskConfig | null {
  const config = loadConfig();
  const task = config.tasks.find((t) => t.id === id);
  if (!task) return null;
  Object.assign(task, updates);
  saveConfig(config);
  return task;
}

/** Parse interval string like "15m", "1h", "30s" to seconds */
export function parseInterval(interval: string): number {
  const match = interval.match(/^(\d+)(s|m|h|d)$/);
  if (!match) throw new Error(`Invalid interval: "${interval}". Use format like 15m, 1h, 30s, 1d`);
  const value = parseInt(match[1]!);
  const unit = match[2]!;
  switch (unit) {
    case "s": return value;
    case "m": return value * 60;
    case "h": return value * 3600;
    case "d": return value * 86400;
    default: throw new Error(`Unknown unit: ${unit}`);
  }
}

/** Generate a short random ID */
export function generateId(): string {
  return Math.random().toString(36).substring(2, 8);
}
