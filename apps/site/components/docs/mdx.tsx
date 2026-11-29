import { Step, Steps } from "fumadocs-ui/components/steps"
import defaultMdxComponents from "fumadocs-ui/mdx"
import type { MDXComponents } from "mdx/types"
import { RunDiagram } from "@/components/docs/diagrams"

export function getMDXComponents(components?: MDXComponents) {
  return { ...defaultMdxComponents, RunDiagram, Step, Steps, ...components } satisfies MDXComponents
}

export const useMDXComponents = getMDXComponents

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>
}
