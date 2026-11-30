import { writeFileSync, unlinkSync, existsSync, mkdirSync } from "fs";
import { TLOOP_DIR, LOGS_DIR, PLIST_PREFIX, type TaskConfig } from "./types";
import { parseInterval } from "./config";

export interface LaunchctlResult {
  exitCode: number;
  stdout: string;
}

export type Launchctl = (args: string[]) => LaunchctlResult;

function runLaunchctl(args: string[]): LaunchctlResult {
  const result = Bun.spawnSync(["launchctl", ...args]);
  return { exitCode: result.exitCode ?? 1, stdout: result.stdout.toString() };
}

let launchctl: Launchctl = runLaunchctl;

// Tests run on Linux CI, where there's no launchctl, so they swap in a fake.
export function setLaunchctl(fake: Launchctl | null): void {
  launchctl = fake ?? runLaunchctl;
}

function launchAgentsDir(): string {
  return `${process.env.HOME}/Library/LaunchAgents`;
}

function plistLabel(taskId: string): string {
  return `${PLIST_PREFIX}.${taskId}`;
}

function plistPath(taskId: string): string {
  return `${launchAgentsDir()}/${plistLabel(taskId)}.plist`;
}

function runnerPath(): string {
  return `${TLOOP_DIR}/runner.sh`;
}

export function generateRunnerScript(): void {
  const script = `#!/bin/bash
# tloop runner - executed by launchd for each task
# Usage: runner.sh <task-id>

set -euo pipefail

TASK_ID="$1"
TLOOP_DIR="$HOME/.tloop"
CONFIG="$TLOOP_DIR/config.json"
LOG_DIR="$TLOOP_DIR/logs/$TASK_ID"

mkdir -p "$LOG_DIR"

TIMESTAMP=$(date +%Y%m%d-%H%M%S)
LOG_FILE="$LOG_DIR/$TIMESTAMP.log"

# Read task config
TASK=$(cat "$CONFIG" | /usr/bin/python3 -c "
import json, sys
config = json.load(sys.stdin)
task = next((t for t in config['tasks'] if t['id'] == '$TASK_ID'), None)
if task:
    print(json.dumps(task))
else:
    sys.exit(1)
")

if [ $? -ne 0 ]; then
  echo "Task $TASK_ID not found in config" >> "$LOG_FILE"
  exit 1
fi

CMD=$(echo "$TASK" | /usr/bin/python3 -c "import json,sys; print(json.load(sys.stdin)['cmd'])")
CWD=$(echo "$TASK" | /usr/bin/python3 -c "import json,sys; t=json.load(sys.stdin); print(t.get('cwd',''))")
HOURS=$(echo "$TASK" | /usr/bin/python3 -c "import json,sys; t=json.load(sys.stdin); print(t.get('hours',''))")
ENABLED=$(echo "$TASK" | /usr/bin/python3 -c "import json,sys; t=json.load(sys.stdin); print(t.get('enabled', True))")

# Check if enabled
if [ "$ENABLED" = "False" ] || [ "$ENABLED" = "false" ]; then
  echo "[$TIMESTAMP] Task disabled, skipping" >> "$LOG_FILE"
  exit 0
fi

# Check working hours
if [ -n "$HOURS" ]; then
  CURRENT_HOUR=$(date +%H)
  START_HOUR=$(echo "$HOURS" | cut -d'-' -f1)
  END_HOUR=$(echo "$HOURS" | cut -d'-' -f2)
  if [ "$CURRENT_HOUR" -lt "$START_HOUR" ] || [ "$CURRENT_HOUR" -ge "$END_HOUR" ]; then
    echo "[$TIMESTAMP] Outside working hours ($HOURS), skipping" >> "$LOG_FILE"
    exit 0
  fi
fi

# Set working directory
if [ -n "$CWD" ]; then
  cd "$CWD"
fi

echo "[$TIMESTAMP] Running task: $TASK_ID" >> "$LOG_FILE"
echo "Cmd: $CMD" >> "$LOG_FILE"
echo "Shell: $SHELL" >> "$LOG_FILE"
echo "---" >> "$LOG_FILE"

# Run the command via user's shell
set +e
"$SHELL" -c "$CMD" >> "$LOG_FILE" 2>&1
EXIT=$?
set -e

echo "---" >> "$LOG_FILE"
echo "[$TIMESTAMP] Task completed with exit code: $EXIT" >> "$LOG_FILE"
exit $EXIT
`;

  const path = runnerPath();
  writeFileSync(path, script, { mode: 0o755 });
}

export function generatePlist(task: TaskConfig): string {
  const label = plistLabel(task.id);
  const seconds = parseInterval(task.interval);
  const runner = runnerPath();
  const errLog = `${LOGS_DIR}/${task.id}/launchd-err.log`;

  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${label}</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>${runner}</string>
    <string>${task.id}</string>
  </array>
  <key>StartInterval</key>
  <integer>${seconds}</integer>
  <key>StandardErrorPath</key>
  <string>${errLog}</string>
  <key>RunAtLoad</key>
  <true/>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>${process.env.PATH || "/usr/local/bin:/usr/bin:/bin:/opt/homebrew/bin"}</string>
    <key>HOME</key>
    <string>${process.env.HOME}</string>
    <key>SHELL</key>
    <string>${process.env.SHELL || "/bin/bash"}</string>
  </dict>
</dict>
</plist>`;

  return plist;
}

export function installPlist(task: TaskConfig): void {
  generateRunnerScript();
  const plist = generatePlist(task);
  const path = plistPath(task.id);
  mkdirSync(launchAgentsDir(), { recursive: true });
  writeFileSync(path, plist);
}

export function loadTask(taskId: string): void {
  launchctl(["load", plistPath(taskId)]);
}

export function unloadTask(taskId: string): void {
  const path = plistPath(taskId);
  if (existsSync(path)) {
    launchctl(["unload", path]);
  }
}

export function removePlist(taskId: string): void {
  unloadTask(taskId);
  const path = plistPath(taskId);
  if (existsSync(path)) {
    unlinkSync(path);
  }
}

/** IDs of every tloop job launchd has loaded, from one `launchctl list`. */
export function loadedTaskIds(): Set<string> {
  const ids = new Set<string>();
  const prefix = `${PLIST_PREFIX}.`;
  for (const line of launchctl(["list"]).stdout.split("\n")) {
    const label = line.split("\t").pop()?.trim() ?? "";
    if (label.startsWith(prefix)) ids.add(label.slice(prefix.length));
  }
  return ids;
}

export function isTaskLoaded(taskId: string): boolean {
  return loadedTaskIds().has(taskId);
}

export function triggerTask(taskId: string): boolean {
  const label = plistLabel(taskId);
  const uid = Bun.spawnSync(["id", "-u"]).stdout.toString().trim();
  return launchctl(["kickstart", `gui/${uid}/${label}`]).exitCode === 0;
}
