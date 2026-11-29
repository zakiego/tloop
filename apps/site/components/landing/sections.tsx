import { Button } from "@ui-sdk/react/button"

const STEPS = [
  { title: "Add a task", body: "Give it a name, a shell command and an interval.", href: "/docs/commands" },
  { title: "launchd loads it", body: "It runs once right away, then on the interval.", href: "/docs/how-it-works" },
  { title: "Every run is logged", body: "The output and the exit code go to one file per run.", href: "/docs/logs" },
  { title: "Stop or remove it", body: "Pause a task, or delete it along with its launchd job.", href: "/docs/commands" },
]

const SCHEDULE_EXAMPLE = [
  ["--name", "pull-notes"],
  ["--cmd", '"git pull --ff-only"'],
  ["--cwd", "~/notes"],
  ["--interval", "1h"],
  ["--hours", "9-21"],
] as const

const SCHEDULE_RULES = [
  ["--interval 30s", "Every 30 seconds"],
  ["--interval 15m", "Every 15 minutes"],
  ["--interval 1d", "Once a day, counted from when it loads"],
  ["--hours 9-21", "Only from 09:00 to 20:59"],
] as const

const FILES = [
  { path: "~/.tloop/config.json", body: "Every task: its command, interval, hours and whether it’s on.", href: "/docs/how-it-works" },
  {
    path: "~/Library/LaunchAgents/com.tloop.task.<id>.plist",
    body: "The launchd job, with your PATH, HOME and SHELL from when you added it.",
    href: "/docs/how-it-works",
  },
  { path: "~/.tloop/logs/<id>/", body: "One log file per run, with the output and the exit code.", href: "/docs/logs" },
]

function SectionHead({ id, title, children }: { id?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-8">
      <h2
        id={id}
        className="scroll-mt-24 text-[28px] leading-8 font-[510] tracking-[-0.022em] text-balance md:text-[48px] md:leading-[48px]"
      >
        {title}
      </h2>
      {children ? (
        <p className="max-w-[520px] text-[15px] leading-6 text-muted md:pt-2 md:text-[17px] md:leading-[27px]">
          {children}
        </p>
      ) : null}
    </div>
  )
}

const DOC_LINK =
  "text-fg underline decoration-faint underline-offset-[0.2em] transition-[text-decoration-color] duration-250 hover:decoration-fg"

export function HowItRuns() {
  return (
    <section aria-labelledby="how-it-runs" className="border-t border-white/[0.08]">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-24 md:py-32">
        <SectionHead id="how-it-runs" title="One command, then launchd takes over">
          tloop writes the launchd job for you, so you never edit a plist file by hand. Your tasks keep running after a
          restart.
        </SectionHead>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.06] sm:grid-cols-2 md:mt-20 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li key={step.title} className="bg-ink">
              <a href={step.href} className="group flex h-full flex-col gap-2 p-5 transition-colors duration-150 hover:bg-panel">
                <span className="font-mono text-[12px] text-muted tabular-nums">0{i + 1}</span>
                <span className="text-[15px] font-[510] text-fg">{step.title}</span>
                <span className="text-[14px] leading-[22px] text-muted">{step.body}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function Schedules() {
  return (
    <section aria-labelledby="schedules" className="border-t border-white/[0.08]">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-24 md:py-32">
        <SectionHead id="schedules" title="Pick how often, and when">
          An interval sets the gap between runs. Hours keep a task inside a window each day.{" "}
          <a href="/docs/schedules" className={DOC_LINK}>
            How schedules work →
          </a>
        </SectionHead>
        <div className="mt-12 grid gap-10 md:mt-20 lg:grid-cols-2 lg:gap-16">
          <pre className="min-w-0 self-start rounded-lg border border-white/5 bg-code px-4 py-4 font-mono text-[13px] leading-[21px] break-words whitespace-pre-wrap text-syn-text">
            <span className="block">
              <span className="text-syn-fn">tloop</span> add
            </span>
            {SCHEDULE_EXAMPLE.map(([flag, value]) => (
              <span key={flag} className="block">
                {"  "}
                <span className="text-syn-type">{flag}</span> <span className="text-syn-str">{value}</span>
              </span>
            ))}
          </pre>
          <ul className="text-[15px] leading-6">
            {SCHEDULE_RULES.map(([flag, meaning]) => (
              <li key={flag} className="grid gap-1 border-t border-white/[0.06] py-4 last:border-b md:grid-cols-2 md:gap-8">
                <span className="font-mono text-[13px] text-fg">{flag}</span>
                <span className="text-muted">{meaning}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export function Files() {
  return (
    <section aria-labelledby="files" className="border-t border-white/[0.08]">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-24 md:py-32">
        <SectionHead id="files" title="Plain files you can read">
          Everything tloop knows sits in a few files, so you can check or undo any of it by hand.
        </SectionHead>
        <ul className="mt-12 grid gap-4 md:mt-20 lg:grid-cols-3">
          {FILES.map((file) => (
            <li key={file.path} className="min-w-0">
              <a
                href={file.href}
                className="flex h-full flex-col gap-3 rounded-xl border border-white/[0.06] bg-panel p-5 transition-colors duration-150 hover:border-white/[0.12]"
              >
                <span className="font-mono text-[13px] break-all text-fg-2">{file.path}</span>
                <span className="text-[14px] leading-[22px] text-muted">{file.body}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function Closing() {
  return (
    <section aria-labelledby="closing" className="border-t border-white/[0.08]">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center px-4 py-28 text-center sm:px-6 lg:px-8 md:py-40">
        <h2
          id="closing"
          className="text-[clamp(2rem,1.2rem+3.6vw,4rem)] leading-[1.08] font-[510] tracking-[-0.022em] text-balance"
        >
          Your Mac already has a scheduler
        </h2>
        <p className="mt-4 text-[15px] leading-6 text-muted md:text-[17px]">
          tloop gives it a short command line, so a recurring job takes one line to set up.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button
            render={<a href="/docs" />}
            className="inline-flex h-11 items-center rounded-full bg-invert px-5 text-base font-[510] text-ink transition-[background-color,scale] duration-150 ease-[cubic-bezier(.25,.46,.45,.94)] hover:bg-white active:scale-[0.97]"
          >
            Read the docs
          </Button>
          <Button
            render={<a href="/docs#quick-start" />}
            className="inline-flex h-11 items-center rounded-full px-5 text-base font-[510] text-fg shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)] transition-[background-color,scale] duration-150 ease-[cubic-bezier(.25,.46,.45,.94)] hover:bg-white/[0.08] active:scale-[0.97]"
          >
            Install from source
          </Button>
        </div>
      </div>
    </section>
  )
}
