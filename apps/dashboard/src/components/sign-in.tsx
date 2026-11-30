import { KeyRound } from "lucide-react"
import { TloopMark } from "@/components/tloop-mark"

export function SignIn() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="flex w-full max-w-sm flex-col items-center gap-5 text-center">
        <TloopMark className="size-10" />
        <div className="flex flex-col gap-2">
          <h1 className="text-title">Open the link from your terminal</h1>
          <p className="text-sm text-pretty text-muted-foreground">
            <code className="font-mono text-foreground-secondary">tloop dashboard</code> printed a link with a sign-in
            token. Open that link to use the dashboard. Each run of the command makes a new one.
          </p>
        </div>
        <div className="flex w-full items-center gap-2 rounded-lg border bg-card px-3 py-2.5 text-start">
          <KeyRound aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <code className="min-w-0 truncate font-mono text-caption text-foreground-secondary">
            {window.location.origin}/?token=…
          </code>
        </div>
      </div>
    </main>
  )
}
