import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"
import { act, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createAgent } from "@ui-sdk/react/agent"
import { App } from "@/app"
import type { RunSummary, Task } from "@/lib/api"

const diskCheck: Task = {
  id: "k3x9qa",
  name: "disk-check",
  cmd: "df -h /",
  interval: "15m",
  enabled: true,
  createdAt: "2026-11-30T01:00:00.000Z",
  status: "running",
  runCount: 60,
  lastRun: { file: "20261130-093000.log", startedAt: "2026-11-30T09:30:00", status: "failed", exitCode: 1 },
  recent: ["ok", "ok", "failed"],
}

const pullNotes: Task = {
  ...diskCheck,
  id: "p7m2rd",
  name: "pull-notes",
  cmd: "git pull --ff-only",
  interval: "1h",
  hours: "9-21",
  runCount: 3,
  lastRun: { file: "20261130-090000.log", startedAt: "2026-11-30T09:00:00", status: "ok", exitCode: 0 },
  recent: ["ok", "skipped", "ok"],
}

function run(minute: number, status: RunSummary["status"] = "ok"): RunSummary {
  const mm = String(minute % 60).padStart(2, "0")
  const hh = String(8 + Math.floor(minute / 60)).padStart(2, "0")
  return { file: `20261130-${hh}${mm}00.log`, startedAt: `2026-11-30T${hh}:${mm}:00`, status, exitCode: status === "failed" ? 1 : status === "ok" ? 0 : null }
}

type Route = (url: URL, init: RequestInit | undefined) => { status?: number; body: unknown }

function mockApi(routes: Record<string, Route>) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), "http://127.0.0.1:4897")
    const key = `${init?.method ?? "GET"} ${url.pathname}`
    const route = routes[key]
    if (!route) return new Response(JSON.stringify({ error: `no route for ${key}` }), { status: 404 })
    const { status = 200, body } = route(url, init)
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })
  })
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

const META = { "GET /api/meta": () => ({ body: { version: "0.1.0" } }) }

function setWide(wide: boolean) {
  window.matchMedia = ((query: string) =>
    ({
      matches: wide && query.includes("min-width"),
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList) as typeof window.matchMedia
}

beforeAll(() => {
  // The virtual list sizes itself from its scroll container, which jsdom lays out at 0×0.
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => 800 })
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 400 })
})

beforeEach(() => {
  history.replaceState(null, "", "/")
  setWide(true)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("the task list", () => {
  test("shows each task with its schedule, history and last run", async () => {
    mockApi({ ...META, "GET /api/tasks": () => ({ body: { tasks: [diskCheck, pullNotes] } }) })
    render(<App />)

    const row = await screen.findByRole("button", { name: /disk-check/ })
    expect(within(row).getByText("15m")).toBeTruthy()
    expect(within(row).getByText("exit 1")).toBeTruthy()
    expect(within(row).getByRole("img", { name: "Last 3 runs: 2 ok, 1 failed, 0 skipped" })).toBeTruthy()
    expect(screen.getByText("1 failing")).toBeTruthy()
    expect(screen.getAllByText("2 tasks").length).toBeGreaterThan(0)
    expect(await screen.findByText("v0.1.0")).toBeTruthy()
  })

  test("searches name, command and ID, and says when nothing matches", async () => {
    const user = userEvent.setup()
    mockApi({ ...META, "GET /api/tasks": () => ({ body: { tasks: [diskCheck, pullNotes] } }) })
    render(<App />)
    await screen.findByRole("button", { name: /disk-check/ })

    await user.type(screen.getByRole("searchbox", { name: "Search tasks" }), "git pull")
    await waitFor(() => expect(screen.queryByRole("button", { name: /disk-check/ })).toBeNull())
    expect(screen.getByRole("button", { name: /pull-notes/ })).toBeTruthy()
    expect(new URLSearchParams(window.location.search).get("q")).toBe("git pull")

    await user.clear(screen.getByRole("searchbox", { name: "Search tasks" }))
    await user.type(screen.getByRole("searchbox", { name: "Search tasks" }), "nothing like this")
    expect(await screen.findByText("No tasks match “nothing like this”")).toBeTruthy()
    await user.click(screen.getAllByRole("button", { name: "Clear search" }).at(-1)!)
    expect(await screen.findByRole("button", { name: /disk-check/ })).toBeTruthy()
  })

  test("filters to the tasks whose last run failed", async () => {
    const user = userEvent.setup()
    mockApi({ ...META, "GET /api/tasks": () => ({ body: { tasks: [diskCheck, pullNotes] } }) })
    render(<App />)
    await screen.findByRole("button", { name: /pull-notes/ })

    await user.click(screen.getByRole("tab", { name: /Failing/ }))
    await waitFor(() => expect(screen.queryByRole("button", { name: /pull-notes/ })).toBeNull())
    expect(screen.getByRole("button", { name: /disk-check/ })).toBeTruthy()
  })

  test("renders only the rows on screen out of 1,000 tasks", async () => {
    const many = Array.from({ length: 1000 }, (_, i) => ({ ...pullNotes, id: `t${String(i).padStart(5, "0")}`, name: `task-${i}` }))
    mockApi({ ...META, "GET /api/tasks": () => ({ body: { tasks: many } }) })
    render(<App />)

    expect((await screen.findAllByText("1,000 tasks")).length).toBeGreaterThan(0)
    const rows = within(screen.getByRole("list", { name: "Task list" })).getAllByRole("listitem")
    expect(rows.length).toBeGreaterThan(5)
    expect(rows.length).toBeLessThan(40)
  })

  test("offers a new task and the matching tloop add command when there are none", async () => {
    mockApi({ ...META, "GET /api/tasks": () => ({ body: { tasks: [] } }) })
    render(<App />)

    expect(await screen.findByText("No tasks yet")).toBeTruthy()
    expect(screen.getByText((_, el) => el?.tagName === "CODE" && el.textContent === 'tloop add --name "disk-check" --cmd "df -h" --interval 1h')).toBeTruthy()
    expect(screen.getByRole("button", { name: "Copy command" })).toBeTruthy()
    // Nothing to search yet, so the empty state's New task is the only one.
    expect(screen.getAllByRole("button", { name: "New task" })).toHaveLength(1)
    expect(screen.queryByRole("searchbox")).toBeNull()
  })

  test("says to open the printed link when the API answers 401", async () => {
    mockApi({
      "GET /api/meta": () => ({ status: 401, body: { error: "open the link" } }),
      "GET /api/tasks": () => ({ status: 401, body: { error: "open the link `tloop dashboard` printed to sign in" } }),
    })
    render(<App />)

    expect(await screen.findByRole("heading", { name: "Open the link from your terminal" })).toBeTruthy()
    expect(screen.queryByRole("textbox")).toBeNull()
  })
})

describe("an agent", () => {
  test("reads the dashboard and searches it through the ui-sdk bridge", async () => {
    mockApi({ ...META, "GET /api/tasks": () => ({ body: { tasks: [diskCheck, pullNotes] } }) })
    render(<App />)
    await screen.findByRole("button", { name: /disk-check/ })

    const agent = createAgent()
    const labels = agent.snapshot().map((c) => ("label" in c ? c.label : undefined))
    expect(labels).toContain("Search tasks")
    expect(labels).toContain("Sort tasks")

    const result = await act(() => agent.act({ steps: [{ ref: "Search tasks", action: "setValue", args: ["git pull"] }] }))
    expect(result.ok).toBe(true)
    await waitFor(() => expect(screen.queryByRole("button", { name: /disk-check/ })).toBeNull())
    expect(new URLSearchParams(window.location.search).get("q")).toBe("git pull")
  })
})

describe("the open task", () => {
  test("keeps Run now focusable while stopped and says why it can't run", async () => {
    const user = userEvent.setup()
    history.replaceState(null, "", "/?task=k3x9qa")
    const trigger = vi.fn(() => ({ body: { ok: true } }))
    mockApi({
      ...META,
      "GET /api/tasks": () => ({ body: { tasks: [{ ...diskCheck, status: "stopped" }] } }),
      "GET /api/tasks/k3x9qa/runs": () => ({ body: { runs: [], next: null, counts: { all: 0, ok: 0, failed: 0, skipped: 0, running: 0 } } }),
      "POST /api/tasks/k3x9qa/trigger": trigger,
    })
    render(<App />)

    const runNow = await screen.findByRole("button", { name: "Run now" })
    expect(runNow.getAttribute("aria-disabled")).toBe("true")
    expect(runNow.hasAttribute("disabled")).toBe(false)
    expect(screen.getByText("Start the task to run it now")).toBeTruthy()
    await user.click(runNow)
    expect(trigger).not.toHaveBeenCalled()
  })
})

describe("Run now on a loaded task", () => {
  test("asks launchd to run it", async () => {
    const user = userEvent.setup()
    history.replaceState(null, "", "/?task=k3x9qa")
    const trigger = vi.fn(() => ({ body: { task: diskCheck } }))
    mockApi({
      ...META,
      "GET /api/tasks": () => ({ body: { tasks: [diskCheck] } }),
      "GET /api/tasks/k3x9qa/runs": () => ({ body: { runs: [], next: null, counts: { all: 0, ok: 0, failed: 0, skipped: 0, running: 0 } } }),
      "POST /api/tasks/k3x9qa/trigger": trigger,
    })
    render(<App />)

    const runNow = await screen.findByRole("button", { name: "Run now" })
    expect(runNow.hasAttribute("aria-disabled")).toBe(false)
    await user.click(runNow)
    await waitFor(() => expect(trigger).toHaveBeenCalledOnce())
    expect(await screen.findByText("Run started")).toBeTruthy()
  })
})

describe("a task's runs", () => {
  const all = Array.from({ length: 60 }, (_, i) => run(119 - i, i === 3 ? "failed" : "ok"))

  function runsRoute(url: URL) {
    const before = url.searchParams.get("before")
    const limit = Number(url.searchParams.get("limit"))
    const matching = all.filter((r) => !before || r.file < before)
    const runs = matching.slice(0, limit)
    return { body: { runs, next: matching.length > limit ? runs.at(-1)!.file : null, counts: { all: 60, ok: 59, failed: 1, skipped: 0, running: 0 } } }
  }

  test("loads older runs a page at a time", async () => {
    const user = userEvent.setup()
    history.replaceState(null, "", "/?task=k3x9qa")
    const fetchMock = mockApi({ ...META, "GET /api/tasks": () => ({ body: { tasks: [diskCheck] } }), "GET /api/tasks/k3x9qa/runs": runsRoute })
    render(<App />)

    const list = await screen.findByRole("list", { name: "Runs" })
    await waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(50))
    expect(screen.getByText("50 of 60 runs")).toBeTruthy()

    await user.click(screen.getByRole("button", { name: "Load 10 older" }))
    await waitFor(() => expect(within(screen.getByRole("list", { name: "Runs" })).getAllByRole("listitem")).toHaveLength(60))
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes(`before=${all[49]!.file}`))).toBe(true)
    expect(screen.queryByRole("button", { name: /older/ })).toBeNull()
  })

  test("says when a log was cut to its last 256 KB", async () => {
    const user = userEvent.setup()
    history.replaceState(null, "", "/?task=k3x9qa")
    mockApi({
      ...META,
      "GET /api/tasks": () => ({ body: { tasks: [diskCheck] } }),
      "GET /api/tasks/k3x9qa/runs": runsRoute,
      [`GET /api/tasks/k3x9qa/runs/${all[3]!.file}`]: () => ({ body: { file: all[3]!.file, content: "FAIL deploy\n", size: 6_291_456, truncated: true } }),
    })
    render(<App />)

    const list = await screen.findByRole("list", { name: "Runs" })
    await user.click((await within(list).findAllByRole("button"))[3]!)
    expect(await screen.findByText(/Showing the last 256 KB of 6.0 MB/)).toBeTruthy()
    expect(screen.getByRole("region", { name: /Log of the run/ })).toBeTruthy()

    await user.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByText(/Showing the last 256 KB/)).toBeNull())
  })
})

describe("on a phone", () => {
  test("opens a task as its own page, and Tasks goes back to the list", async () => {
    const user = userEvent.setup()
    setWide(false)
    mockApi({
      ...META,
      "GET /api/tasks": () => ({ body: { tasks: [diskCheck, pullNotes] } }),
      "GET /api/tasks/p7m2rd/runs": () => ({ body: { runs: [], next: null, counts: { all: 0, ok: 0, failed: 0, skipped: 0, running: 0 } } }),
    })
    render(<App />)

    await user.click(await screen.findByRole("button", { name: /pull-notes/ }))
    expect(await screen.findByRole("heading", { name: "pull-notes" })).toBeTruthy()
    expect(screen.queryByRole("searchbox")).toBeNull()
    expect(new URLSearchParams(window.location.search).get("task")).toBe("p7m2rd")

    await user.click(screen.getByRole("button", { name: "Tasks" }))
    expect(await screen.findByRole("searchbox", { name: "Search tasks" })).toBeTruthy()
  })
})

// The empty state's New task, once the list has loaded.
async function openNewTask(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByText("No tasks yet")
  await user.click(screen.getByRole("button", { name: "New task" }))
}

describe("the task form", () => {
  test("posts the new task as JSON", async () => {
    const user = userEvent.setup()
    const fetchMock = mockApi({
      ...META,
      "GET /api/tasks": () => ({ body: { tasks: [] } }),
      "POST /api/tasks": (_, init) => ({ status: 201, body: { task: { ...diskCheck, ...JSON.parse(String(init?.body)), runCount: 0, lastRun: null, recent: [] } } }),
      "GET /api/tasks/k3x9qa/runs": () => ({ body: { runs: [], next: null, counts: { all: 0, ok: 0, failed: 0, skipped: 0, running: 0 } } }),
    })
    render(<App />)

    await openNewTask(user)
    await user.type(await screen.findByRole("textbox", { name: "Name" }), "disk-check")
    await user.type(screen.getByRole("textbox", { name: "Command" }), "df -h /")
    await user.type(screen.getByRole("textbox", { name: "Folder (optional)" }), "~/notes")
    await user.click(screen.getByRole("button", { name: "Create task" }))

    await waitFor(() => expect(fetchMock.mock.calls.some(([, init]) => init?.method === "POST")).toBe(true))
    const [, init] = fetchMock.mock.calls.find(([, init]) => init?.method === "POST")!
    expect(new Headers(init?.headers).get("content-type")).toBe("application/json")
    expect(JSON.parse(String(init?.body))).toEqual({ name: "disk-check", cmd: "df -h /", interval: "15m", cwd: "~/notes" })
  })

  test("shows the server's message next to the field it's about", async () => {
    const user = userEvent.setup()
    mockApi({
      ...META,
      "GET /api/tasks": () => ({ body: { tasks: [] } }),
      "POST /api/tasks": () => ({ status: 400, body: { error: 'the folder "~/nope" doesn\'t exist' } }),
    })
    render(<App />)

    await openNewTask(user)
    await user.type(await screen.findByRole("textbox", { name: "Name" }), "pull")
    await user.type(screen.getByRole("textbox", { name: "Command" }), "git pull")
    const folder = screen.getByRole("textbox", { name: "Folder (optional)" })
    await user.type(folder, "~/nope")
    await user.click(screen.getByRole("button", { name: "Create task" }))

    expect(await screen.findByText('the folder "~/nope" doesn\'t exist')).toBeTruthy()
    expect(folder.getAttribute("aria-invalid")).toBe("true")
    expect(screen.getByRole("dialog")).toBeTruthy()
  })

  test("asks before throwing away edits, and Cancel closes without asking", async () => {
    const user = userEvent.setup()
    mockApi({ ...META, "GET /api/tasks": () => ({ body: { tasks: [] } }) })
    render(<App />)

    await openNewTask(user)
    await user.type(await screen.findByRole("textbox", { name: "Name" }), "half-done")
    await user.keyboard("{Escape}")
    expect(await screen.findByRole("alertdialog", { name: "Discard your changes?" })).toBeTruthy()

    await user.click(screen.getByRole("button", { name: "Keep editing" }))
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
    expect((screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement).value).toBe("half-done")

    await user.click(screen.getByRole("button", { name: "Cancel" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  test("asks for a name and a command before sending anything", async () => {
    const user = userEvent.setup()
    const fetchMock = mockApi({ ...META, "GET /api/tasks": () => ({ body: { tasks: [] } }) })
    render(<App />)

    await openNewTask(user)
    await user.click(await screen.findByRole("button", { name: "Create task" }))

    expect(await screen.findByText("Give the task a name.")).toBeTruthy()
    expect(screen.getByText("Enter the command to run.")).toBeTruthy()
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false)
  })
})
