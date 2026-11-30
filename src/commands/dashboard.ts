import type { Command } from "commander";
import { randomBytes } from "crypto";
import { fileURLToPath } from "url";
import { createHandler } from "../dashboard/server.ts";
import { diskAssets, embeddedAssets, type StaticAssets } from "../dashboard/assets.ts";
import pkg from "../../package.json" with { type: "json" };

interface DashboardCommandOptions {
  port: string;
  open: boolean;
  allowOrigin?: string;
}

export const DEFAULT_DASHBOARD_PORT = 4897;

// The binary carries the app inside itself. A checkout reads it from
// apps/dashboard/dist once `pnpm build:dashboard` has run.
function appAssets(): StaticAssets | null {
  return embeddedAssets() ?? diskAssets(fileURLToPath(new URL("../../apps/dashboard/dist", import.meta.url)));
}

function listen(port: number, fetch: (req: Request) => Promise<Response>) {
  try {
    return Bun.serve({ hostname: "127.0.0.1", port, fetch });
  } catch (e) {
    if ((e as { code?: string }).code !== "EADDRINUSE") throw e;
    console.log(`Port ${port} is busy, picking a free one.`);
    return Bun.serve({ hostname: "127.0.0.1", port: 0, fetch });
  }
}

export function registerDashboard(program: Command): void {
  program
    .command("dashboard")
    .description("Open the web dashboard on this Mac (127.0.0.1 only)")
    .option("--port <port>", "Port to listen on", String(DEFAULT_DASHBOARD_PORT))
    .option("--no-open", "Print the link without opening the browser")
    .option("--allow-origin <url>", "Also accept changes from this origin (for the Vite dev server)")
    .action((options: DashboardCommandOptions) => {
      const port = Number(options.port);
      if (!Number.isInteger(port) || port < 0 || port > 65535) {
        console.error(`Error: --port "${options.port}" isn't a port number`);
        process.exit(1);
      }

      const token = randomBytes(24).toString("base64url");
      const assets = appAssets();
      let server: ReturnType<typeof Bun.serve> | undefined;
      const handler = createHandler({
        token,
        version: pkg.version,
        assets,
        port: () => server?.port ?? port,
        extraOrigins: options.allowOrigin ? [options.allowOrigin] : [],
      });
      server = listen(port, handler);

      const link = `http://127.0.0.1:${server.port}/?token=${token}`;
      if (!assets) console.log("The dashboard app isn't built yet. Run `pnpm build:dashboard` in the tloop checkout.");
      console.log(`tloop dashboard is running. Open this link to sign in:\n\n  ${link}\n`);
      console.log("Anyone with the link can run commands as you, so don't share it. Ctrl-C stops the dashboard.");
      if (options.open) Bun.spawn(["open", link], { stdout: "ignore", stderr: "ignore" });

      const stop = () => {
        server?.stop(true);
        process.exit(0);
      };
      process.on("SIGINT", stop);
      process.on("SIGTERM", stop);
    });
}
