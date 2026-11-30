import { beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { SESSION_COOKIE, createHandler } from "./server.ts";
import { diskAssets, embeddedAssets, useEmbeddedAssets, type StaticAssets } from "./assets.ts";
import { createTask } from "../tasks.ts";
import { finishedRun, resetHome, writeRun } from "../test-helpers.ts";

const PORT = 4897;
const TOKEN = "test-token-not-secret";
const BASE = `http://127.0.0.1:${PORT}`;
const SIGNED_IN = { cookie: `${SESSION_COOKIE}=${TOKEN}` };
const FROM_DASHBOARD = { ...SIGNED_IN, origin: BASE, "content-type": "application/json" };

function handler(assets: StaticAssets | null = null) {
  return createHandler({ token: TOKEN, version: "0.0.0", assets, port: () => PORT });
}

function call(path: string, init: { method?: string; headers?: Record<string, string>; body?: unknown; host?: string } = {}) {
  const headers = { host: init.host ?? `127.0.0.1:${PORT}`, ...init.headers };
  const body = init.body === undefined ? undefined : typeof init.body === "string" ? init.body : JSON.stringify(init.body);
  return handler()(new Request(`${BASE}${path}`, { method: init.method ?? "GET", headers, body }));
}

beforeEach(() => {
  resetHome();
});

describe("who gets in", () => {
  test("answers only on 127.0.0.1 and localhost on its own port", async () => {
    expect((await call("/api/tasks", { host: "evil.example:4897", headers: SIGNED_IN })).status).toBe(421);
    expect((await call("/api/tasks", { host: "127.0.0.1:1234", headers: SIGNED_IN })).status).toBe(421);
    expect((await call("/api/tasks", { host: `localhost:${PORT}`, headers: SIGNED_IN })).status).toBe(200);
  });

  test("trades the link's token for an HttpOnly, SameSite=Strict cookie", async () => {
    const res = await call(`/?token=${TOKEN}`);
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/");
    expect(res.headers.get("set-cookie")).toBe(`${SESSION_COOKIE}=${TOKEN}; HttpOnly; SameSite=Strict; Path=/`);
  });

  test("refuses a wrong token, and the API without the cookie", async () => {
    expect((await call("/?token=old-token")).status).toBe(401);
    expect((await call("/api/tasks")).status).toBe(401);
    expect((await call("/api/tasks", { headers: { cookie: `${SESSION_COOKIE}=nope` } })).status).toBe(401);
  });

  test("changes need our own Origin and a JSON body", async () => {
    const body = { name: "x", cmd: "df", interval: "1h" };
    expect((await call("/api/tasks", { method: "POST", headers: { ...SIGNED_IN, "content-type": "application/json" }, body })).status).toBe(403);
    expect((await call("/api/tasks", { method: "POST", headers: { ...FROM_DASHBOARD, origin: "https://evil.example" }, body })).status).toBe(403);
    expect((await call("/api/tasks", { method: "POST", headers: { ...FROM_DASHBOARD, "content-type": "text/plain" }, body })).status).toBe(400);
    expect((await call("/api/tasks", { method: "POST", headers: FROM_DASHBOARD, body })).status).toBe(201);
  });

  test("sends the security headers on every response", async () => {
    const res = await call("/api/tasks", { headers: SIGNED_IN });
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});

describe("the API", () => {
  test("creates, edits, stops, starts and deletes a task", async () => {
    const created = await call("/api/tasks", { method: "POST", headers: FROM_DASHBOARD, body: { name: "disk-check", cmd: "df -h", interval: "15m", hours: "" } });
    const { task } = (await created.json()) as { task: { id: string; status: string; hours?: string } };
    expect(task).toMatchObject({ status: "running" });
    expect(task.hours).toBeUndefined();

    const edited = await call(`/api/tasks/${task.id}`, { method: "PATCH", headers: FROM_DASHBOARD, body: { interval: "1h", hours: "9-17" } });
    expect(((await edited.json()) as { task: object }).task).toMatchObject({ interval: "1h", hours: "9-17" });

    const cleared = await call(`/api/tasks/${task.id}`, { method: "PATCH", headers: FROM_DASHBOARD, body: { hours: null } });
    expect(((await cleared.json()) as { task: { hours?: string } }).task.hours).toBeUndefined();

    const stopped = await call(`/api/tasks/${task.id}/stop`, { method: "POST", headers: FROM_DASHBOARD });
    expect(((await stopped.json()) as { task: object }).task).toMatchObject({ status: "disabled" });
    expect((await call(`/api/tasks/${task.id}/trigger`, { method: "POST", headers: FROM_DASHBOARD })).status).toBe(409);

    await call(`/api/tasks/${task.id}/start`, { method: "POST", headers: FROM_DASHBOARD });
    expect((await call(`/api/tasks/${task.id}/trigger`, { method: "POST", headers: FROM_DASHBOARD })).status).toBe(200);

    expect((await call(`/api/tasks/${task.id}`, { method: "DELETE", headers: FROM_DASHBOARD })).status).toBe(200);
    expect(((await (await call("/api/tasks", { headers: SIGNED_IN })).json()) as { tasks: unknown[] }).tasks).toHaveLength(0);
  });

  test("turns validation problems into 400s with a readable message", async () => {
    const res = await call("/api/tasks", { method: "POST", headers: FROM_DASHBOARD, body: { name: "x", cmd: "df", interval: "soon" } });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toContain('Invalid interval: "soon"');
    expect((await call("/api/tasks/nope00", { headers: SIGNED_IN })).status).toBe(404);
  });

  test("lists runs and reads one, but nothing outside the log folder", async () => {
    const task = createTask({ name: "x", cmd: "df", interval: "15m" });
    writeRun(task.id, "20261130-090000.log", finishedRun("a", 0, "Filesystem Size"));

    const runs = (await (await call(`/api/tasks/${task.id}/runs`, { headers: SIGNED_IN })).json()) as { runs: { file: string }[] };
    expect(runs.runs.map((r) => r.file)).toEqual(["20261130-090000.log"]);

    const run = (await (await call(`/api/tasks/${task.id}/runs/20261130-090000.log`, { headers: SIGNED_IN })).json()) as { content: string };
    expect(run.content).toContain("Filesystem Size");

    expect((await call(`/api/tasks/${task.id}/runs/..%2F..%2Fconfig.json`, { headers: SIGNED_IN })).status).toBe(400);

    const failed = (await (await call(`/api/tasks/${task.id}/runs?status=failed`, { headers: SIGNED_IN })).json()) as { runs: unknown[]; counts: { all: number } };
    expect(failed).toMatchObject({ runs: [], counts: { all: 1 } });
    expect((await call(`/api/tasks/${task.id}/runs?status=broken`, { headers: SIGNED_IN })).status).toBe(400);
  });
});

describe("the app", () => {
  test("says how to build it when it isn't built", async () => {
    const res = await call("/");
    expect(res.status).toBe(503);
    expect(await res.text()).toContain("pnpm build:dashboard");
  });

  test("serves the build, falls back to index.html for pages, and never leaves the folder", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tloop-app-"));
    mkdirSync(join(dir, "assets"));
    writeFileSync(join(dir, "index.html"), "<!doctype html><title>tloop</title>");
    writeFileSync(join(dir, "assets", "app.js"), "console.log(1)");
    const serve = (path: string) => handler(diskAssets(dir))(new Request(`${BASE}${path}`, { headers: { host: `127.0.0.1:${PORT}` } }));

    expect((await serve("/assets/app.js")).headers.get("cache-control")).toContain("immutable");
    expect(await (await serve("/tasks/abc123")).text()).toContain("<title>tloop</title>");
    expect((await serve("/assets/missing.js")).status).toBe(404);
    expect(await (await serve("/%2e%2e/%2e%2e/etc/passwd")).text()).toContain("<title>tloop</title>");
  });

  test("a folder without index.html counts as not built", () => {
    expect(diskAssets(mkdtempSync(join(tmpdir(), "tloop-app-")))).toBeNull();
  });

  test("serves the files built into the binary", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tloop-bunfs-"));
    writeFileSync(join(dir, "index-a1b2.html"), "<!doctype html><title>embedded</title>");
    writeFileSync(join(dir, "app-c3d4.js"), "console.log(2)");
    expect(embeddedAssets()).toBeNull();
    useEmbeddedAssets({ "/index.html": join(dir, "index-a1b2.html"), "/assets/app.js": join(dir, "app-c3d4.js") });
    const serve = (path: string) => handler(embeddedAssets())(new Request(`${BASE}${path}`, { headers: { host: `127.0.0.1:${PORT}` } }));

    const script = await serve("/assets/app.js");
    expect(script.headers.get("content-type")).toContain("text/javascript");
    expect(await script.text()).toBe("console.log(2)");
    expect(await (await serve("/tasks/abc123")).text()).toContain("<title>embedded</title>");
    expect((await serve("/assets/missing.js")).status).toBe(404);
  });
});
