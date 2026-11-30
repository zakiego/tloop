# tloop site design

Where the design rules live:

- `docs/style/ui.md`: the look this site shares with the maintainer's other projects (tokens, type, header, footer, buttons, the landing page's section order).
- `docs/site-contract.md`: what is specific to this product's landing page and docs.
- `PRODUCT.md`: who it's for and the facts the UI must not contradict.

This file records design calls about tloop as they're made. A rule that would hold for any project doesn't belong here.

## Decisions

- 2026-11-30, mark and accent (agent's pick). The mark is a cyan `#5ccfe6` loop arrow around a shell prompt, on the dark plate the siblings use: a command that comes back. Cyan is the accent everywhere, so no sibling's color repeats (tukang is amber). The same shape is drawn in `components/tloop-mark.tsx`, `app/icon.svg`, the social cards and `favicon.ico`.
- 2026-11-30, landing hero (agent's pick). The hero shows one task from the command to its third run: `tloop add` typed in a terminal with its real output, then launchd loading the job and three log files arriving 15 minutes apart with their exit codes. The output is what `src/commands/add.ts` prints, and the file names follow the runner's `YYYYMMDD-HHMMSS.log`, so the demo can't drift from the product.
- 2026-11-30, landing frame. The header, footer, credit line and closing pills come from `docs/style/ui.md`, for parity with the maintainer's other sites. The headline, hero visual, mark and the three middle sections are tloop's own.
- 2026-11-30, the name. "tloop" stays lowercase everywhere, at the start of a sentence and in titles too, because it's the command people type.
- 2026-11-30, docs diagrams. Drawn with `components/docs/diagrams.tsx` (an icon on each box, one column so nothing scrolls sideways at 390px), not ASCII. The README uses the same steps as an SVG in `docs/diagrams/architecture.svg`.
- 2026-12-01, dashboard look. The dashboard takes its structure from the Cloudflare dashboard, the maintainer's reference for app screens: runs, logs and details sit in raised cards with a darker header strip, the runs table has column headers, buttons are 8px rectangles whose hover changes at once, and status color lives in the icon while the word stays neutral.
- 2026-12-01, dashboard palette (maintainer's pick, after "I dont like the color" about the cyan, blue-gray and bright green version). Variants: 1 Cloudflare neutral (pure grays, blue accent, the reference's status colors), 2 Linear graphite (the old darks, a sparing indigo accent, softer green), 3 color only on trouble (all gray, ok runs as gray ticks, red for failed and amber for skipped, a near-white accent). Kept 3. Cyan stays on the tloop mark and the public site.
