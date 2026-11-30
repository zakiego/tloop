import type { Command } from "commander";
import { deleteTask } from "../tasks.ts";
import { orExit } from "../utils.ts";

export function registerRemove(program: Command): void {
  program
    .command("remove <id>")
    .alias("rm")
    .description("Delete a task")
    .action((id: string) => {
      const task = orExit(() => deleteTask(id));
      console.log(`✓ Removed task "${task.name}" (${id})`);
    });
}
