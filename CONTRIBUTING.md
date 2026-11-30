# Contributing

Thanks for looking. tloop is a personal project with one maintainer, so small, focused pull requests get reviewed fastest. For anything bigger than a bug fix, open an issue first so we can agree on the approach.

## Setup

- `src/`: the CLI, on Bun and TypeScript. One file per command in `src/commands/`.
- `bin/tloop`: the executable that `bun link` puts on your PATH, running this checkout. The npm package ships a compiled binary instead, built by `scripts/binary.ts`.
- `apps/dashboard`: the web app `tloop dashboard` serves (Vite, React, ui-sdk).
- `apps/site`: the website and docs (Next.js, Fumadocs).

You need macOS, [Bun](https://bun.sh), Node 24 and pnpm (the version in `package.json`).

```bash
pnpm install
pnpm build:dashboard
bun link          # tloop on your PATH now runs this checkout
```

## Before you open a PR

```bash
# the CLI
pnpm typecheck
pnpm test
pnpm build

# the dashboard
pnpm --filter @tloop/dashboard typecheck
pnpm --filter @tloop/dashboard test
pnpm build:dashboard

# the site
pnpm --filter @tloop/site typecheck
pnpm --filter @tloop/site test
pnpm --filter @tloop/site build
```

CI runs the same checks. The CLI tests use a fake `launchctl`, so for a change to how tloop talks to launchd, also try it by hand: add a throwaway task with `bun src/cli.ts add`, check it with `list`, `run` and `logs`, then `remove` it.

## Conventions

- Commits, branches, pull requests and changelog entries follow [docs/style/git.md](docs/style/git.md). In short: [Conventional Commits](https://www.conventionalcommits.org), one logical change per commit, and a change someone using tloop would notice adds one line under `## Unreleased` in `apps/site/content/docs/changelog.mdx`.
- Text follows [docs/style/writing.md](docs/style/writing.md), code follows [docs/style/code.md](docs/style/code.md), and anything visible follows [docs/style/ui.md](docs/style/ui.md). `bash scripts/check-style.sh` checks the writing rules.
- Add or update tests for behavior changes.
- If a change touches a command, a flag, the dashboard or the files tloop writes, update the docs in `apps/site/content/docs` and `README.md` in the same PR.
- Don't put real names, phone numbers, emails or tokens in tests, fixtures or docs. Use placeholders that are plainly made up.

`AGENTS.md` has the full set of conventions.

## Security

Found a vulnerability? Don't open an issue or a pull request. Follow [SECURITY.md](SECURITY.md).

## Code of conduct

Taking part means following the [code of conduct](CODE_OF_CONDUCT.md).

## License

By contributing, you agree your work is released under the [MIT License](LICENSE).
