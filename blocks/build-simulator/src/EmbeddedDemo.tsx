import { useEffect, useRef, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { host, setTheme } from "./embedded/sdk/host"

type DemoModule = { default: () => React.ReactNode; css: string[] }
const LOADERS: Record<string, () => Promise<DemoModule>> = {
  crm: () => import("./embedded/crm/entry"),
  ai: () => import("./embedded/ai/entry"),
  roadmap: () => import("./embedded/roadmap/entry"),
  marketing: () => import("./embedded/marketing/entry"),
  org: () => import("./embedded/org/entry"),
  whiteboard: () => import("./embedded/whiteboard/entry"),
  habit: () => import("./embedded/habit/entry"),
}

/** Point page-level selectors at the embed root so each demo's styles stay inside its shadow root. */
function scope(css: string) {
  return css.replace(/(^|[{};])([^{};@]+)(?=\{)/g, (_, lead: string, selector: string) =>
    lead + selector
      .replace(/:root\b/g, ".embed-root")
      .replace(/(^|[\s,>(])(html|body)(?=[\s,.:[{)]|$)/g, "$1.embed-root")
      .replace(/#root\b/g, ".embed-root"))
}
const BASE = ":host{display:block;height:100%}.embed-root{position:relative;height:100%;overflow:auto;background:var(--bg-base,#fff)}"

/** Renders a finished demo block, isolated in a shadow root with sample data. */
export function EmbeddedDemo({ id, theme }: { id: string; theme: "light" | "dark" }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [state, setState] = useState<"loading" | "ready" | "error">("loading")

  useEffect(() => {
    setTheme(theme)
    containerRef.current?.setAttribute("data-display-mode", theme)
  }, [theme])

  useEffect(() => {
    const el = hostRef.current
    const load = LOADERS[id]
    if (!el || !load) { setState("error"); return }
    let root: Root | undefined
    let cancelled = false
    setState("loading")
    load().then(mod => {
      if (cancelled) return
      const shadow = el.shadowRoot ?? el.attachShadow({ mode: "open" })
      shadow.replaceChildren()
      const style = document.createElement("style")
      style.textContent = mod.css.map(scope).join("\n") + BASE
      const container = document.createElement("div")
      container.className = "embed-root nds"
      container.setAttribute("data-display-mode", host.theme)
      shadow.append(style, container)
      containerRef.current = container
      host.root = container
      root = createRoot(container)
      const Demo = mod.default
      root.render(<Demo />)
      setState("ready")
    }).catch(() => { if (!cancelled) setState("error") })
    return () => { cancelled = true; const r = root; setTimeout(() => r?.unmount()) }
  }, [id])

  return (
    <div className="embed-frame" data-state={state}>
      <div className="embed-host" ref={hostRef} />
      {state === "loading" && <div className="embed-note">Loading…</div>}
      {state === "error" && <div className="embed-note">Couldn’t load this demo.</div>}
    </div>
  )
}
