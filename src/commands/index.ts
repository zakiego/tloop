import type { Command } from "commander";
import { registerAdd } from "./add.ts";
import { registerEdit } from "./edit.ts";
import { registerList } from "./list.ts";
import { registerInfo } from "./info.ts";
import { registerRemove } from "./remove.ts";
import { registerStart } from "./start.ts";
import { registerStop } from "./stop.ts";
import { registerLogs } from "./logs.ts";
import { registerRun } from "./run.ts";
import { registerTrigger } from "./trigger.ts";
import { registerDashboard } from "./dashboard.ts";

export function registerCommands(program: Command): void {
  registerAdd(program);
  registerEdit(program);
  registerList(program);
  registerInfo(program);
  registerRemove(program);
  registerStart(program);
  registerStop(program);
  registerLogs(program);
  registerRun(program);
  registerTrigger(program);
  registerDashboard(program);
}
