// Preloaded by bun test (bunfig.toml) before any test file imports src/, so
// types.ts reads a throwaway HOME and nothing touches the real ~/.tloop or
// ~/Library/LaunchAgents.
import { mkdtempSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

process.env.HOME = mkdtempSync(join(tmpdir(), "tloop-test-"));
process.env.SHELL = "/bin/sh";
