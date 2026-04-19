import type { Command } from "commander";
import { getTask } from "../config.ts";

export function registerRun(program: Command): void {
  program
    .command("run <id>")
    .description("Run task once immediately (for testing)")
    .action(async (id: string) => {
      const task = getTask(id);
      if (!task) {
        console.error(`Error: task "${id}" not found`);
        process.exit(1);
      }

      console.log(`Running task "${task.name}" once...`);

      const cwd = task.cwd || process.cwd();
      const shell = process.env.SHELL || "/bin/bash";
      const result = Bun.spawnSync([shell, "-c", task.cmd], {
        cwd,
        stdout: "inherit",
        stderr: "inherit",
      });

      process.exit(result.exitCode ?? 0);
    });
}
