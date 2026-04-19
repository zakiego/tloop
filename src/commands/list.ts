import type { Command } from "commander";
import { loadConfig } from "../config.ts";
import { isTaskLoaded } from "../launchd.ts";
import { formatInterval } from "../utils.ts";

export function registerList(program: Command): void {
  program
    .command("list")
    .alias("ls")
    .description("Show all tasks")
    .action(() => {
      const config = loadConfig();

      if (config.tasks.length === 0) {
        console.log("No tasks configured. Use 'tloop add' to create one.");
        return;
      }

      console.log(`\n${"ID".padEnd(8)} ${"Name".padEnd(20)} ${"Interval".padEnd(10)} ${"Hours".padEnd(8)} ${"Status".padEnd(10)}`);
      console.log("─".repeat(60));

      for (const task of config.tasks) {
        const loaded = isTaskLoaded(task.id);
        const status = !task.enabled ? "disabled" : loaded ? "running" : "stopped";
        const statusIcon = status === "running" ? "●" : status === "disabled" ? "○" : "■";

        console.log(
          `${task.id.padEnd(8)} ${task.name.padEnd(20)} ${formatInterval(task.interval).padEnd(10)} ${(task.hours || "24/7").padEnd(8)} ${statusIcon} ${status}`
        );
      }
      console.log();
    });
}
