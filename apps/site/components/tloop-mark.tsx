// A loop arrow around a shell prompt: a command that comes back on a schedule.
// The same glyph as app/icon.svg, lib/og.tsx and scripts/favicon.mjs.
export function TloopMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect x="0.5" y="0.5" width="31" height="31" rx="7.5" fill="#161718" stroke="#2a2c31" />
      <path d="M22.43 8.34A10 10 0 1 1 12.58 6.6L13.4 8.86A7.6 7.6 0 1 0 20.89 10.18ZM11.96 4.91L16.37 6.5L14.02 10.55ZM11.5 13.4L12.9 12L16.9 16L12.9 20L11.5 18.6L14.1 16ZM17.4 18.4H21V20H17.4Z" fill="#5ccfe6" />
    </svg>
  )
}
