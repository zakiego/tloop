// Shared by the tests: a fake launchctl that remembers which jobs are loaded,
// and a reset that empties the throwaway HOME test-setup.ts made.
import { mkdirSync, rmSync, writeFileSync } from "fs";
import { setLaunchctl } from "./launchd.ts";
import { LOGS_DIR, TLOOP_DIR } from "./types.ts";

export interface FakeLaunchctl {
  calls: string[][];
  loaded: Set<string>;
}

export function resetHome(): FakeLaunchctl {
  rmSync(TLOOP_DIR, { recursive: true, force: true });
  rmSync(`${process.env.HOME}/Library`, { recursive: true, force: true });

  const fake: FakeLaunchctl = { calls: [], loaded: new Set() };
  const label = (plist: string) => plist.split("/").pop()!.replace(/\.plist$/, "");
  setLaunchctl((args) => {
    fake.calls.push(args);
    const [verb, target] = args;
    if (verb === "load") fake.loaded.add(label(target!));
    if (verb === "unload") fake.loaded.delete(label(target!));
    if (verb === "list") return { exitCode: 0, stdout: [...fake.loaded].map((l) => `-\t0\t${l}`).join("\n") };
    if (verb === "kickstart") return { exitCode: fake.loaded.has(target!.split("/").pop()!) ? 0 : 113, stdout: "" };
    return { exitCode: 0, stdout: "" };
  });
  return fake;
}

/** Writes a run log the way runner.sh does. */
export function writeRun(id: string, file: string, lines: string[]): void {
  mkdirSync(`${LOGS_DIR}/${id}`, { recursive: true });
  writeFileSync(`${LOGS_DIR}/${id}/${file}`, lines.join("\n") + "\n");
}

export function finishedRun(stamp: string, exitCode: number, output = "ok"): string[] {
  return [`[${stamp}] Running task: x`, "Cmd: echo ok", "Shell: /bin/sh", "---", output, "---", `[${stamp}] Task completed with exit code: ${exitCode}`];
}
