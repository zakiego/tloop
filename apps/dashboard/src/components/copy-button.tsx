import { useEffect, useState } from "react"
import { Check, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// Copies a value and swaps its icon to a check for a moment. No toast: the
// check right under the pointer is the confirmation.
export function CopyButton({
  text,
  label,
  size = "icon-sm",
  className,
}: {
  text: string | null
  /** What gets copied, for the accessible name: "Copy log", "Copy ID". */
  label: string
  size?: "icon-xs" | "icon-sm"
  className?: string
}) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <Button
      variant="ghost"
      size={size}
      aria-label={copied ? "Copied" : label}
      disabled={text === null}
      className={cn("shrink-0", className)}
      onClick={() => text !== null && navigator.clipboard.writeText(text).then(() => setCopied(true))}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
    </Button>
  )
}
