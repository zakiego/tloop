# tloop

Persistent terminal command scheduler. Run shell commands on a recurring basis using macOS launchd, so tasks survive restarts.

Sibling of [cloop](../cloop) — same scheduling harness, but for plain shell commands instead of `claude -p` prompts. No agent, no LLM, just cron-like recurring jobs.

## Requirements

- macOS
- [Bun](https://bun.sh)

## Install

```bash
bun install
bun link
```

## Usage

### Add a task

```bash
tloop add --name "disk-check" --cmd "df -h" --interval 1h
```

Options:

- `--name` — task name (required)
- `--cmd` — shell command to execute (required)
- `--interval` — how often to run: `30s`, `15m`, `1h`, `1d` (required)
- `--cwd` — working directory for execution
- `--hours` — restrict to time range, e.g. `9-21` for 9am–9pm

Commands run via `$SHELL -c "<cmd>"` so pipes, env vars, and shell expansions all work as expected.

### List tasks

```bash
tloop list
```

### View task details

```bash
tloop info <id>
```

### View logs

```bash
tloop logs <id>
tloop logs <id> --last 5
```

### Start / stop

```bash
tloop start <id>
tloop stop <id>
```

### Run once (for testing)

```bash
tloop run <id>
```

### Trigger manually (with logging)

```bash
tloop trigger <id>
```

Unlike `run`, this triggers the launchd job immediately so output is logged to `~/.tloop/logs/<id>/` — the same as a scheduled execution.

### Remove a task

```bash
tloop remove <id>
```

### Edit a task

```bash
tloop edit <id> --interval 30m --cmd "df -h /"
```

## Project Structure

```
src/
  cli.ts           # Commander program setup
  commands/        # One file per command
  config.ts        # Config CRUD
  launchd.ts       # macOS launchd integration
  types.ts         # TypeScript interfaces
  utils.ts         # Shared helpers
```

## Development

```bash
# Typecheck
bun run tsc --noEmit

# Build
bun build ./src/cli.ts --target=bun --outdir=./dist
```

CI runs typecheck and build on every push and PR to `main`.

## How it works

Each task is persisted in `~/.tloop/config.json` and scheduled via a macOS launchd plist in `~/Library/LaunchAgents/`. A runner script executes `"$SHELL" -c "<cmd>"` at the configured interval and writes logs to `~/.tloop/logs/<task-id>/`.
