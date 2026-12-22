export type Demo = {
  id: string
  /** Short label on chips and tiles. */
  choice: string
  /** Title of the finished page that opens at the end. */
  title: string
  icon: string
  pageId: string
  /** Worker project name shown in the activity log. */
  slug: string
  prompt: string
  inspect: string
  plan: string
  build: string
  connect: string
  /** What the request breaks down into; shown under the canvas. */
  parts: string[]
}

const id = (value: string) => value

export const DEMOS: Demo[] = [
  {
    id: "crm", choice: "CRM", title: "Sales CRM", icon: "💵", slug: "sales-crm",
    pageId: id("428528c5-00f1-8093-8ddb-e8ec2ff54065"),
    prompt: "I want to build a CRM in Notion so I can access Notion customer records from a database in an easy-to-use interface",
    inspect: "Inspecting customer records and database", plan: "Planning the customer interface",
    build: "Building the CRM interface", connect: "Connecting customer records",
    parts: ["Customer list", "Record details", "Search"],
  },
  {
    id: "ai", choice: "AI Dashboard", title: "AI KPIs Dashboard", icon: "📊", slug: "ai-kpis-dashboard",
    pageId: id("429528c5-00f1-8059-ae01-cbd1cd725435"),
    prompt: "I want to build an AI KPI dashboard in Notion that visualizes AI margin against targets and weekly AI costs in clear charts.",
    inspect: "Inspecting AI KPI data", plan: "Planning margin and cost charts",
    build: "Building the KPI dashboard", connect: "Connecting KPI data",
    parts: ["Margin vs. target", "Weekly costs", "Charts"],
  },
  {
    id: "roadmap", choice: "Product Roadmap", title: "Product Roadmap Dashboard", icon: "🧭", slug: "product-roadmap",
    pageId: id("429528c5-00f1-80ab-87a3-f6455892681e"),
    prompt: "I want to build a product roadmap in Notion that visualizes projects by team and status on an easy-to-read timeline.",
    inspect: "Inspecting project data and teams", plan: "Planning the project timeline",
    build: "Building the roadmap dashboard", connect: "Connecting projects and teams",
    parts: ["Projects", "Teams", "Status", "Timeline"],
  },
  {
    id: "marketing", choice: "Marketing Calendar", title: "Social Calendar", icon: "🫧", slug: "social-calendar",
    pageId: id("42a528c5-00f1-80fe-8cce-eb159e534bc0"),
    prompt: "I want to build a marketing calendar in Notion to plan, draft, and approve social posts and view them by campaign and platform.",
    inspect: "Inspecting social post details", plan: "Planning calendar and filters",
    build: "Building the content calendar", connect: "Connecting social posts",
    parts: ["Social posts", "Campaigns", "Platforms", "Approvals"],
  },
  {
    id: "org", choice: "Org chart", title: "Org Chart", icon: "👥", slug: "org-chart",
    pageId: id("428528c5-00f1-805e-bb44-cf06979cbdb2"),
    prompt: "I want to build an org chart in Notion that shows employees, teams, and reporting relationships from our Workday data.",
    inspect: "Inspecting employee and manager data", plan: "Planning the team hierarchy",
    build: "Building the org chart", connect: "Connecting employee records",
    parts: ["Employees", "Teams", "Reporting lines"],
  },
  {
    id: "whiteboard", choice: "Whiteboard", title: "Whiteboard", icon: "🎨", slug: "whiteboard",
    pageId: id("429528c5-00f1-8012-860a-f7e5ba723426"),
    prompt: "I want to build a collaborative whiteboard in Notion where my team can brainstorm and add annotations.",
    inspect: "Reviewing brainstorming needs", plan: "Planning the canvas and tools",
    build: "Building the whiteboard", connect: "Setting up the shared canvas",
    parts: ["Canvas", "Sticky notes", "Annotations"],
  },
  {
    id: "habit", choice: "Habit tracker", title: "Habit Tracker", icon: "✅", slug: "habit-tracker",
    pageId: id("429528c5-00f1-80ef-a437-f5ac8b531588"),
    prompt: "I want to build a habit tracker in Notion where I can track routines and see my daily progress.",
    inspect: "Inspecting habits and daily logs", plan: "Planning the tracking grid",
    build: "Building the habit tracker", connect: "Connecting habits and check-ins",
    parts: ["Routines", "Daily check-ins", "Progress"],
  },
]

export const CHIP_IDS = ["crm", "ai", "roadmap", "marketing"]

export type Step = {
  icon: string
  label: string
  /** How long the step stays in progress, in milliseconds. */
  ms: number
  /** Detail lines that cycle underneath while the step runs. */
  ticks?: string[]
  /** Canvas stage shown while this step runs. */
  stage: number
}

export function buildSteps(demo: Demo): Step[] {
  const dir = `blocks/${demo.slug}/src`
  // Kept short so the whole build finishes in under 3 seconds.
  return [
    { icon: "glass", label: "Loading custom blocks", ms: 250, stage: 0 },
    { icon: "library", label: "Loading Notion Custom Blocks skill", ms: 250, stage: 0 },
    { icon: "search", label: demo.inspect, ms: 350, stage: 1 },
    { icon: "computer", label: demo.build, ms: 450, stage: 3, ticks: [`ntn workers new ${demo.slug}`, `${dir}/App.tsx`] },
    { icon: "computer", label: "Deploying the Worker", ms: 300, stage: 5, ticks: ["ntn workers deploy"] },
    { icon: "page", label: `Placing ${demo.title} on the page`, ms: 250, stage: 5 },
  ]
}

export const STAGE_CAPTIONS = [
  "Reading your request",
  "Mapping what it needs",
  "Sketching the layout",
  "Building the interface",
  "Connecting your data",
  "Polishing and deploying",
  "Ready to use",
]
