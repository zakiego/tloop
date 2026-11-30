// The local web dashboard: a JSON API over src/tasks.ts plus the built app in
// apps/dashboard/dist. It can create commands that run as the user, so every
// request goes through three checks before it reaches a task:
//
//   1. Host is 127.0.0.1 or localhost on our port, so a page on another site
//      can't reach us by pointing its own domain at 127.0.0.1 (DNS rebinding).
//   2. /api needs the session cookie. The cookie holds the token printed by
//      `tloop dashboard`, is HttpOnly and SameSite=Strict, and a new token is
//      made on every start.
//   3. Anything that changes state needs an Origin header that matches our own
//      address and a JSON body, so a form on another site can't post to us.
import { existsSync, readFileSync, statSync } from "fs";
import { extname, join, normalize, sep } from "path";
import { timingSafeEqual } from "crypto";
import {
  TaskError,
  createTask,
  deleteTask,
  editTask,
  listRuns,
  listTasks,
  readRun,
  requireTask,
  startTask,
  stopTask,
  triggerTaskNow,
  viewTask,
  type RunStatus,
  type TaskChanges,
  type TaskInput,
} from "../tasks.ts";

const RUN_STATUSES: RunStatus[] = ["ok", "failed", "skipped", "running"];

export const SESSION_COOKIE = "tloop_session";

export interface DashboardOptions {
  token: string;
  version: string;
  /** The built app, or null when it hasn't been built. */
  staticDir: string | null;
  /** The port the server listens on, read per request since it can be picked at random. */
  port: () => number;
  /** Extra origins allowed to change state, for the Vite dev server. */
  extraOrigins?: string[];
}

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".json": "application/json",
};

function respond(
  body: string | Uint8Array | null,
  init: { status?: number; headers?: Record<string, string> } = {},
): Response {
  return new Response(body, { status: init.status ?? 200, headers: { ...SECURITY_HEADERS, ...init.headers } });
}

function json(data: unknown, status = 200): Response {
  return respond(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function problem(message: string, status: number): Response {
  return json({ error: message }, status);
}

const ERROR_STATUS: Record<TaskError["code"], number> = {
  invalid: 400,
  not_found: 404,
  not_loaded: 409,
  launchd: 502,
};

function sameToken(given: string | null | undefined, token: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

function cookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

async function readBody<T>(req: Request): Promise<T> {
  if (!(req.headers.get("content-type") ?? "").startsWith("application/json")) {
    throw new TaskError("send the body as application/json");
  }
  try {
    return (await req.json()) as T;
  } catch {
    throw new TaskError("the body isn't valid JSON");
  }
}

function pickString(value: unknown, field: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") throw new TaskError(`${field} has to be a string`);
  return value;
}

function taskInput(body: Record<string, unknown>): TaskInput {
  return {
    name: pickString(body.name, "name") ?? "",
    cmd: pickString(body.cmd, "cmd") ?? "",
    interval: pickString(body.interval, "interval") ?? "",
    cwd: pickString(body.cwd, "cwd") || undefined,
    hours: pickString(body.hours, "hours") || undefined,
  };
}

function taskChanges(body: Record<string, unknown>): TaskChanges {
  const changes: TaskChanges = {
    name: pickString(body.name, "name"),
    cmd: pickString(body.cmd, "cmd"),
    interval: pickString(body.interval, "interval"),
  };
  // An empty string or null clears cwd and hours, so the form can remove them.
  for (const field of ["cwd", "hours"] as const) {
    const value = body[field];
    if (value === null || value === "") changes[field] = null;
    else changes[field] = pickString(value, field);
  }
  return changes;
}

async function api(req: Request, path: string, opts: DashboardOptions): Promise<Response> {
  const method = req.method;
  const parts = path.split("/").filter(Boolean).slice(1); // drop "api"

  if (parts[0] === "meta" && parts.length === 1 && method === "GET") {
    return json({ version: opts.version });
  }
  if (parts[0] !== "tasks") return problem("not found", 404);

  const [, id, action, file] = parts;

  if (!id) {
    if (method === "GET") return json({ tasks: listTasks() });
    if (method === "POST") {
      const task = createTask(taskInput(await readBody<Record<string, unknown>>(req)));
      return json({ task: viewTask(task) }, 201);
    }
    return problem("method not allowed", 405);
  }

  if (!action) {
    if (method === "GET") return json({ task: viewTask(requireTask(id)) });
    if (method === "PATCH") {
      const task = editTask(id, taskChanges(await readBody<Record<string, unknown>>(req)));
      return json({ task: viewTask(task) });
    }
    if (method === "DELETE") {
      deleteTask(id);
      return json({ deleted: id });
    }
    return problem("method not allowed", 405);
  }

  if (action === "runs" && method === "GET") {
    if (file) return json({ file, ...readRun(id, file) });
    const params = new URL(req.url).searchParams;
    const limit = Math.min(Math.max(Number(params.get("limit") ?? 50) || 50, 1), 500);
    const status = params.get("status");
    if (status !== null && !RUN_STATUSES.includes(status as RunStatus)) throw new TaskError(`status has to be one of ${RUN_STATUSES.join(", ")}`);
    return json(listRuns(id, { limit, before: params.get("before") ?? undefined, status: (status as RunStatus) ?? undefined }));
  }

  if (method === "POST" && !file) {
    if (action === "start") return json({ task: viewTask(startTask(id)) });
    if (action === "stop") return json({ task: viewTask(stopTask(id)) });
    if (action === "trigger") return json({ task: viewTask(triggerTaskNow(id)) });
  }
  return problem("not found", 404);
}

function serveStatic(path: string, staticDir: string | null): Response {
  if (!staticDir) {
    return respond("The dashboard app isn't built. Run `pnpm build:dashboard` in the tloop checkout, then start `tloop dashboard` again.\n", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return respond("bad path", { status: 400 });
  }
  const rel = normalize(decoded);
  const file = join(staticDir, rel);
  if (file.startsWith(staticDir + sep) && existsSync(file) && statSync(file).isFile()) {
    const immutable = rel.startsWith("/assets/");
    return respond(readFileSync(file), {
      headers: {
        "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
        "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "no-cache",
      },
    });
  }
  if (rel.startsWith("/assets/")) return respond("not found", { status: 404 });
  // Any other path is a page in the app.
  return respond(readFileSync(join(staticDir, "index.html")), {
    headers: { "Content-Type": TYPES[".html"]!, "Cache-Control": "no-cache" },
  });
}

export function createHandler(opts: DashboardOptions): (req: Request) => Promise<Response> {
  return async (req) => {
    const url = new URL(req.url);
    const port = opts.port();
    const host = req.headers.get("host") ?? "";
    if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`) {
      return respond("tloop dashboard only answers on 127.0.0.1 and localhost.\n", { status: 421 });
    }

    // The link `tloop dashboard` prints carries the token once. Trade it for
    // the cookie and drop it from the address bar.
    const given = url.searchParams.get("token");
    if (given !== null) {
      if (!sameToken(given, opts.token)) {
        return respond("That link is from an older run. Copy the new one `tloop dashboard` printed.\n", { status: 401 });
      }
      url.searchParams.delete("token");
      return respond(null, {
        status: 303,
        headers: {
          Location: url.pathname + url.search,
          "Set-Cookie": `${SESSION_COOKIE}=${opts.token}; HttpOnly; SameSite=Strict; Path=/`,
        },
      });
    }

    if (!url.pathname.startsWith("/api/")) {
      if (req.method !== "GET" && req.method !== "HEAD") return respond("method not allowed", { status: 405 });
      return serveStatic(url.pathname, opts.staticDir);
    }

    if (!sameToken(cookie(req, SESSION_COOKIE), opts.token)) {
      return problem("open the link `tloop dashboard` printed to sign in", 401);
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      const origin = req.headers.get("origin");
      const allowed = [`http://127.0.0.1:${port}`, `http://localhost:${port}`, ...(opts.extraOrigins ?? [])];
      if (!origin || !allowed.includes(origin)) return problem("this request didn't come from the dashboard", 403);
    }

    try {
      return await api(req, url.pathname, opts);
    } catch (e) {
      if (e instanceof TaskError) return problem(e.message, ERROR_STATUS[e.code]);
      console.error(e);
      return problem("something went wrong, see the terminal running tloop dashboard", 500);
    }
  };
}
