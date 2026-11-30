# tloop

Run shell commands on a schedule on macOS, through launchd. `tloop add` saves a task, writes a launchd plist for it and loads it, so the command runs in your shell every interval and keeps running after a restart. Every run writes its own log file. No agent and no LLM, just recurring shell commands.

## Users

People on a Mac who want something cron-like without writing plist files by hand: a disk check every hour, a sync every 15 minutes, a script that only runs during work hours.

## Surfaces

- CLI: `tloop add`, `edit`, `list` (`ls`), `info` (`inspect`), `remove` (`rm`), `start`, `stop`, `logs` (`log`), `run`, `trigger` and `dashboard`.
- Dashboard: `tloop dashboard` serves the app in `apps/dashboard` and a JSON API under `/api` on 127.0.0.1 (port 4897 by default) until Ctrl-C. It does everything the CLI does except `run`. See `docs/ui-contract.md`.
- Files on disk: `~/.tloop/config.json` (every task), `~/.tloop/runner.sh` (the script launchd calls), `~/.tloop/logs/<id>/` (one log file per run), and `~/Library/LaunchAgents/com.tloop.task.<id>.plist` (one per task).
- Public site (`apps/site`): the landing page at `/` and the docs under `/docs`. See `docs/site-contract.md`.

## Product truth

- macOS only, and the CLI needs Bun. The runner script reads the task with `/usr/bin/python3`.
- An interval is a number and a unit: `30s`, `15m`, `1h` or `1d`. launchd's `StartInterval` runs it, and `RunAtLoad` runs it once right when the task loads.
- `--hours 9-21` limits runs to 9:00 through 20:59. A run outside the window is skipped and logged as skipped.
- The command runs as `"$SHELL" -c "<cmd>"`, so pipes, variables and globs work. The plist keeps the `PATH`, `HOME` and `SHELL` from when the task was last added, edited or started.
- Task IDs are six random lowercase letters and digits.
- `run` runs the command once in your terminal, with your current environment and no hours check, and prints its output. `trigger` asks launchd to run the job now, so the run is logged like a scheduled one.
- No daemon of its own and no network. launchd does the scheduling.

## Visual authority

The CLI's output is plain text. The dashboard follows `docs/ui-contract.md`, and the public site follows `docs/style/ui.md` and `DESIGN.md`. Both are dark only and share the site's neutrals and cyan accent.
