import type { Command } from "commander";
import { getTask, updateTask, parseInterval } from "../config.ts";
import { installPlist, loadTask, unloadTask } from "../launchd.ts";
import { formatInterval } from "../utils.ts";

interface EditOptions {
  name?: string;
  cmd?: string;
  interval?: string;
  cwd?: string;
  hours?: string;
}

export function registerEdit(program: Command): void {
  program
    .command("edit <id>")
    .description("Update an existing task")
    .option("--name <name>", "Task name")
    .option("--cmd <cmd>", "Shell command to execute")
    .option("--interval <interval>", "How often to run (e.g. 15m, 1h, 30s, 1d)")
    .option("--cwd <dir>", "Working directory")
    .option("--hours <range>", "Restrict to hours (e.g. 9-21)")
    .action((id: string, options: EditOptions) => {
      const task = getTask(id);
      if (!task) {
        console.error(`Error: task "${id}" not found`);
        process.exit(1);
      }

      const updates: Partial<typeof task> = {};
      const changes: string[] = [];

      if (options.name) { updates.name = options.name; changes.push(`name → ${options.name}`); }
      if (options.cmd) { updates.cmd = options.cmd; changes.push(`cmd → ${options.cmd.slice(0, 60)}${options.cmd.length > 60 ? "..." : ""}`); }
      if (options.interval) {
        parseInterval(options.interval);
        updates.interval = options.interval;
        changes.push(`interval → ${formatInterval(options.interval)}`);
      }
      if (options.cwd) { updates.cwd = options.cwd; changes.push(`cwd → ${options.cwd}`); }
      if (options.hours) { updates.hours = options.hours; changes.push(`hours → ${options.hours}`); }

      if (changes.length === 0) {
        console.error("Error: no changes specified. Use --name, --cmd, --interval, --cwd, or --hours");
        process.exit(1);
      }

      const updated = updateTask(id, updates);
      if (!updated) {
        console.error(`Error: failed to update task "${id}"`);
        process.exit(1);
      }

      if (updated.enabled) {
        unloadTask(id);
        installPlist(updated);
        loadTask(id);
      }

      console.log(`✓ Updated task "${updated.name}" (${id})`);
      for (const change of changes) {
        console.log(`  ${change}`);
      }
    });
}
