import { TaskError } from "./tasks.ts";

export function formatInterval(interval: string): string {
  const match = interval.match(/^(\d+)(s|m|h|d)$/);
  if (!match) return interval;
  const value = parseInt(match[1]!);
  const units: Record<string, string> = { s: "sec", m: "min", h: "hr", d: "day" };
  return `${value}${units[match[2]!]}`;
}

/** Runs a task operation. A TaskError prints the way every command prints one and exits 1; anything else is a bug and is rethrown. */
export function orExit<T>(work: () => T): T {
  try {
    return work();
  } catch (e) {
    if (e instanceof TaskError) {
      console.error(`Error: ${e.message}`);
      process.exit(1);
    }
    throw e;
  }
}
