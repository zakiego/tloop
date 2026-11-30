import { createGetUrl } from "fumadocs-core/source"

export const site = {
  name: "tloop",
  url: "https://tloop.zakiego.com",
  repo: "https://github.com/zakiego/tloop",
  headline: "Run shell commands on a schedule on your Mac",
  title: "tloop: run shell commands on a schedule on your Mac",
  description:
    "tloop hands a shell command to launchd, the scheduler built into macOS, runs it every few minutes, hours or days, and keeps a log of every run.",
  ink: "#08090a",
} as const

// Bump ?v= when the card changes, so link previews fetch it again.
export const siteImage = { url: "/og.png?v=1", width: 1200, height: 630, alt: site.title }
export const docsImageVersion = 1

export const docsRoute = "/docs"
export const docsImageRoute = "/og/docs"
export const docsContentRoute = "/llms.mdx/docs"

const getImageUrl = createGetUrl(docsImageRoute)
const getContentUrl = createGetUrl(docsContentRoute)

// Each docs page's social card, exported as a static file next to the page.
export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, "image.png"]
  return { segments, url: getImageUrl(segments, page.locale) }
}

// Each docs page as Markdown, for agents and the "Copy Markdown" button.
export function getPageMarkdownUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, "content.md"]
  return { segments, url: getContentUrl(segments, page.locale) }
}
