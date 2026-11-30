import type { Command } from "commander";
import { stopTask } from "../tasks.ts";
import { orExit } from "../utils.ts";

export function registerStop(program: Command): void {
  program
    .command("stop <id>")
    .description("Disable and unload a task")
    .action((id: string) => {
      const task = orExit(() => stopTask(id));
      console.log(`✓ Stopped task "${task.name}"`);
    });
}
