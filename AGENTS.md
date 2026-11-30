# AGENTS.md

tloop: run shell commands on a schedule on macOS, through launchd. Each task becomes a launchd job that runs the command in your shell every interval, survives restarts, and writes one log file per run under `~/.tloop/logs`. `README.md` is the source of truth for scope and behavior. Read the section you're working on before writing code.

## Layout

```
bin/tloop       the executable (#!/usr/bin/env bun), imports src/cli.ts
src/            the CLI: Bun and TypeScript, Commander for the commands
src/commands/   one file per command, each exporting registerXxx(program)
src/tasks.ts    every task operation, shared by the commands and the dashboard API
src/dashboard/  the dashboard's HTTP server (Bun.serve on 127.0.0.1)
apps/dashboard  the dashboard web app (Vite, React, ui-sdk), built into apps/dashboard/dist
apps/site       the website and docs (Next.js, Fumadocs)
scripts/        the style check, the release script, the worktree scripts
docs/style/     the shared writing, code, ui and git rules
```

## Rules

- macOS only. tloop talks to `launchctl` and writes plists to `~/Library/LaunchAgents` (`README.md`).
- The CLI runs on the Bun runtime (`Bun.spawnSync`, the `bin/tloop` shebang). Installs and scripts go through pnpm.
- Each command lives in its own file under `src/commands/` and only defines options and the action. Task logic goes in `tasks.ts`, so the CLI and the dashboard validate the same way. Lower-level helpers stay in `config.ts`, `launchd.ts` and `utils.ts`.
- The dashboard can create commands that run as the user. Keep its three checks in `src/dashboard/server.ts` (Host, the session cookie, Origin plus a JSON body on changes), listen on 127.0.0.1 only, and never log or return the token.
- Tests never touch the real `~/.tloop` or launchd: `src/test-setup.ts` points HOME at a temp folder and `src/test-helpers.ts` fakes `launchctl`.
- Use `import type` for type-only imports (`verbatimModuleSyntax` is on).
- The files tloop writes are a contract with the tasks already installed: `~/.tloop/config.json`, `~/.tloop/runner.sh`, `~/.tloop/logs/<id>/` and `~/Library/LaunchAgents/com.tloop.task.<id>.plist`. A change to their shape or location says in the changelog what existing tasks need.
- A change to a command, a flag, the dashboard or those files updates `apps/site/content/docs` and `README.md` in the same PR (`CONTRIBUTING.md`).

## Commands

```bash
pnpm install                              # CLI and site dependencies
bun link                                  # put tloop on your PATH, running this checkout
bun src/cli.ts --help                     # run the CLI from source
pnpm typecheck                            # the CLI
pnpm test                                 # the CLI's bun tests
pnpm build                                # both binaries, dashboard inside, into dist/binary (scripts/binary.ts)
pnpm dev:site                             # site at http://localhost:4896
bun src/cli.ts dashboard --allow-origin http://127.0.0.1:4898   # API on :4897
pnpm dev:dashboard                        # app at http://127.0.0.1:4898: open the printed link once, then use :4898
pnpm --filter @tloop/dashboard typecheck
pnpm --filter @tloop/dashboard test
pnpm build:dashboard
pnpm --filter @tloop/site typecheck
pnpm --filter @tloop/site test
pnpm --filter @tloop/site build
bash scripts/check-style.sh               # writing rules (pnpm check:style)
bash scripts/check-style.test.sh          # the style check's self-test
node scripts/release.ts check             # changelog and version agree
node scripts/release.ts suggest           # the next bump, read from Unreleased
```

CI (`.github/workflows/ci.yml`) runs the CLI, dashboard, site and style checks on every push and PR. To try a change against a running launchd, add a throwaway task with `bun src/cli.ts`, and remove it after.

In T3, `t3.json` declares Setup Worktree, Clean Worktree, Site dev, Dashboard dev, Test, Typecheck and Build. Import the actions in Settings > Projects > Actions.

## Versions and changelog

- SemVer. The version lives only in the root `package.json` `"version"`. It is `0.0.0` until the first release, which is `0.1.0`.
- The changelog is `apps/site/content/docs/changelog.mdx` (https://tloop.zakiego.com/docs/changelog). Every user-visible PR adds one short line under `## Unreleased` in the same PR, ending with its PR link once the PR is open. `node scripts/release.ts check` fails when the changelog and the version disagree.
- A release is a PR from `release/vX.Y.Z`, opened with `node scripts/release.ts open <bump>`. Merging it is the maintainer's yes, and `node scripts/release.ts tag-merged` tags it after. Other PRs never bump the version. Never bump it by hand.
- `docs/style/git.md` has the full rules.

## Style

- `docs/style/writing.md`: every piece of text. `bash scripts/check-style.sh` checks it.
- `docs/style/code.md`: every code change.
- `docs/style/ui.md`: the public site's shared look.
- `docs/style/git.md`: branches, commits, pull requests, changelog entries and releases.
- `PRODUCT.md`, `DESIGN.md`, `docs/site-contract.md`: what is specific to this product.

In this repo:

- The product name is lowercase, "tloop", everywhere, including at the start of a sentence.
- The CLI runs on Bun, not Node. The release script and the site run on Node 24.
- The site and the dashboard are dark only. There is no light theme to keep in sync.
- `docs/ui-contract.md` is the dashboard's design contract.

## Skills

Repo workflows live in `.agents/skills/` (`.claude/skills` links there). Use them instead of improvising:

- `tloop-changelog`: add an Unreleased entry for a user-visible change.
- `tloop-release`: tag the merged release, open the next release PR.
- `tloop-pr`: checks and conventions before opening a PR against `main`.
