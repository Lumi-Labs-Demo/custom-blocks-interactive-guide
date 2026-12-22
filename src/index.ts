import { Worker } from "@notionhq/workers"

const worker = new Worker()
export default worker

worker.customBlock("customUiBuildSimulator", {
  path: "./blocks/build-simulator",
  command: "npx vite build",
  output: "dist",
  name: "Custom UI build simulator",
  description: "Pick an idea, send the prompt, and watch a custom UI get built.",
  icon: { type: "emoji", emoji: "🪄" },
  slashCommand: "custom-ui-build-simulator",
  version: 1,
  dataSources: {},
  pages: {
    crm: { name: "Sales CRM" },
    ai: { name: "AI KPIs Dashboard" },
    roadmap: { name: "Product Roadmap Dashboard" },
    marketing: { name: "Social Calendar" },
    org: { name: "Org Chart" },
    whiteboard: { name: "Whiteboard" },
    habit: { name: "Habit Tracker" },
  },
  grants: [
    { action: "page.read", resource: ["page:crm", "page:ai", "page:roadmap", "page:marketing", "page:org", "page:whiteboard", "page:habit"] },
    { action: "network.fetch", resource: "https://developers.notion.com" },
    { action: "network.fetch", resource: "https://www.youtube.com" },
  ],
})
