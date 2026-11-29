// Writes app/favicon.ico (a 32px and a 16px PNG inside an ICO container)
// from the same mark as app/icon.svg. Rerun after changing the mark.
import { writeFileSync } from "node:fs"
import { createElement as h } from "react"
import { ImageResponse } from "next/og.js"

// The loop and prompt from app/icon.svg. Fills only, with the plate's border drawn as a
// second rect, because ImageResponse has no SVG strokes.
const GLYPH = "M22.43 8.34A10 10 0 1 1 12.58 6.6L13.4 8.86A7.6 7.6 0 1 0 20.89 10.18ZM11.96 4.91L16.37 6.5L14.02 10.55ZM11.5 13.4L12.9 12L16.9 16L12.9 20L11.5 18.6L14.1 16ZM17.4 18.4H21V20H17.4Z"

async function png(size) {
  const mark = h(
    "div",
    { style: { display: "flex", width: size, height: size } },
    h(
      "svg",
      { width: size, height: size, viewBox: "0 0 32 32" },
      h("rect", { width: 32, height: 32, rx: 8, fill: "#2a2c31" }),
      h("rect", { x: 1, y: 1, width: 30, height: 30, rx: 7, fill: "#161718" }),
      h("path", { d: GLYPH, fill: "#5ccfe6" }),
    ),
  )
  const res = new ImageResponse(mark, { width: size, height: size })
  return Buffer.from(await res.arrayBuffer())
}

const images = [await png(32), await png(16)]
const header = Buffer.alloc(6)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(images.length, 4)
let offset = 6 + 16 * images.length
const entries = images.map((img, i) => {
  const size = i === 0 ? 32 : 16
  const e = Buffer.alloc(16)
  e.writeUInt8(size, 0)
  e.writeUInt8(size, 1)
  e.writeUInt16LE(1, 4)
  e.writeUInt16LE(32, 6)
  e.writeUInt32LE(img.length, 8)
  e.writeUInt32LE(offset, 12)
  offset += img.length
  return e
})
writeFileSync(new URL("../app/favicon.ico", import.meta.url), Buffer.concat([header, ...entries, ...images]))
