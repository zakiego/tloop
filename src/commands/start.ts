import type { Command } from "commander";
import { startTask } from "../tasks.ts";
import { orExit } from "../utils.ts";

export function registerStart(program: Command): void {
  program
    .command("start <id>")
    .description("Enable and load a task")
    .action((id: string) => {
      const task = orExit(() => startTask(id));
      console.log(`✓ Started task "${task.name}"`);
    });
}
