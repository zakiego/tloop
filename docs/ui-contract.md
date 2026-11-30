# tloop dashboard: design contract

The contract for `apps/dashboard`, the app `tloop dashboard` serves. Written before building, and the finish gate checks against it. The shared look is in `docs/style/ui.md`, and `PRODUCT.md` has the facts the UI must not contradict.

## Audience and task

One person on their own Mac, who already uses `tloop` in a terminal and wants to see at a glance what ran, what failed and why, then fix or pause a task without typing IDs.

Primary task: spot a failed or skipped run in the list, open the task, read that run's log, and stop, edit or rerun it.

## Category default and its opposite

- Default: a cron dashboard with charts of runs per hour, a calendar heat map and a big "jobs healthy" number.
- Predictable opposite: `tloop list` in a browser, a table and nothing else.
- Neither. The home screen is the task list, where every row already answers "did the last run work": the status as an icon and a word, the interval, the hours, the last run's time and exit code. A task's runs and their logs are one click away, and every CLI action is a button next to them.

## Shell

Sized for 1,000 tasks and tens of thousands of runs.

- The app fills the viewport. A 56px header with the tloop mark, "tloop", the version, and on the right the task count and how many are failing, as plain text with an icon.
- Wide screens (768px and up): two panes that scroll on their own, no floating card. The left pane is the task list, 360px wide (400px from 1024px). The right pane is the open task, or a quiet "Select a task" when none is open. With no tasks at all, the empty state spans both panes.
- List toolbar: search (name, command or ID, `/` focuses it), line tabs with counts (All, Failing, Running, Stopped, Disabled, where Failing means the last run failed), and a sort (Last run, Failing first, Name, Most runs). Search, filter, sort and the open task live in the URL (`?q=&filter=&sort=&task=`).
- List rows are 64px and virtualized: status icon, name, interval, a 20-tick history strip, and the last run's time and exit code. ↑ and ↓ move between tasks (and open them on a wide screen), Home and End jump.
- The open task: name (up to two lines), status, ID, and the actions (Start or Stop, Run now, Edit, Delete). Below it, line tabs with an icon each for Runs and Details. Everything under the tabs sits in raised cards with a 1px ring and a 12px radius. History, the runs table and the log have a darker header strip for their label and actions.
- Runs: a strip of the last 120 runs (each tick opens that run, the table is the keyboard way to do the same), filter tabs All, Failed and Skipped with counts, and the runs table, 50 at a time with "Load older". A run's log opens below the table, which then shrinks to about 40% of the pane, so the list of runs stays in view while the log gets the full width long lines need. The log wraps, scrolls on its own, has a copy button, closes with Escape, and says "Showing the last 256 KB of 6.0 MB" with the file's path when the server cut it.
- Details: one card of rows split by hairlines, label beside value (above it on a phone): the command clamped to 8 lines with "Show all", interval, hours, folder (middle-truncated, the full path on hover), created, ID, logs path and plist path.
- Phones (under 768px): the list alone. Opening a task pushes it as its own page with a "Tasks" back button, and the browser's Back closes it. No drawer.
- The new and edit form is a dialog.
- Dark only, on the site's neutrals and its cyan accent `#5ccfe6`. Inter at 400, 510 and 590, Geist Mono for machine values. Numbers use separators (8,640) and nouns their plural ("1 run", "8,640 runs").

## Rules (counted at the finish gate)

- One accent hue, cyan. Green, red and amber only where they carry a run's status (ok, failed, skipped). Field borders stay quiet (`--input`), close to the card rings, and focus brightens the border to a neutral gray instead of the cyan ring.
- Radius steps from `docs/style/ui.md` only: 4, 6, 8, 12 and 9999.
- Mono for every machine value: IDs, commands, intervals, hours, paths, file names and exit codes.
- A status is an icon and a word, never color alone. A task loaded in launchd is "running"; a run still going is "in progress".
- Delete asks in an AlertDialog that names the task. Stop and start don't ask.
- "Run now" stays focusable but unavailable when the task isn't loaded, with the reason in a tooltip, never hidden.
- Every server error shows its own message from the API, next to the field or action that caused it.
- No emoji, no gradients, no inert controls. Works at 390px.

## States per page

- Task list: loading skeleton rows, an empty state with "New task" and the matching `tloop add` command with a copy button (search, tabs and sort hide while there are no tasks), "No tasks match “…”" with Clear search, "No failing tasks" with Show all, a refresh error above the list with a retry, and long names truncated on one line with the full name on hover.
- Open task: the runs table's loading skeleton, "No runs yet" or "No failed runs", an error with a retry, a log's loading and error states, and a long command clamped in Details.
- Form: field errors inline, the server's message under the form, the submit button busy while saving. Closing it with unsaved edits asks first, except through Cancel.
- Signed out: when the API answers 401, one screen that says to open the link `tloop dashboard` printed. No token field.
- Dev only: a data toggle at the bottom (Live, Demo, Worst case, Empty, One, 1,000 tasks) swaps the API for fixtures in `apps/dashboard/src/dev/fixtures.ts`. It never ships in the build.

## Refresh

The list and the open task refresh every 10 seconds while the page is visible, and not at all while it's hidden. A change made from the page shows right away without waiting for the next refresh.

## Motion

Small and fast, behind `prefers-reduced-motion: no-preference`: the tab underline slides in 200 ms, the dialog fades and scales in, 16px from the top on a phone and 64px from 640px up, rows don't animate on refresh or scroll. Hover and press change the fill at once, with no transition and no scale. The select list appears in one frame. Hover never moves layout.
