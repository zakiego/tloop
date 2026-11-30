#!/usr/bin/env node
// The `tloop` command of the npm package. scripts/binary.ts copies it to
// bin/tloop.js. It finds the binary in the platform package npm installed for
// this Mac (an optional dependency named <this package>-darwin-<arch>) and runs
// it with the same arguments, stdio and exit code.
import { spawn } from "node:child_process"
import { accessSync, chmodSync, constants, readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { arch, platform } from "node:os"
import { dirname, join } from "node:path"

const require = createRequire(import.meta.url)
const self = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
const cpu = { arm64: "arm64", x64: "x64" }[arch()]

if (platform() !== "darwin" || !cpu) {
  console.error(`tloop runs on macOS only (this is ${platform()}-${arch()}).`)
  process.exit(1)
}

const platformPackage = `${self.name}-darwin-${cpu}`
let binary
try {
  binary = join(dirname(require.resolve(`${platformPackage}/package.json`)), "bin", "tloop")
} catch {
  console.error(`tloop's binary package ${platformPackage} isn't installed.`)
  console.error(`Reinstall with optional dependencies on: npm install -g ${self.name}`)
  process.exit(1)
}

// Some package managers drop the execute bit on files that aren't a bin entry.
try {
  accessSync(binary, constants.X_OK)
} catch {
  chmodSync(binary, 0o755)
}

const child = spawn(binary, process.argv.slice(2), { stdio: "inherit" })
// Ctrl-C reaches both processes. Let the binary decide how to stop.
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => {})
child.on("error", (err) => {
  console.error(`Couldn't run ${binary}: ${err.message}`)
  process.exit(1)
})
child.on("close", (code, signal) => {
  if (!signal) process.exit(code ?? 0)
  // Die the same way the binary did, so a shell sees the signal.
  process.removeAllListeners(signal)
  process.kill(process.pid, signal)
})
