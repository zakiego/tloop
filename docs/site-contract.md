# tloop site: design contract

The contract for `apps/site`: the landing page and the docs. Written before building, and the finish gate checks against it. The shared look is in `docs/style/ui.md`. This file only holds what is specific to tloop.

## Audience and task

People on a Mac who want a shell command to run every few minutes, hours or days, and don't want to write a launchd plist by hand or keep a terminal open.

Primary task: see in one screen that one `tloop add` line sets up a recurring task with a log for every run, then find the quick start.

## Category default and its opposite

- Default: a "cron for your Mac" app landing with a feature grid, an App Store badge and a calendar picker screenshot.
- Predictable opposite: a man page rendered as a page.
- Neither. tloop's own idea is the loop: a command that comes back on time. The first screen shows one task from the command to its third run: `tloop add` typed in a terminal, its real output, then launchd loading the job and three log files arriving 15 minutes apart, each with its exit code.

## Landing page shape

The section order is the one in `docs/style/ui.md`. For tloop:

- Hero: the headline "Run shell commands on a schedule on your Mac", one sentence, one pill to `/docs`, and the terminal demo in a framed stage.
- Middle: "One command, then launchd takes over" (four steps from add to remove), "Pick how often, and when" (intervals and `--hours`), "Plain files you can read" (the config, the plist and the logs).
- Closing: "Your Mac already has a scheduler", its sentence, and two pills to `/docs` and `/docs#quick-start`.

## Content rules

- One headline, one sentence, one visual, one call to action in the hero, and the two closing pills. Facts only: what the code does. No invented users, numbers or prices. No sign-up and no pricing.
- The demo's terminal output is what `tloop add` prints (`src/commands/add.ts`), the log file names follow the runner's `YYYYMMDD-HHMMSS.log`, and the task runs once at load before its interval, as `RunAtLoad` makes it.
- Public copy: no other people's names, home paths, internal hostnames or IPs, and no other projects of the author. Paths start at `~`, and the sample task ID is `k3x9qa`.
- tloop is written lowercase everywhere, at the start of a sentence too.

## Look

Follows `docs/style/ui.md`. Specific to tloop:

- Accent cyan `#5ccfe6`, and the mark: a cyan loop arrow around a shell prompt, on the dark plate the siblings use.

## Docs

- Dark only, like the landing.
- The docs use the landing's palette (`apps/site/app/globals.css`).
- Every page leads with a working command, with values that match the code's defaults and the quick start's sample task.

## States and sizes

Static page, so no loading or error states. Works at 390, 768, 1024 and 1440 wide. On a phone the copy comes first, and the terminal demo with its caption fits in one screen.
