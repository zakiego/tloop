import type { Command } from "commander";
import { getTask } from "../config.ts";
import { isTaskLoaded, triggerTask } from "../launchd.ts";

export function registerTrigger(program: Command): void {
  program
    .command("trigger <id>")
    .description("Manually trigger launchd execution immediately (with logging)")
    .action((id: string) => {
      const task = getTask(id);
      if (!task) {
        console.error(`Error: task "${id}" not found`);
        process.exit(1);
      }

      if (!isTaskLoaded(task.id)) {
        console.error(`Error: task "${task.name}" is not loaded in launchd. Use 'tloop start ${id}' first.`);
        process.exit(1);
      }

      const success = triggerTask(id);
      if (success) {
        console.log(`✓ Triggered task "${task.name}" (${id})`);
        console.log(`  Output will be logged to ~/.tloop/logs/${id}/`);
      } else {
        console.error(`Error: failed to trigger task "${task.name}"`);
        process.exit(1);
      }
    });
}
