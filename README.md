# tloop

Run shell commands on a schedule on your Mac, through launchd.

[Website](https://tloop.zakiego.com) · [Docs](https://tloop.zakiego.com/docs) · [Changelog](https://tloop.zakiego.com/docs/changelog)

> [!NOTE]
> tloop is experimental and still early. Things may change between releases, so keep jobs that can't miss a run somewhere else for now.

![tloop: run shell commands on a schedule on your Mac](https://tloop.zakiego.com/og.png)

tloop gives you cron-like recurring jobs on macOS without writing plist files by hand. `tloop add` saves the task, writes a launchd plist for it and loads it. The command then runs in your own shell every interval, keeps running after a restart, and writes one log file per run.

There's no daemon of its own and no network. launchd does the scheduling, and tloop is the small CLI that keeps the plists, the config and the logs in order.

## Features

- Intervals of `30s`, `15m`, `1h` or `1d`. A task runs once when it loads, then every interval.
- `--hours 9-21` keeps a task inside a time window. Runs outside it are skipped and logged as skipped.
- `--cwd` picks the working directory. The command runs as `"$SHELL" -c "<cmd>"`, so pipes, variables and globs work.
- One log file per run under `~/.tloop/logs/<id>/`, with the command, its output and the exit code. `tloop logs <id> --last 5` prints the newest five.
- `tloop run` tries a task once in your terminal. `tloop trigger` asks launchd to run it now, logged like a scheduled run.
- `start` and `stop` load and unload a task without losing it, and `edit` changes it in place.
- `tloop dashboard` opens a web dashboard on 127.0.0.1 to manage tasks and read their logs from the browser. It runs until you press Ctrl-C.

## How it works

![tloop add saves the task and loads a launchd plist. launchd runs runner.sh once at load and then every interval. runner.sh skips stopped tasks and runs outside --hours, moves to --cwd, and runs the command in your shell. The output and exit code go to one log file per run.](docs/diagrams/architecture.svg)

Each task is one entry in `~/.tloop/config.json` and one plist at `~/Library/LaunchAgents/com.tloop.task.<id>.plist`. Every plist calls the same `~/.tloop/runner.sh` with the task's ID. The plist keeps the `PATH`, `HOME` and `SHELL` you had when you last added, edited or started the task, so the command finds the same tools it finds in your terminal.

## Quick start

tloop runs on macOS. Install it from npm:

```bash
npm install -g @zakiego/tloop
```

npm installs a single binary for your Mac, with the dashboard built in, so you don't need Bun. The binaries are also on each [GitHub release](https://github.com/zakiego/tloop/releases) if you'd rather download one (`tloop-darwin-arm64` for Apple silicon, `tloop-darwin-x64` for Intel):

```bash
curl -fsSL -o tloop https://github.com/zakiego/tloop/releases/latest/download/tloop-darwin-arm64
chmod +x tloop && sudo mv tloop /usr/local/bin/
```

To run a checkout instead, you need [Bun](https://bun.sh) and [pnpm](https://pnpm.io):

```bash
git clone https://github.com/zakiego/tloop && cd tloop
pnpm install
pnpm build:dashboard
bun link
```

Add a task and check on it:

```bash
tloop add --name "disk-check" --cmd "df -h" --interval 1h
tloop list
tloop logs <id>
```

`tloop add` prints the task's ID. The first run happens right away, because launchd runs a job when it loads.

## Configuration

Everything is a flag on `tloop add` or `tloop edit <id>`:

| Flag | Required | What it does |
| --- | --- | --- |
| `--name <name>` | yes | A name for `list` and `info` |
| `--cmd <command>` | yes | The command, run with `"$SHELL" -c` |
| `--interval <interval>` | yes | How often: a number and `s`, `m`, `h` or `d` |
| `--cwd <dir>` | no | The working directory for the command |
| `--hours <start-end>` | no | Only run from `start`:00 to just before `end`:00, 24-hour clock |

The other commands are `list` (`ls`), `info` (`inspect`), `start`, `stop`, `run`, `trigger`, `logs` (`log`), `remove` (`rm`) and `dashboard`. The [command docs](https://tloop.zakiego.com/docs/commands) cover each one.

## Deployment

There's nothing to deploy. tloop runs on the Mac you install it on, and each task is a launchd agent in your user session, so it runs while you're logged in. The dashboard only listens on 127.0.0.1 and only while `tloop dashboard` runs.

## Development

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build                # both binaries, with the dashboard inside, into dist/binary
pnpm dev:dashboard        # the app on :4898, next to `bun src/cli.ts dashboard`
```

The tests use a fake `launchctl` and a throwaway home folder, so they never touch your real tasks. `CONTRIBUTING.md` has the rest.

## Contributing

Bug reports and small fixes are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) has the setup and the conventions, and the [code of conduct](CODE_OF_CONDUCT.md) applies. Report a vulnerability privately, the way [SECURITY.md](SECURITY.md) describes.

## License

[MIT](LICENSE)
