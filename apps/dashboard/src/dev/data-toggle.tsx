import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/react/segmented-control"
import { MODES, type Mode } from "@/dev/fixtures"

// Dev-only chrome (break-ui): swaps the data at the API boundary for a fixture.
// Deliberately plain so it never reads as part of the design under test.
const LABELS: Record<Mode | "live", string> = {
  live: "Live",
  demo: "Demo",
  worst: "Worst case",
  empty: "Empty",
  one: "One",
  thousand: "1,000 tasks",
}

export default function DataToggle() {
  const current = (new URLSearchParams(window.location.search).get("data") as Mode | null) ?? "live"
  return (
    <SegmentedControl
      aria-label="Data"
      value={current}
      onValueChange={(value) => {
        if (!value || value === current) return
        const params = new URLSearchParams(window.location.search)
        if (value === "live") params.delete("data")
        else params.set("data", value)
        params.delete("task")
        window.location.assign(`${window.location.pathname}?${params}`)
      }}
      className="fixed bottom-4 left-1/2 z-[60] flex -translate-x-1/2 items-center rounded-full bg-[#3a3a3c] p-0.5 font-[system-ui] text-[12px] shadow-lg"
    >
      <SegmentedControlIndicator className="absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-full bg-white" />
      {(["live", ...MODES] as const).map((mode) => (
        <SegmentedControlItem
          key={mode}
          value={mode}
          className="relative z-10 h-6 cursor-pointer rounded-full px-2.5 whitespace-nowrap text-white/70 data-checked:text-black"
        >
          {LABELS[mode]}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}
