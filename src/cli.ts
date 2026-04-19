#!/usr/bin/env bun

import { Command } from "commander";
import { registerCommands } from "./commands/index.ts";

const program = new Command();

program
  .name("tloop")
  .description("Persistent terminal command scheduler")
  .version("0.1.0");

registerCommands(program);

program.parse();
