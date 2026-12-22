// Regression test for the build simulator. Start the local preview first:
//   (cd blocks/build-simulator && npx vite --port 5199 --strictPort)
// then run: node test-flow.cjs
// The preview uses a stand-in for the Notion host, so this does not prove deployed navigation.
const { chromium } = require("playwright")
const assert = require("node:assert/strict")

const URL = process.env.PREVIEW_URL || "http://127.0.0.1:5199/?preview"
const CHOICES = [
  ["CRM", "Sales CRM", "428528c5-00f1-8093-8ddb-e8ec2ff54065"],
  ["AI Dashboard", "AI KPIs Dashboard", "429528c5-00f1-8059-ae01-cbd1cd725435"],
  ["Product Roadmap", "Product Roadmap Dashboard", "429528c5-00f1-80ab-87a3-f6455892681e"],
  ["Marketing Calendar", "Social Calendar", "42a528c5-00f1-80fe-8cce-eb159e534bc0"],
  ["Org chart", "Org Chart", "428528c5-00f1-805e-bb44-cf06979cbdb2"],
  ["Whiteboard", "Whiteboard", "429528c5-00f1-8012-860a-f7e5ba723426"],
  ["Habit tracker", "Habit Tracker", "429528c5-00f1-80ef-a437-f5ac8b531588"],
]
const CRM_PROMPT = "I want to build a CRM in Notion so I can access Notion customer records from a database in an easy-to-use interface"

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/local/bin/chromium", args: ["--no-sandbox"] })
  const context = await browser.newContext({ viewport: { width: 1360, height: 860 }, reducedMotion: "reduce" })
  const page = await context.newPage()
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  await page.goto(URL, { waitUntil: "load" })
  await page.waitForSelector(".builder")
  const phase = () => page.locator(".app").getAttribute("data-phase")
  const text = () => page.locator(".compose-text").innerText()

  // Idle: nothing typed, send unavailable, and the cues breathe without CSS animation.
  assert.equal(await text(), "Or, just describe your idea")
  assert.equal(await page.getByRole("button", { name: "Send prompt" }).isDisabled(), true)
  assert.equal(await page.locator(".discoverable").count(), 8)
  const pulses = new Set()
  for (let i = 0; i < 12; i++) { pulses.add(await page.locator(".app").evaluate(el => el.style.getPropertyValue("--pulse"))); await page.waitForTimeout(170) }
  const values = [...pulses].map(Number)
  assert.ok(Math.min(...values) < 0.1 && Math.max(...values) > 0.9, `pulse should reach both ends, saw ${values}`)

  // Choosing types the prompt one character at a time, even with reduced motion.
  await page.getByRole("button", { name: /CRM/ }).click()
  const lengths = []
  while ((await phase()) === "typing") { const value = await text(); lengths.push(value.startsWith("Or, just") ? 0 : value.length); await page.waitForTimeout(25) }
  assert.ok(new Set(lengths).size > 30, "prompt should appear progressively")
  assert.ok(lengths.every((n, i) => i === 0 || n >= lengths[i - 1]), "typing only moves forward")
  assert.equal(await text(), CRM_PROMPT)

  // Nothing is sent until the viewer presses send.
  await page.waitForTimeout(2500)
  assert.equal(await phase(), "ready")
  assert.equal(await page.locator(".workspace").count(), 0)

  // Sending runs the build one step at a time.
  await page.getByRole("button", { name: "Send prompt" }).click()
  await page.waitForSelector(".workspace")
  assert.equal(await page.locator(".user-message p").innerText(), CRM_PROMPT)
  const rows = []
  while ((await phase()) === "building") { rows.push(await page.locator(".activity-row").count()); await page.waitForTimeout(200) }
  assert.ok(new Set(rows).size >= 8, "activity should be revealed step by step")
  assert.equal(await page.locator(".work-title").innerText(), "Finished working")
  assert.equal(await page.locator(".activity-row").count(), 9)
  await page.waitForSelector(".page-link")
  assert.equal(await page.locator(".completion p").innerText(), "The build is complete. Open Sales CRM to explore the finished Custom UI.")
  await page.locator(".page-link").click()
  assert.equal(await page.evaluate(() => document.body.dataset.opened), CHOICES[0][2])

  // Start over clears everything.
  await page.getByRole("button", { name: "Start over" }).click()
  assert.equal(await phase(), "idle")
  assert.equal(await text(), "Or, just describe your idea")

  // Every idea runs end to end; sending early completes the prompt, and Skip ahead finishes the build.
  for (const [choice, title, pageId] of CHOICES) {
    await page.getByRole("button", { name: new RegExp(choice) }).first().click()
    await page.waitForTimeout(150)
    await page.getByRole("button", { name: "Send prompt" }).click()
    await page.waitForSelector(".workspace")
    await page.getByRole("button", { name: /Skip ahead/ }).click()
    await page.getByRole("button", { name: `Open ${title}` }).click()
    assert.equal(await page.evaluate(() => document.body.dataset.opened), pageId)
    await page.waitForSelector(".page-link")
    assert.equal(await page.locator(".completion p").innerText(), `The build is complete. Open ${title} to explore the finished Custom UI.`)
    await page.getByRole("button", { name: "Build something else" }).click()
    await page.waitForSelector(".builder")
  }

  // Switching ideas mid-typing restarts with the new prompt; Enter sends once it is ready.
  await page.getByRole("button", { name: /Whiteboard/ }).click()
  await page.waitForTimeout(500)
  await page.getByRole("button", { name: /Habit tracker/ }).click()
  await page.waitForSelector('.app[data-phase="ready"]', { timeout: 15000 })
  assert.match(await text(), /^I want to build a habit tracker/)
  await page.locator("body").click({ position: { x: 5, y: 400 } })
  await page.keyboard.press("Enter")
  await page.waitForSelector(".workspace")
  await page.getByRole("button", { name: "Start over" }).click()

  // Develop locally shows the full prompt and this page's block ID.
  await page.getByRole("button", { name: "Develop locally" }).click()
  const prompt = await page.locator(".developer-prompt").innerText()
  assert.ok(prompt.startsWith("Build and deploy a custom page in Notion.") && prompt.includes("Definition: Not connected"))
  assert.equal(await page.locator(".copy-id code").innerText(), "42b528c5-00f1-8032-9eae-c61f1733a953")
  await page.getByRole("button", { name: "Close" }).click()
  await page.waitForSelector("dialog", { state: "detached", timeout: 3000 })

  assert.deepEqual(errors, [])
  await browser.close()
  console.log("All build simulator checks passed.")
}

main().then(() => process.exit(0), error => { console.error(error); process.exit(1) })
