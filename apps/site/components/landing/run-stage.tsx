"use client"

import { Button } from "@ui-sdk/react/button"
import { useRef, useState } from "react"
import { useLoopClock } from "@/lib/use-loop-clock"

const CHAR_MS = 50
const CMD_CHAR_MS = 22
export const CAPTIONS = [
  "Add a task with one command",
  "launchd runs it now, then every 15 minutes",
  "Each run writes its own log file",
]

export const COMMAND = 'tloop add --name disk-check --cmd "df -h /" --interval 15m'

// What `tloop add` prints (src/commands/add.ts). The id is a made-up sample of
// the six random characters generateId() returns.
export const TASK_ID = "k3x9qa"
const OUTPUT = [
  ["ID:", TASK_ID],
  ["Name:", "disk-check"],
  ["Interval:", "every 15min"],
  ["Cmd:", "df -h /"],
] as const

// One log file per run, named by the runner script as YYYYMMDD-HHMMSS.log.
export const RUNS = ["090000", "091500", "093000"] as const
const NEXT = ["09:15", "09:30", "09:45"]

export const T = (() => {
  const type = (s: string) => s.length * CHAR_MS
  const c0 = 0
  const c0End = c0 + type(CAPTIONS[0])
  const cmdStart = c0End + 150
  const cmdEnd = cmdStart + COMMAND.length * CMD_CHAR_MS
  const out = cmdEnd + 250
  const c1 = out + 600
  // RunAtLoad: launchd runs the task as soon as it's loaded.
  const run1 = c1 + 300
  const c1End = c1 + type(CAPTIONS[1])
  const run2 = c1End + 500
  const run3 = run2 + 1400
  const c2 = run3 + 500
  const c2End = c2 + type(CAPTIONS[2])
  const fade = c2End + 3000
  // The stage rewinds to its empty state while hidden, then fades back in.
  const hidden = fade + 320
  const end = hidden + 900
  return { c0, c0End, cmdStart, cmdEnd, out, c1, run1, c1End, run2, run3, c2, c2End, fade, hidden, end }
})()

export type Snap = {
  step: number
  chars: number
  cmdChars: number
  output: boolean
  runs: number
  fading: boolean
}

export function snapshot(t: number): Snap {
  if (t >= T.hidden) return { ...frame(0), fading: t < T.end - 300 }
  return frame(t)
}

function frame(t: number): Snap {
  const step = t >= T.c2 ? 2 : t >= T.c1 ? 1 : 0
  const startAt = [T.c0, T.c1, T.c2][step]
  const chars = Math.max(0, Math.min(CAPTIONS[step].length, Math.floor((t - startAt) / CHAR_MS)))
  const cmdChars = Math.max(0, Math.min(COMMAND.length, Math.floor((t - T.cmdStart) / CMD_CHAR_MS)))
  const runs = t >= T.run3 ? 3 : t >= T.run2 ? 2 : t >= T.run1 ? 1 : 0
  return { step, chars, cmdChars, output: t >= T.out, runs, fading: t >= T.fade }
}

const same = (a: Snap, b: Snap) => (Object.keys(a) as (keyof Snap)[]).every((k) => a[k] === b[k])

export function RunStage() {
  const ref = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  const { state: s, reduced } = useLoopClock(ref, T.end, snapshot, same, T.fade - 1, paused)
  const caption = reduced ? CAPTIONS[2] : CAPTIONS[s.step].slice(0, s.chars)

  return (
    <figure
      ref={ref}
      aria-label="One task on tloop: tloop add creates a task that runs df -h every 15 minutes, launchd runs it at once and then on the interval, and each run writes its own log file."
      className="stage enter relative mt-10 overflow-hidden rounded-2xl [--delay:360ms] [--dur:800ms] md:mt-14"
    >
      <div aria-hidden="true" className="stage-dots pointer-events-none absolute inset-0" />
      <Corners />
      {reduced ? null : (
        <Button
          aria-label={paused ? "Play demo" : "Pause demo"}
          onClick={() => setPaused((p) => !p)}
          className="absolute top-4 right-6 z-10 flex size-6 items-center justify-center rounded-full text-muted transition-[color,background-color,scale] duration-150 ease-[cubic-bezier(.25,.46,.45,.94)] hover:bg-white/[0.08] hover:text-fg active:scale-[0.97] motion-reduce:hidden md:top-10 md:right-10"
        >
          {paused ? <PlayGlyph /> : <PauseGlyph />}
        </Button>
      )}
      <div
        aria-hidden="true"
        data-fading={s.fading || undefined}
        className="relative flex flex-col gap-3 p-4 transition-opacity duration-300 ease-[cubic-bezier(.215,.61,.355,1)] data-[fading]:opacity-0 md:gap-6 md:p-10"
      >
        <div className="flex h-6 items-center gap-3 pr-8 font-mono text-[12px] text-muted">
          <span className="tabular-nums">0{reduced ? 3 : s.step + 1}/03</span>
          <span className="truncate text-fg-2">{caption}</span>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] items-center lg:grid-cols-[minmax(0,1.25fr)_48px_minmax(0,1fr)]">
          <Terminal s={s} />
          <Wire on={s.runs > 0} />
          <Logs s={s} />
        </div>
      </div>
      <figcaption className="sr-only">
        tloop add saves the task, writes a launchd job for it and loads it. launchd runs the command right away and then
        every 15 minutes, and each run gets its own log file with the output and the exit code.
      </figcaption>
    </figure>
  )
}

function Corners() {
  const c = "absolute size-3 border-line-3"
  return (
    <div aria-hidden="true" className="pointer-events-none">
      <span className={`${c} top-3 left-3 border-t border-l`} />
      <span className={`${c} top-3 right-3 border-t border-r`} />
      <span className={`${c} bottom-3 left-3 border-b border-l`} />
      <span className={`${c} right-3 bottom-3 border-r border-b`} />
    </div>
  )
}

function Terminal({ s }: { s: Snap }) {
  const typing = s.cmdChars < COMMAND.length
  return (
    <div className="rounded-xl border border-line bg-panel">
      <div className="flex h-10 items-center justify-between gap-3 border-b border-line px-4 font-mono text-[12px]">
        <span className="text-fg-2">Terminal</span>
        <span className="text-muted">zsh</span>
      </div>
      <pre className="min-h-[172px] px-4 py-3 font-mono text-[12px] leading-5 break-words whitespace-pre-wrap text-syn-text md:min-h-[190px] md:text-[13px] md:leading-[22px]">
        <span className="text-muted">$ </span>
        {COMMAND.slice(0, s.cmdChars)}
        {typing || !s.output ? <span className="ml-px inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-fg-2/70" /> : null}
        {s.output ? (
          <span className="block pt-2">
            <span className="block">
              <span className="text-ok">✓</span> Task added and started
            </span>
            {OUTPUT.map(([key, value]) => (
              <span key={key} className="block">
                {"  "}
                <span className="text-muted">{key.padEnd(10)}</span>
                {value}
              </span>
            ))}
          </span>
        ) : null}
      </pre>
    </div>
  )
}

function Wire({ on }: { on: boolean }) {
  return (
    <div className="relative mx-auto h-6 w-px lg:h-px lg:w-full">
      <div className="absolute inset-0 bg-line" />
      <span className="wire-track" data-on={on || undefined}>
        <span className="absolute top-0 left-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent lg:top-1/2 lg:left-0" />
      </span>
    </div>
  )
}

function Logs({ s }: { s: Snap }) {
  const loaded = s.runs > 0
  return (
    <div data-on={loaded || undefined} className="group rounded-xl border border-line bg-panel transition-colors duration-300 data-[on]:border-line-3">
      <div className="flex h-10 items-center justify-between gap-3 border-b border-line px-4 font-mono text-[12px]">
        <span className="flex min-w-0 items-center gap-2 text-fg-2">
          <span className="size-2 shrink-0 rounded-full bg-line-3 transition-colors duration-300 group-data-[on]:bg-ok" />
          <span className="truncate">launchd</span>
        </span>
        <span className="shrink-0 text-muted tabular-nums">{loaded ? `next run ${NEXT[s.runs - 1]}` : "not loaded"}</span>
      </div>
      <ul className="flex min-h-[90px] flex-col gap-1.5 px-4 py-3 font-mono text-[12px]">
        {RUNS.map((time, i) => (
          <li
            key={time}
            data-on={i < s.runs || undefined}
            className="flex translate-y-1 items-center gap-3 opacity-0 transition-[opacity,translate] duration-300 ease-[cubic-bezier(.215,.61,.355,1)] data-[on]:translate-y-0 data-[on]:opacity-100"
          >
            <span className="min-w-0 truncate text-fg-2">20261130-{time}.log</span>
            <span className="ml-auto shrink-0 text-ok">exit 0</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 font-mono text-[11px] text-muted">
        <span className="min-w-0 truncate">~/.tloop/logs/{TASK_ID}/</span>
        <span className="shrink-0 tabular-nums">
          {s.runs} {s.runs === 1 ? "run" : "runs"}
        </span>
      </div>
    </div>
  )
}

function PauseGlyph() {
  return (
    <svg viewBox="0 0 256 256" className="size-3" fill="currentColor" aria-hidden="true">
      <path d="M216 48v160a16 16 0 0 1-16 16h-40a16 16 0 0 1-16-16V48a16 16 0 0 1 16-16h40a16 16 0 0 1 16 16zM96 32H56a16 16 0 0 0-16 16v160a16 16 0 0 0 16 16h40a16 16 0 0 0 16-16V48a16 16 0 0 0-16-16z" />
    </svg>
  )
}

function PlayGlyph() {
  return (
    <svg viewBox="0 0 256 256" className="size-3" fill="currentColor" aria-hidden="true">
      <path d="M240 128a15.74 15.74 0 0 1-7.6 13.51L88.32 229.65a16 16 0 0 1-16.2.3A15.86 15.86 0 0 1 64 216.13V39.87a15.86 15.86 0 0 1 8.12-13.82 16 16 0 0 1 16.2.3l144.08 88.14A15.74 15.74 0 0 1 240 128z" />
    </svg>
  )
}
