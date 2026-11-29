import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"

// Social cards, 1200 x 630, after docs/style/ui.md (Social card): the page
// color, 72px padding, Inter. Satori can't read CSS variables, so the values
// are copied from app/globals.css.
const INK = "#08090a"
const PAPER = "#f7f8f8"
const MUTED = "#8a8f98"
const RULE = "#23252a"
const ACCENT = "#5ccfe6"

export const ogSize = { width: 1200, height: 630 }

// Inter ships as static TTFs in assets/fonts, because ImageResponse can't read woff2.
async function font(file: string) {
  return readFile(join(process.cwd(), "assets/fonts", file))
}

// The loop and prompt from app/icon.svg. Fills only, with the plate's border drawn as a
// second rect, because ImageResponse has no SVG strokes.
const GLYPH = "M22.43 8.34A10 10 0 1 1 12.58 6.6L13.4 8.86A7.6 7.6 0 1 0 20.89 10.18ZM11.96 4.91L16.37 6.5L14.02 10.55ZM11.5 13.4L12.9 12L16.9 16L12.9 20L11.5 18.6L14.1 16ZM17.4 18.4H21V20H17.4Z"

function Mark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32">
      <rect width="32" height="32" rx="8" fill="#2a2c31" />
      <rect x="1" y="1" width="30" height="30" rx="7" fill="#161718" />
      <path d={GLYPH} fill={ACCENT} />
    </svg>
  )
}

export function markImage(size: number) {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: INK }}>
        <Mark size={size * 0.72} />
      </div>
    ),
    { width: size, height: size },
  )
}

// The ornament from the hero: one task's runs, 15 minutes apart, the newest lit.
const STATES = ["09:00 · exit 0", "09:15 · exit 0", "09:30 · exit 0"]

export async function ogImage({ kicker, title, description, ornament = false }: { kicker: string; title: string; description: string; ornament?: boolean }) {
  const [regular, medium, semibold] = await Promise.all([font("Inter-Regular.ttf"), font("Inter-Medium.ttf"), font("Inter-SemiBold.ttf")])
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          padding: 72,
          background: INK,
          backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.07) 1px, transparent 0)",
          backgroundSize: "24px 24px",
          color: PAPER,
          fontFamily: "Inter",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Mark size={52} />
          <div style={{ display: "flex", fontSize: 36, fontWeight: 600, letterSpacing: "-0.02em" }}>tloop</div>
          <div style={{ display: "flex", fontSize: 36, letterSpacing: "-0.02em", color: MUTED }}>{kicker}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24, marginTop: "auto" }}>
          <div style={{ display: "flex", fontSize: title.length > 40 ? 64 : 76, lineHeight: 1.05, fontWeight: 500, letterSpacing: "-0.022em", maxWidth: 1000 }}>
            {title}
          </div>
          {ornament ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 26, color: "#d0d6e0" }}>
              {STATES.map((s, i) => (
                <div key={s} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      display: "flex",
                      border: `1px solid ${i === STATES.length - 1 ? ACCENT : "#34343a"}`,
                      color: i === STATES.length - 1 ? ACCENT : "#d0d6e0",
                      borderRadius: 999,
                      padding: "6px 18px",
                    }}
                  >
                    {s}
                  </div>
                  {i < STATES.length - 1 ? <div style={{ display: "flex", color: "#62666d" }}>→</div> : null}
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: "flex", fontSize: 32, color: MUTED, lineHeight: 1.35, maxWidth: 980 }}>{description}</div>
          )}
        </div>
        <div style={{ display: "flex", marginTop: 48, paddingTop: 28, borderTop: `2px solid ${RULE}`, fontSize: 30, color: MUTED }}>
          tloop.zakiego.com
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: "Inter", data: regular, weight: 400, style: "normal" },
        { name: "Inter", data: medium, weight: 500, style: "normal" },
        { name: "Inter", data: semibold, weight: 600, style: "normal" },
      ],
    },
  )
}
