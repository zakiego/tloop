import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { createAgent } from "@ui-sdk/react/agent"
import { expect, test } from "vitest"
import Home from "@/app/(home)/page"
import { CAPTIONS, COMMAND, RUNS, RunStage, T, TASK_ID, snapshot } from "@/components/landing/run-stage"
import { media } from "./setup"

const SECTIONS = ["One command, then launchd takes over", "Pick how often, and when", "Plain files you can read", "Your Mac already has a scheduler"]

test("an agent can find every control by name", () => {
  const agent = createAgent()
  render(<Home />)

  const components = agent.snapshot().filter((entry) => !entry.offPage && entry.component !== "more")
  expect(components.length).toBeGreaterThan(0)
  for (const entry of components) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy()
  }
})

test("the page has one h1 and every section is named", () => {
  render(<Home />)
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1)
  for (const name of SECTIONS) {
    expect(screen.getByRole("region", { name })).toBeTruthy()
  }
})

test("the header and footer link to the docs, the changelog and GitHub", () => {
  render(<Home />)
  const header = within(screen.getByRole("navigation", { name: "Main" }))
  expect(header.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/docs", "https://github.com/zakiego/tloop"])

  const footer = within(screen.getByRole("contentinfo"))
  expect(footer.getByText("tloop.zakiego.com")).toBeTruthy()
  expect(footer.getByRole("link", { name: "Zakiego" }).getAttribute("href")).toBe("https://zakiego.com")
  const nav = within(footer.getByRole("navigation", { name: "Footer" }))
  expect(nav.getAllByRole("link").map((a) => a.textContent)).toEqual(["Docs", "Changelog", "GitHub ↗"])
})

test("every card in the middle sections links to the docs", () => {
  render(<Home />)
  for (const name of SECTIONS.slice(0, 3)) {
    const links = within(screen.getByRole("region", { name })).getAllByRole("link")
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) expect(link.getAttribute("href")).toMatch(/^\/docs\//)
  }
})

test("the closing section offers the docs and the install steps", () => {
  render(<Home />)
  const closing = within(screen.getByRole("region", { name: SECTIONS[3] }))
  expect(closing.getAllByRole("link").map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
    ["Read the docs", "/docs"],
    ["Install from source", "/docs#quick-start"],
  ])
})

test("copy has no em dashes and no trailing period on headings", () => {
  const { container } = render(<Home />)
  expect(container.textContent).not.toContain("\u2014")
  for (const heading of screen.getAllByRole("heading")) {
    expect(heading.textContent?.trim().endsWith(".")).toBe(false)
  }
})

test("the demo starts with an empty terminal and no runs", () => {
  expect(snapshot(0)).toMatchObject({ step: 0, chars: 0, cmdChars: 0, output: false, runs: 0, fading: false })
})

test("the command is typed in full before tloop answers", () => {
  expect(snapshot(T.cmdEnd).cmdChars).toBe(COMMAND.length)
  expect(snapshot(T.cmdEnd).output).toBe(false)
  expect(snapshot(T.out).output).toBe(true)
})

test("launchd runs the task at load, then on each interval", () => {
  expect(snapshot(T.out).runs).toBe(0)
  expect([T.run1, T.run2, T.run3].map((t) => snapshot(t).runs)).toEqual([1, 2, 3])
  expect(RUNS).toHaveLength(3)
})

test("the stage rewinds to empty while hidden, then fades back in", () => {
  expect(snapshot(T.hidden)).toMatchObject({ runs: 0, output: false, fading: true })
  expect(snapshot(T.end - 1)).toMatchObject({ runs: 0, output: false, fading: false })
})

test("reduced motion shows the finished demo with no pause button", () => {
  media.reduced = true
  const { container } = render(<RunStage />)
  expect(screen.queryByRole("button", { name: /demo/i })).toBeNull()
  expect(container.textContent).toContain(CAPTIONS[2])
  expect(container.textContent).toContain(COMMAND)
  expect(container.textContent).toContain(TASK_ID)
  expect(container.textContent).toContain("3 runs")
  expect(container.querySelector("[data-fading]")).toBeNull()
})

test("the demo can be paused and played again", () => {
  render(<RunStage />)
  act(() => fireEvent.click(screen.getByRole("button", { name: "Pause demo" })))
  expect(screen.getByRole("button", { name: "Play demo" })).toBeTruthy()
  act(() => fireEvent.click(screen.getByRole("button", { name: "Play demo" })))
  expect(screen.getByRole("button", { name: "Pause demo" })).toBeTruthy()
})
