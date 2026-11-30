import type { Command } from "commander";
import { triggerTaskNow } from "../tasks.ts";
import { orExit } from "../utils.ts";

export function registerTrigger(program: Command): void {
  program
    .command("trigger <id>")
    .description("Manually trigger launchd execution immediately (with logging)")
    .action((id: string) => {
      const task = orExit(() => triggerTaskNow(id));
      console.log(`✓ Triggered task "${task.name}" (${id})`);
      console.log(`  Output will be logged to ~/.tloop/logs/${id}/`);
    });
}
