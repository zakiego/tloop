import { TloopMark } from "@/components/tloop-mark"

export function AppHeader({ version }: { version: string | null }) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur supports-backdrop-filter:bg-background/70">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2.5 px-4 sm:px-6 lg:px-8">
        <TloopMark className="size-6" />
        <span className="text-heading">tloop</span>
        {version && <span className="font-mono text-overline text-faint">v{version}</span>}
        <span className="ms-auto font-mono text-overline text-faint">127.0.0.1</span>
      </div>
    </header>
  )
}
