import type { Command } from "commander";
import { existsSync, readdirSync, readFileSync } from "fs";
import { getTask } from "../config.ts";
import { LOGS_DIR } from "../types.ts";

interface LogsOptions {
  last?: string;
}

export function registerLogs(program: Command): void {
  program
    .command("logs <id>")
    .alias("log")
    .description("View task execution logs")
    .option("--last <n>", "Number of recent log files to show (default: 1)")
    .action((id: string, options: LogsOptions) => {
      const task = getTask(id);
      if (!task) {
        console.error(`Error: task "${id}" not found`);
        process.exit(1);
      }

      const logDir = `${LOGS_DIR}/${id}`;
      if (!existsSync(logDir)) {
        console.log("No logs yet for this task.");
        return;
      }

      const last = parseInt(options.last || "1");

      const files = readdirSync(logDir)
        .filter((f) => f.endsWith(".log") && !f.startsWith("launchd"))
        .sort()
        .reverse()
        .slice(0, last);

      if (files.length === 0) {
        console.log("No logs yet for this task.");
        return;
      }

      for (const file of files.reverse()) {
        console.log(`\n── ${file} ──`);
        console.log(readFileSync(`${logDir}/${file}`, "utf-8"));
      }
    });
}
