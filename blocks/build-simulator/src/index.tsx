import "@notionhq/custom-blocks/nds.css"
import { openPage, openExternalUrl } from "@notionhq/custom-blocks/navigation"
import { NotionPage } from "@notionhq/custom-blocks/pages"
import { DEMOS } from "./demos"
import { NotionCustomBlock, useTheme } from "@notionhq/custom-blocks/react"
import { useEffect, useState } from "react"
import ReactDOM from "react-dom/client"
import { App, type Host } from "./App"
import "./index.css"

const notionHost: Host = {
  openPage: async pageId => {
    try {
      const demo = DEMOS.find(item => item.pageId === pageId)
      return !!demo && (await openPage(NotionPage.fromKey(demo.id), { mode: "side_peek" })).status !== "error"
    } catch { return false }
  },
  openLink: async url => {
    try {
      const result = await openExternalUrl(url)
      // A declined confirmation is a deliberate choice, so don't show the fallback.
      if (result.status === "success" || result.error.code === "user_decline") return true
      return result.error.code
    } catch (error) { return error instanceof Error ? error.message : "unavailable" }
  },

}

function HostedApp() {
  return <App theme={useTheme()} host={notionHost} />
}

/** Local Vite preview without a Notion host: `npx vite` and open `/?preview`. */
function PreviewApp() {
  const forced = new URLSearchParams(location.search).get("theme")
  const query = window.matchMedia("(prefers-color-scheme: dark)")
  const [dark, setDark] = useState(query.matches)
  useEffect(() => {
    const onChange = () => setDark(query.matches)
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [query])
  const theme = forced === "dark" || forced === "light" ? forced : dark ? "dark" : "light"
  const previewHost: Host = {
    openPage: async pageId => { document.body.dataset.opened = pageId; return true },
    openLink: async url => { document.body.dataset.opened = url; return true },
  }
  return <App theme={theme} host={previewHost} />
}

const root = document.getElementById("root")
if (!root) throw new Error("Missing #root element")

const preview = import.meta.env.DEV && new URLSearchParams(location.search).has("preview")
ReactDOM.createRoot(root).render(
  preview ? <PreviewApp /> : <NotionCustomBlock><HostedApp /></NotionCustomBlock>,
)
