import type { Command } from "commander";
import { getTask, updateTask } from "../config.ts";
import { installPlist, loadTask } from "../launchd.ts";

export function registerStart(program: Command): void {
  program
    .command("start <id>")
    .description("Enable and load a task")
    .action((id: string) => {
      const task = getTask(id);
      if (!task) {
        console.error(`Error: task "${id}" not found`);
        process.exit(1);
      }

      updateTask(id, { enabled: true });
      installPlist({ ...task, enabled: true });
      loadTask(id);
      console.log(`✓ Started task "${task.name}"`);
    });
}
