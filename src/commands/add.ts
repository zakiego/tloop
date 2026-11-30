import type { Command } from "commander";
import { createTask } from "../tasks.ts";
import { formatInterval, orExit } from "../utils.ts";

interface AddOptions {
  name: string;
  cmd: string;
  interval: string;
  cwd?: string;
  hours?: string;
}

export function registerAdd(program: Command): void {
  program
    .command("add")
    .description("Create and start a new task")
    .requiredOption("--name <name>", "Task name")
    .requiredOption("--cmd <cmd>", "Shell command to execute")
    .requiredOption("--interval <interval>", "How often to run (e.g. 15m, 1h, 30s, 1d)")
    .option("--cwd <dir>", "Working directory for the command")
    .option("--hours <range>", "Restrict to hours (e.g. 9-21 for 9am-9pm)")
    .action((options: AddOptions) => {
      const task = orExit(() => createTask(options));

      console.log(`✓ Task added and started`);
      console.log(`  ID:       ${task.id}`);
      console.log(`  Name:     ${task.name}`);
      console.log(`  Interval: every ${formatInterval(task.interval)}`);
      if (task.hours) console.log(`  Hours:    ${task.hours}`);
      if (task.cwd) console.log(`  CWD:      ${task.cwd}`);
      console.log(`  Cmd:      ${task.cmd.slice(0, 80)}${task.cmd.length > 80 ? "..." : ""}`);
    });
}
