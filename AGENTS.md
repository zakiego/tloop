# agents.md

## Project Overview

**tloop** is a CLI tool that schedules recurring terminal/shell commands via macOS launchd. Tasks persist across restarts and log output to `~/.tloop/logs/`.

Think of it as a user-friendly wrapper around `launchd` that gives you cron-like recurring jobs without touching plist files by hand. No agent, no LLM — just shell commands.

- **Runtime**: Bun (not Node.js)
- **Language**: TypeScript (strict mode)
- **CLI framework**: Commander.js
- **Platform**: macOS only (uses launchd)

### Architecture

```
src/
  cli.ts              # Entry point — creates Commander program, registers commands, calls parse()
  utils.ts            # Shared helpers (formatInterval)
  types.ts            # TypeScript interfaces (TaskConfig, TloopConfig) and path constants
  config.ts           # JSON config CRUD (~/.tloop/config.json)
  launchd.ts          # macOS launchd plist generation and lifecycle management
  commands/
    index.ts          # Registers all commands on the Commander program
    add.ts            # Create and start a new task
    edit.ts           # Update an existing task
    list.ts           # Show all tasks (alias: ls)
    info.ts           # Show full task details (alias: inspect)
    remove.ts         # Delete a task (alias: rm)
    start.ts          # Enable and load a task
    stop.ts           # Disable and unload a task
    logs.ts           # View task execution logs (alias: log)
    run.ts            # Run task once immediately (for testing)
    trigger.ts        # Trigger launchd execution immediately (with logging)
bin/
  tloop               # Executable entry point (#!/usr/bin/env bun)
```

### Data paths

- Config: `~/.tloop/config.json`
- Logs: `~/.tloop/logs/<task-id>/`
- Plists: `~/Library/LaunchAgents/com.tloop.task.<id>.plist`

### How commands run

Each task's plist captures `$PATH`, `$HOME`, and `$SHELL` at install time. The runner script invokes `"$SHELL" -c "$CMD"`, so tasks execute in the same shell (zsh, bash, fish, …) as the user who installed them.

## Setup

```bash
bun install
bun link
```

## Development

```bash
# Typecheck
bun run tsc --noEmit

# Build
bun build ./src/cli.ts --target=bun --outdir=./dist
```

Both must pass before pushing. CI runs these on every push and PR to `main`.

## Code Style

- Use Bun APIs over Node.js equivalents where sensible
- Use `import type` for type-only imports (`verbatimModuleSyntax` is enabled)
- Each CLI command lives in its own file under `src/commands/` and exports a `registerXxx(program: Command)` function
- Keep command files focused: option definitions + action handler only, delegate shared logic to `config.ts`, `launchd.ts`, or `utils.ts`

## Adding a New Command

1. Create `src/commands/<name>.ts` exporting `registerName(program: Command)`
2. Define the command with `.command()`, `.description()`, `.option()`, and `.action()`
3. Import and call the register function in `src/commands/index.ts`
4. Run `bun run tsc --noEmit` and `bun build ./src/cli.ts --target=bun --outdir=./dist`

## Skill Sync

When editing features (adding, modifying, or removing commands/options), also update the tloop skill at `~/.agents/skills/tloop/SKILL.md` to keep it in sync with the actual CLI.

## Testing

No test suite yet. Manual testing:

```bash
bun src/cli.ts --help
bun src/cli.ts list
bun src/cli.ts add --help
```
