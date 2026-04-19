export interface TaskConfig {
  id: string;
  name: string;
  cmd: string;
  cwd?: string;
  /** Interval string like "15m", "1h", "30s" */
  interval: string;
  /** Optional working hours restriction, e.g. "9-21" (24h format) */
  hours?: string;
  enabled: boolean;
  createdAt: string;
}

export interface TloopConfig {
  tasks: TaskConfig[];
}

export const TLOOP_DIR = `${process.env.HOME}/.tloop`;
export const CONFIG_PATH = `${TLOOP_DIR}/config.json`;
export const LOGS_DIR = `${TLOOP_DIR}/logs`;
export const PLIST_PREFIX = "com.tloop.task";
