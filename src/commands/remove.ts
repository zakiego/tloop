import type { Command } from "commander";
import { removeTask } from "../config.ts";
import { removePlist } from "../launchd.ts";

export function registerRemove(program: Command): void {
  program
    .command("remove <id>")
    .alias("rm")
    .description("Delete a task")
    .action((id: string) => {
      const task = removeTask(id);
      if (!task) {
        console.error(`Error: task "${id}" not found`);
        process.exit(1);
      }

      removePlist(id);
      console.log(`✓ Removed task "${task.name}" (${id})`);
    });
}
