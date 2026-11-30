// Where the dashboard app's built files come from. A checkout reads
// apps/dashboard/dist from disk. The compiled binary carries the same files
// inside itself: scripts/build-binary.ts generates an entry that imports each
// one with `type: "file"` and hands the map to useEmbeddedAssets before the CLI
// starts.
import { existsSync, statSync } from "fs";
import { join, normalize, sep } from "path";

export interface StaticAssets {
  /** The file to serve for a URL path like "/assets/app.js", or null when there's none. */
  file(urlPath: string): string | null;
}

/** The built app in a folder on disk, or null when it has no index.html. */
export function diskAssets(dir: string): StaticAssets | null {
  if (!existsSync(join(dir, "index.html"))) return null;
  return {
    file(urlPath) {
      const path = join(dir, normalize(urlPath));
      // normalize() resolves "..", so this keeps every request inside dir.
      if (!path.startsWith(dir + sep)) return null;
      return existsSync(path) && statSync(path).isFile() ? path : null;
    },
  };
}

let embedded: Record<string, string> | null = null;

/** Called by the binary's generated entry with URL path to embedded file path. */
export function useEmbeddedAssets(files: Record<string, string>): void {
  embedded = files;
}

/** The files built into the binary, or null when running from source. */
export function embeddedAssets(): StaticAssets | null {
  const files = embedded;
  if (!files?.["/index.html"]) return null;
  return {
    file(urlPath) {
      return Object.hasOwn(files, urlPath) ? files[urlPath]! : null;
    },
  };
}
