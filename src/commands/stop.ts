import type { Command } from "commander";
import { getTask, updateTask } from "../config.ts";
import { unloadTask } from "../launchd.ts";

export function registerStop(program: Command): void {
  program
    .command("stop <id>")
    .description("Disable and unload a task")
    .action((id: string) => {
      const task = getTask(id);
      if (!task) {
        console.error(`Error: task "${id}" not found`);
        process.exit(1);
      }

      unloadTask(id);
      updateTask(id, { enabled: false });
      console.log(`✓ Stopped task "${task.name}"`);
    });
}
