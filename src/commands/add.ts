import type { Command } from "commander";
import { addTask, parseInterval, generateId } from "../config.ts";
import { installPlist, loadTask } from "../launchd.ts";
import { formatInterval } from "../utils.ts";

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
    .action(async (options: AddOptions) => {
      try {
        parseInterval(options.interval);
      } catch (e: any) {
        console.error(e.message);
        process.exit(1);
      }

      if (options.hours && !/^\d{1,2}-\d{1,2}$/.test(options.hours)) {
        console.error('Error: --hours must be in format "9-21" (24h)');
        process.exit(1);
      }

      const id = generateId();
      const task = {
        id,
        name: options.name,
        cmd: options.cmd,
        interval: options.interval,
        cwd: options.cwd,
        hours: options.hours,
        enabled: true,
        createdAt: new Date().toISOString(),
      };

      addTask(task);
      installPlist(task);
      loadTask(id);

      console.log(`✓ Task added and started`);
      console.log(`  ID:       ${id}`);
      console.log(`  Name:     ${task.name}`);
      console.log(`  Interval: every ${formatInterval(task.interval)}`);
      if (task.hours) console.log(`  Hours:    ${task.hours}`);
      if (task.cwd) console.log(`  CWD:      ${task.cwd}`);
      console.log(`  Cmd:      ${task.cmd.slice(0, 80)}${task.cmd.length > 80 ? "..." : ""}`);
    });
}
