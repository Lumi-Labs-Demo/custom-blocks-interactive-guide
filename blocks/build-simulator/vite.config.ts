import react from "@vitejs/plugin-react"
import { fileURLToPath } from "node:url"
import { defineConfig, type Plugin } from "vite"

const sdk = fileURLToPath(new URL("./src/embedded/sdk/", import.meta.url))
const SHIMS: Record<string, string> = {
  "@notionhq/custom-blocks": "index.ts",
  "@notionhq/custom-blocks/react": "react.tsx",
  "@notionhq/custom-blocks/data-sources": "data-sources.ts",
  "@notionhq/custom-blocks/pages": "pages.ts",
  "@notionhq/custom-blocks/navigation": "navigation.ts",
  "@notionhq/custom-blocks/users": "users.ts",
}

/** The embedded demo blocks talk to an in-page stand-in host instead of Notion. */
function embeddedHost(): Plugin {
  return {
    name: "embedded-demo-host",
    enforce: "pre",
    resolveId(id, importer) {
      if (!importer || !importer.includes("/src/embedded/") || importer.includes("/src/embedded/sdk/")) return null
      const shim = SHIMS[id]
      return shim ? sdk + shim : null
    },
  }
}

export default defineConfig({
  plugins: [embeddedHost(), react()],
  server: {
    host: "127.0.0.1",
  },
})
