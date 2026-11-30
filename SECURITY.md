# Security policy

tloop runs commands as you, on a schedule, without asking each time, so anything that lets someone else's command run in your session matters. Thanks for looking.

## Reporting a vulnerability

Please don't open a public issue. Report it privately through GitHub: go to the [Security tab](https://github.com/zakiego/tloop/security/advisories/new) and choose "Report a vulnerability". Only the maintainer sees the report.

Include what you found, how to reproduce it, and what an attacker could do with it. A proof of concept helps but isn't required. Add the tloop version (`tloop --version` prints it).

Test on your own Mac, not one someone else uses.

You'll get a reply within 7 days. Once a fix ships, the advisory is published with credit to you, unless you'd rather stay anonymous.

## Supported versions

Only the latest release gets security fixes. Until the first release is tagged, that's the latest commit on `main`.

## Scope

In scope:

- Getting tloop to run a command its user didn't add, for example through a crafted task name, ID, working directory or hours value
- A task running with someone else's environment, or one task reading another task's command or output in a way the file permissions wouldn't allow anyway
- tloop writing outside `~/.tloop` and `~/Library/LaunchAgents`
- Reaching the `tloop dashboard` API without the printed link: from another machine, from another website in the same browser (cross-site requests, DNS rebinding), or with a link from an earlier run
- The dashboard showing or logging its token anywhere but the line it prints at start

Out of scope:

- What a task's own command does. A task is a command you chose to run, the same as a cron job.
- Anything that needs write access to your home folder already. Whoever can edit `~/.tloop/config.json` or `~/.tloop/runner.sh` can run code as you without tloop.
- Bugs in launchd, Bun or your shell. Report those to their projects.
- The marketing site and docs, unless they expose something sensitive.

## How tloop protects data

- tloop sends nothing over the network. Tasks, their commands and their logs stay in `~/.tloop` on your Mac.
- `tloop dashboard` listens on 127.0.0.1 only, and only while it runs. Each start makes a new random token, the printed link trades it for an HttpOnly, SameSite=Strict cookie, and every request has to name 127.0.0.1 or localhost as its host. A change also needs the dashboard's own Origin and a JSON body.
- Logs hold whatever the command prints. If a command prints a secret, it lands in that run's log file, so keep secrets out of output or delete the logs.
- Each launchd job gets the `PATH`, `HOME` and `SHELL` you had when you last added, edited or started the task. Other variables from your shell session, like tokens you exported, don't reach it.
