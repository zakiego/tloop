#!/usr/bin/env bun

import { Command } from "commander";
import { registerCommands } from "./commands/index.ts";
import pkg from "../package.json" with { type: "json" };

const program = new Command();

program
  .name("tloop")
  .description("Persistent terminal command scheduler")
  .version(pkg.version);

registerCommands(program);

program.parse();
