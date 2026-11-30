import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { App } from "@/app"
import type { Task } from "@/lib/api"

const diskCheck: Task = {
  id: "k3x9qa",
  name: "disk-check",
  cmd: "df -h /",
  interval: "15m",
  enabled: true,
  createdAt: "2026-11-30T01:00:00.000Z",
  status: "running",
  runCount: 3,
  lastRun: { file: "20261130-093000.log", startedAt: "2026-11-30T09:30:00", status: "failed", exitCode: 1 },
}

type Route = (init: RequestInit | undefined) => { status?: number; body: unknown }

function mockApi(routes: Record<string, Route>) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const key = `${init?.method ?? "GET"} ${url.split("?")[0]}`
    const route = routes[key]
    if (!route) return new Response(JSON.stringify({ error: `no route for ${key}` }), { status: 404 })
    const { status = 200, body } = route(init)
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })
  })
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

beforeEach(() => {
  window.location.hash = ""
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("the task list", () => {
  test("shows each task with its status, schedule and last run", async () => {
    mockApi({
      "GET /api/meta": () => ({ body: { version: "0.1.0" } }),
      "GET /api/tasks": () => ({ body: { tasks: [{ ...diskCheck, hours: "9-21" }] } }),
    })
    render(<App />)

    const row = await screen.findByRole("button", { name: /disk-check/ })
    expect(within(row).getByText("df -h /")).toBeTruthy()
    expect(within(row).getByText("running")).toBeTruthy()
    expect(within(row).getByText("every 15m")).toBeTruthy()
    expect(within(row).getByText("9-21")).toBeTruthy()
    expect(within(row).getByText("exit 1")).toBeTruthy()
    expect(await screen.findByText("v0.1.0")).toBeTruthy()
  })

  test("offers a new task and the matching tloop add command when there are none", async () => {
    mockApi({
      "GET /api/meta": () => ({ body: { version: "0.1.0" } }),
      "GET /api/tasks": () => ({ body: { tasks: [] } }),
    })
    render(<App />)

    expect(await screen.findByText("No tasks yet")).toBeTruthy()
    expect(screen.getByText((_, el) => el?.tagName === "CODE" && el.textContent === 'tloop add --name "disk-check" --cmd "df -h" --interval 1h')).toBeTruthy()
    expect(screen.getAllByRole("button", { name: "New task" })).toHaveLength(2)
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

describe("the task form", () => {
  test("posts the new task as JSON", async () => {
    const user = userEvent.setup()
    const fetchMock = mockApi({
      "GET /api/meta": () => ({ body: { version: "0.1.0" } }),
      "GET /api/tasks": () => ({ body: { tasks: [] } }),
      "POST /api/tasks": (init) => ({ status: 201, body: { task: { ...diskCheck, ...JSON.parse(String(init?.body)), runCount: 0, lastRun: null } } }),
      "GET /api/tasks/k3x9qa/runs": () => ({ body: { runs: [] } }),
    })
    render(<App />)

    await user.click((await screen.findAllByRole("button", { name: "New task" }))[0]!)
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
      "GET /api/meta": () => ({ body: { version: "0.1.0" } }),
      "GET /api/tasks": () => ({ body: { tasks: [] } }),
      "POST /api/tasks": () => ({ status: 400, body: { error: 'the folder "~/nope" doesn\'t exist' } }),
    })
    render(<App />)

    await user.click((await screen.findAllByRole("button", { name: "New task" }))[0]!)
    await user.type(await screen.findByRole("textbox", { name: "Name" }), "pull")
    await user.type(screen.getByRole("textbox", { name: "Command" }), "git pull")
    const folder = screen.getByRole("textbox", { name: "Folder (optional)" })
    await user.type(folder, "~/nope")
    await user.click(screen.getByRole("button", { name: "Create task" }))

    expect(await screen.findByText('the folder "~/nope" doesn\'t exist')).toBeTruthy()
    expect(folder.getAttribute("aria-invalid")).toBe("true")
    expect(screen.getByRole("dialog")).toBeTruthy()
  })

  test("asks for a name and a command before sending anything", async () => {
    const user = userEvent.setup()
    const fetchMock = mockApi({
      "GET /api/meta": () => ({ body: { version: "0.1.0" } }),
      "GET /api/tasks": () => ({ body: { tasks: [] } }),
    })
    render(<App />)

    await user.click((await screen.findAllByRole("button", { name: "New task" }))[0]!)
    await user.click(await screen.findByRole("button", { name: "Create task" }))

    expect(await screen.findByText("Give the task a name.")).toBeTruthy()
    expect(screen.getByText("Enter the command to run.")).toBeTruthy()
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false)
  })
})
