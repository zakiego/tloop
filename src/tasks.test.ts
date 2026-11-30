import { beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync } from "fs";
import {
  TaskError,
  createTask,
  deleteTask,
  editTask,
  listRuns,
  listTasks,
  readRun,
  startTask,
  stopTask,
  summarizeRun,
  triggerTaskNow,
} from "./tasks.ts";
import { CONFIG_PATH } from "./types.ts";
import { finishedRun, resetHome, writeRun, type FakeLaunchctl } from "./test-helpers.ts";

let launchctl: FakeLaunchctl;
const plist = (id: string) => `${process.env.HOME}/Library/LaunchAgents/com.tloop.task.${id}.plist`;

beforeEach(() => {
  launchctl = resetHome();
});

function errorOf(work: () => unknown): TaskError {
  try {
    work();
  } catch (e) {
    if (e instanceof TaskError) return e;
    throw e;
  }
  throw new Error("expected a TaskError");
}

describe("createTask", () => {
  test("saves the task, writes its plist and loads it", () => {
    const task = createTask({ name: "disk-check", cmd: "df -h", interval: "15m" });

    expect(task.id).toMatch(/^[a-z0-9]{1,6}$/);
    expect(JSON.parse(readFileSync(CONFIG_PATH, "utf-8")).tasks[0].name).toBe("disk-check");
    expect(readFileSync(plist(task.id), "utf-8")).toContain("<integer>900</integer>");
    expect(launchctl.loaded.has(`com.tloop.task.${task.id}`)).toBe(true);
    expect(listTasks()[0]).toMatchObject({ id: task.id, status: "running", runCount: 0, lastRun: null });
  });

  test("expands ~ in the working folder", () => {
    mkdirSync(`${process.env.HOME}/notes`);
    const task = createTask({ name: "pull", cmd: "git pull", interval: "1h", cwd: "~/notes" });
    expect(task.cwd).toBe(`${process.env.HOME}/notes`);
  });

  test.each([
    [{ name: " ", cmd: "df", interval: "1h" }, "the name can't be empty"],
    [{ name: "a\nb", cmd: "df", interval: "1h" }, "the name has to fit on one line"],
    [{ name: "x", cmd: "  ", interval: "1h" }, "the command can't be empty"],
    [{ name: "x", cmd: "df", interval: "5x" }, 'Invalid interval: "5x"'],
    [{ name: "x", cmd: "df", interval: "0m" }, "at least 1s"],
    [{ name: "x", cmd: "df", interval: "1h", hours: "9to5" }, '--hours must be in format "9-21"'],
    [{ name: "x", cmd: "df", interval: "1h", hours: "22-6" }, "never runs"],
    [{ name: "x", cmd: "df", interval: "1h", hours: "9-25" }, "never runs"],
    [{ name: "x", cmd: "df", interval: "1h", cwd: "/no/such/folder" }, "doesn't exist"],
  ])("rejects %j", (input, message) => {
    expect(errorOf(() => createTask(input)).message).toContain(message);
    expect(existsSync(CONFIG_PATH) ? JSON.parse(readFileSync(CONFIG_PATH, "utf-8")).tasks : []).toHaveLength(0);
  });
});

describe("editTask", () => {
  test("changes the task and reloads its plist", () => {
    const task = createTask({ name: "x", cmd: "df", interval: "1h", hours: "9-21" });
    launchctl.calls.length = 0;

    const updated = editTask(task.id, { interval: "30m", hours: null });

    expect(updated.interval).toBe("30m");
    expect(updated.hours).toBeUndefined();
    expect(readFileSync(plist(task.id), "utf-8")).toContain("<integer>1800</integer>");
    expect(launchctl.calls.map((c) => c[0])).toEqual(["unload", "load"]);
  });

  test("validates hours the same way add does", () => {
    const task = createTask({ name: "x", cmd: "df", interval: "1h" });
    expect(errorOf(() => editTask(task.id, { hours: "21-9" })).message).toContain("never runs");
  });

  test("needs at least one change and an existing task", () => {
    const task = createTask({ name: "x", cmd: "df", interval: "1h" });
    expect(errorOf(() => editTask(task.id, {})).message).toBe("no changes specified");
    expect(errorOf(() => editTask("nope00", { name: "y" })).code).toBe("not_found");
  });
});

describe("start, stop, trigger and delete", () => {
  test("stop unloads and disables, start brings it back", () => {
    const task = createTask({ name: "x", cmd: "df", interval: "1h" });

    expect(stopTask(task.id).enabled).toBe(false);
    expect(listTasks()[0]!.status).toBe("disabled");
    expect(errorOf(() => triggerTaskNow(task.id)).code).toBe("not_loaded");

    expect(startTask(task.id).enabled).toBe(true);
    expect(listTasks()[0]!.status).toBe("running");
    expect(triggerTaskNow(task.id).id).toBe(task.id);
  });

  test("delete removes the task and its plist", () => {
    const task = createTask({ name: "x", cmd: "df", interval: "1h" });
    deleteTask(task.id);
    expect(listTasks()).toHaveLength(0);
    expect(existsSync(plist(task.id))).toBe(false);
    expect(errorOf(() => deleteTask(task.id)).code).toBe("not_found");
  });
});

describe("runs", () => {
  test("reads the outcome from each log", () => {
    expect(summarizeRun("20261130-090000.log", finishedRun("20261130-090000", 0).join("\n"))).toEqual({
      file: "20261130-090000.log",
      startedAt: "2026-11-30T09:00:00",
      status: "ok",
      exitCode: 0,
    });
    expect(summarizeRun("20261130-091500.log", finishedRun("x", 2).join("\n"))).toMatchObject({ status: "failed", exitCode: 2 });
    expect(summarizeRun("20261130-230000.log", "[20261130-230000] Outside working hours (9-21), skipping\n")).toMatchObject({ status: "skipped" });
    expect(summarizeRun("20261130-093000.log", "[x] Running task: x\n---\n")).toMatchObject({ status: "running", exitCode: null });
  });

  test("lists the newest first and skips launchd's own error log", () => {
    const task = createTask({ name: "x", cmd: "df", interval: "15m" });
    writeRun(task.id, "20261130-090000.log", finishedRun("a", 0));
    writeRun(task.id, "20261130-091500.log", finishedRun("b", 1));
    writeRun(task.id, "launchd-err.log", ["boom"]);

    expect(listRuns(task.id).runs.map((r) => r.file)).toEqual(["20261130-091500.log", "20261130-090000.log"]);
    expect(listRuns(task.id, { limit: 1 }).runs).toHaveLength(1);
    expect(listTasks()[0]).toMatchObject({ runCount: 2, lastRun: { status: "failed", exitCode: 1 }, recent: ["ok", "failed"] });
  });

  test("pages through thousands of runs and filters by outcome", () => {
    const task = createTask({ name: "x", cmd: "df", interval: "30s" });
    for (let i = 0; i < 2000; i++) {
      const stamp = `20261130-${String(Math.floor(i / 60)).padStart(4, "0")}${String(i % 60).padStart(2, "0")}`;
      writeRun(task.id, `${stamp}.log`, i % 100 === 0 ? finishedRun(stamp, 2) : finishedRun(stamp, 0));
    }

    const first = listRuns(task.id, { limit: 50 });
    expect(first.runs).toHaveLength(50);
    expect(first.counts).toMatchObject({ all: 2000, ok: 1980, failed: 20 });
    const second = listRuns(task.id, { limit: 50, before: first.next! });
    expect(second.runs[0]!.file < first.runs[49]!.file).toBe(true);

    const failed = listRuns(task.id, { status: "failed", limit: 15 });
    expect(failed.runs.every((r) => r.status === "failed")).toBe(true);
    expect(failed.runs).toHaveLength(15);
    expect(listRuns(task.id, { status: "failed", limit: 15, before: failed.next! }).runs).toHaveLength(5);

    expect(listTasks()[0]!.recent).toHaveLength(20);
  });

  test("reads one launchctl list for the whole task list", () => {
    for (let i = 0; i < 5; i++) createTask({ name: `t${i}`, cmd: "df", interval: "1h" });
    launchctl.calls.length = 0;
    listTasks();
    expect(launchctl.calls.filter((c) => c[0] === "list")).toHaveLength(1);
  });

  test("only reads files named like a run", () => {
    const task = createTask({ name: "x", cmd: "df", interval: "15m" });
    writeRun(task.id, "20261130-090000.log", finishedRun("a", 0, "hello"));

    expect(readRun(task.id, "20261130-090000.log")).toMatchObject({ truncated: false });
    expect(readRun(task.id, "20261130-090000.log").content).toContain("hello");
    expect(errorOf(() => readRun(task.id, "../../config.json")).code).toBe("invalid");
    expect(errorOf(() => readRun(task.id, "20261130-100000.log")).code).toBe("not_found");
  });

  test("sends only the end of a huge log, and still reads how it ended", () => {
    const task = createTask({ name: "x", cmd: "df", interval: "15m" });
    writeRun(task.id, "20261130-090000.log", finishedRun("a", 1, "  ✓ renders the list (12 ms)\n".repeat(40_000)));

    const log = readRun(task.id, "20261130-090000.log", 64 * 1024);
    expect(log.truncated).toBe(true);
    expect(log.size).toBeGreaterThan(1_000_000);
    expect(Buffer.byteLength(log.content)).toBeLessThanOrEqual(64 * 1024);
    expect(log.content.startsWith("  ✓")).toBe(true);
    expect(log.content).toContain("Task completed with exit code: 1");
    expect(listRuns(task.id).runs[0]).toMatchObject({ status: "failed", exitCode: 1 });
  });
});
