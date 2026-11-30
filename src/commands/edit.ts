import type { Command } from "commander";
import { editTask, type TaskChanges } from "../tasks.ts";
import { formatInterval, orExit } from "../utils.ts";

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
      const changes: TaskChanges = {};
      const lines: string[] = [];

      if (options.name) { changes.name = options.name; lines.push(`name → ${options.name}`); }
      if (options.cmd) { changes.cmd = options.cmd; lines.push(`cmd → ${options.cmd.slice(0, 60)}${options.cmd.length > 60 ? "..." : ""}`); }
      if (options.interval) { changes.interval = options.interval; lines.push(`interval → ${formatInterval(options.interval)}`); }
      if (options.cwd) { changes.cwd = options.cwd; lines.push(`cwd → ${options.cwd}`); }
      if (options.hours) { changes.hours = options.hours; lines.push(`hours → ${options.hours}`); }

      if (lines.length === 0) {
        console.error("Error: no changes specified. Use --name, --cmd, --interval, --cwd, or --hours");
        process.exit(1);
      }

      const updated = orExit(() => editTask(id, changes));

      console.log(`✓ Updated task "${updated.name}" (${id})`);
      for (const line of lines) {
        console.log(`  ${line}`);
      }
    });
}
