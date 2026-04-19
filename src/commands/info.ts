import type { Command } from "commander";
import { existsSync, readdirSync } from "fs";
import { getTask } from "../config.ts";
import { isTaskLoaded } from "../launchd.ts";
import { LOGS_DIR, PLIST_PREFIX } from "../types.ts";
import { formatInterval } from "../utils.ts";

export function registerInfo(program: Command): void {
  program
    .command("info <id>")
    .alias("inspect")
    .description("Show full task details")
    .action((id: string) => {
      const task = getTask(id);
      if (!task) {
        console.error(`Error: task "${id}" not found`);
        process.exit(1);
      }

      const loaded = isTaskLoaded(task.id);
      const status = !task.enabled ? "disabled" : loaded ? "running" : "stopped";
      const logDir = `${LOGS_DIR}/${id}`;
      const logFiles = existsSync(logDir)
        ? readdirSync(logDir).filter((f) => f.endsWith(".log") && !f.startsWith("launchd")).sort()
        : [];
      const lastRun = logFiles.length > 0 ? logFiles[logFiles.length - 1]!.replace(".log", "") : "never";
      const plist = `~/Library/LaunchAgents/${PLIST_PREFIX}.${id}.plist`;

      console.log(`
  ID:         ${task.id}
  Name:       ${task.name}
  Status:     ${status}
  Interval:   every ${formatInterval(task.interval)}
  Hours:      ${task.hours || "24/7"}
  Shell:      ${process.env.SHELL || "/bin/bash"}
  CWD:        ${task.cwd || "(current directory)"}
  Created:    ${task.createdAt}
  Last run:   ${lastRun}
  Total runs: ${logFiles.length}
  Plist:      ${plist}
  Logs:       ~/.tloop/logs/${id}/

  Cmd:
  ${task.cmd}
`);
    });
}
