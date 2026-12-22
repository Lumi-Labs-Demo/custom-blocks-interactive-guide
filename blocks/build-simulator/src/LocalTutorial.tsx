import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import developerPrompt from "./developer-prompt.txt?raw"

const DEV_PROMPT = developerPrompt.trimEnd()

/**
 * "Build locally" walkthrough: a macOS-style terminal that replays the steps from
 * https://developers.notion.com/custom-blocks/quickstart. Everything here is simulated.
 */

type Seg = { cmd: string; paste?: boolean } | { out: string; wait?: number } | { dir: string } | { pause: number } | { tui: true }
type Step = { title: string; body: ReactNode; segs: Seg[]; visual?: "preview" | "notion"; manual?: string[]; manualLabel?: string }
export type Guide = "quickstart" | "agent"

const USER = "kebin@MacBook-Pro"
const PROMPT_LINES = DEV_PROMPT.split("\n").length

const QUICKSTART_STEPS: Step[] = [
  {
    title: "Install the CLI",
    body: <>Install <code>ntn</code> on macOS or Linux with the install script. On Windows, run <code>winget install --exact --id Notion.ntn</code>. Already installed? Run <code>ntn update</code> to get the latest version. You’ll also need Node.js 22+ and npm 10+.</>,
    segs: [
      { cmd: "curl -fsSL https://ntn.dev | bash" },
      { out: "{d}Downloading ntn 0.23.38 for macOS (arm64)…{/}", wait: 500 },
      { out: "{d}Installing to /usr/local/bin/ntn{/}", wait: 600 },
      { out: "{g}✔{/} Installed ntn 0.23.38" },
      { cmd: "ntn update" },
      { out: "{d}Checking for updates…{/}", wait: 400 },
      { out: "{g}✔{/} ntn is up to date {d}(0.23.38){/}" },
      { cmd: "ntn --version" },
      { out: "ntn 0.23.38" },
    ],
  },
  {
    title: "Log in to Notion",
    body: <>Run <code>ntn login</code> and choose the workspace where you’ll deploy the block.</>,
    segs: [
      { cmd: "ntn login" },
      { out: "{d}Opening your browser to authorize the Notion CLI…{/}", wait: 300 },
      { out: "{d}Waiting for approval…{/}", wait: 900 },
      { out: "{g}✔{/} Logged in as {w}kebin{/}" },
      { out: "{g}✔{/} Default workspace: {c}Lumi Labs{/}" },
    ],
  },
  {
    title: "Scaffold a Worker",
    body: <>Create a Worker from the <code>custom</code> template. It includes a Hello world block that runs without a data source.</>,
    segs: [
      { cmd: "ntn workers new hello-block --template custom" },
      { out: "{g}✔{/} Worker project created", wait: 400 },
      { out: "" },
      { out: "Next steps:" },
      { out: "" },
      { out: "  1. cd hello-block" },
      { out: "  2. npm install" },
      { out: "  3. ntn workers deploy" },
      { cmd: "cd hello-block" },
      { dir: "hello-block" },
      { cmd: "npm install" },
      { pause: 1100 },
      { out: "" },
      { out: "added 182 packages, and audited 183 packages in 6s" },
      { out: "" },
      { out: "41 packages are looking for funding" },
      { out: "  run `npm fund` for details" },
      { out: "" },
      { out: "found {g}0{/} vulnerabilities" },
    ],
  },
  {
    title: "Understand the two parts",
    manual: ["cat src/index.ts", "open blocks/hello-world/src/index.tsx"],
    body: <><code>src/index.ts</code> declares the block for Notion. <code>blocks/hello-world/src/index.tsx</code> is the React frontend. Change the heading to “Hello from my block”.</>,
    segs: [
      { cmd: "cat src/index.ts" },
      { out: "{m}import{/} { Worker } {m}from{/} {y}\"@notionhq/workers\"{/}", wait: 40 },
      { out: "", wait: 40 },
      { out: "{m}const{/} worker = {m}new{/} {c}Worker{/}()", wait: 40 },
      { out: "{m}export default{/} worker", wait: 40 },
      { out: "", wait: 40 },
      { out: "worker.{b}customBlock{/}({y}\"helloWorld\"{/}, {", wait: 40 },
      { out: "  path: {y}\"./blocks/hello-world\"{/},", wait: 40 },
      { out: "  command: {y}\"npx vite build\"{/},", wait: 40 },
      { out: "  output: {y}\"dist\"{/},", wait: 40 },
      { out: "  name: {y}\"Hello world\"{/},", wait: 40 },
      { out: "  icon: { type: {y}\"emoji\"{/}, emoji: {y}\"👋\"{/} },", wait: 40 },
      { out: "  slashCommand: {y}\"hello-world\"{/},", wait: 40 },
      { out: "  grants: [],", wait: 40 },
      { out: "})", wait: 40 },
      { cmd: "sed -i '' 's/>Hello world</>Hello from my block</' blocks/hello-world/src/index.tsx" },
      { cmd: "grep -n \"Hello from\" blocks/hello-world/src/index.tsx" },
      { out: "{g}20{/}:            <h1 id=\"starter-title\">{r}Hello from{/} my block</h1>" },
    ],
  },
  {
    title: "Preview locally",
    body: <>Start the dev shell and open the URL it prints. It reloads the frontend as you save edits.</>,
    visual: "preview",
    segs: [
      { cmd: "ntn workers customblocks dev" },
      { out: "{d}Building Hello world…{/}", wait: 600 },
      { out: "" },
      { out: "  {g}➜{/}  {w}Dev shell:{/} {c}http://localhost:5173/{/}" },
      { out: "  {g}➜{/}  {w}Blocks:{/}    Hello world {d}(helloWorld){/}" },
      { out: "" },
      { out: "{d}Watching for changes… press Ctrl+C to stop{/}" },
    ],
  },
  {
    title: "Deploy the Worker",
    body: <>Publish the Hello world definition to your workspace. For later updates, run <code>ntn workers deploy</code>.</>,
    segs: [
      { out: "^C", wait: 200 },
      { cmd: "ntn workers deploy --name hello-block" },
      { out: "{d}Deploying to workspace:{/} {g}Lumi Labs{/}", wait: 300 },
      { out: "[build:out] Running npm install..." },
      { out: "[build:out] Running npm run build..." },
      { out: "[build:out] Building custom blocks...", wait: 500 },
      { out: "[build:err] {g}✓{/} 38 modules transformed." },
      { out: "[build:err] dist/index.html              0.40 kB │ gzip:  0.27 kB" },
      { out: "[build:err] dist/assets/index.js       196.12 kB │ gzip: 61.80 kB" },
      { out: "[build:out] Creating bundle from dist..." },
      { out: "[build:out] Uploading custom block bundles...", wait: 600 },
      { out: "[build:out] Uploading bundle..." },
      { out: "{g}✔{/} Deployed {w}hello-block{/}", wait: 300 },
      { out: "  Custom block: {w}Hello world{/}  {d}/hello-world{/}" },
    ],
  },
  {
    title: "Insert it into a page",
    body: <>Open a page you can edit, type <code>/hello-world</code>, and select Hello world. You should see “Hello from my block”.</>,
    visual: "notion",
    segs: [],
  },
]

const AGENT_STEPS: Step[] = [
  {
    title: "Start your Coding Agent",
    body: <>Open a terminal in the folder where you keep projects and start your coding agent. This example uses Claude Code: type <code>claude</code>. Any coding agent works the same way.</>,
    segs: [
      { cmd: "claude" },
      { pause: 450 },
      { tui: true },
    ],
  },
  {
    title: "Paste the prompt",
    body: <>Paste the prompt from <strong>Develop locally</strong> and press Enter. Claude reads the Quickstart, sets up <code>ntn</code>, logs in, and asks what to build.</>,
    manual: [DEV_PROMPT],
    manualLabel: "Paste into Claude Code",
    segs: [
      { cmd: `[Pasted text #1 +${PROMPT_LINES} lines]`, paste: true },
      { out: "{o}●{/} I’ll build and deploy a custom page. First, the Quickstart.", wait: 500 },
      { out: "" },
      { out: "{o}●{/} {w}Fetch{/}(https://developers.notion.com/custom-blocks/quickstart)", wait: 400 },
      { out: "  {d}⎿  Received 14.2KB (200 OK){/}", wait: 300 },
      { out: "" },
      { out: "{o}●{/} {w}Bash{/}(ntn update && ntn --version)", wait: 350 },
      { out: "  {d}⎿  ntn is up to date (0.23.38){/}", wait: 300 },
      { out: "" },
      { out: "{o}●{/} {w}Bash{/}(ntn login)", wait: 350 },
      { out: "  {d}⎿  ✔ Logged in as kebin · Lumi Labs{/}", wait: 400 },
      { out: "" },
      { out: "{o}●{/} You’re set up. What should your custom page show?", wait: 300 },
    ],
  },
  {
    title: "Describe what to build",
    body: <>Tell Claude what you want. It scaffolds a Worker, writes the code, checks it, and deploys it to your workspace.</>,
    manual: ["A page that says “Hello from my block”"],
    manualLabel: "Type into Claude Code",
    segs: [
      { cmd: "A page that says “Hello from my block”" },
      { out: "{o}●{/} {w}Bash{/}(ntn workers new hello-block --template custom)", wait: 500 },
      { out: "  {d}⎿  ✔ Worker project created{/}", wait: 300 },
      { out: "" },
      { out: "{o}●{/} {w}Bash{/}(cd hello-block && npm install)", wait: 350 },
      { out: "  {d}⎿  added 182 packages, and audited 183 packages in 6s{/}", wait: 600 },
      { out: "" },
      { out: "{o}●{/} {w}Update{/}(blocks/hello-world/src/index.tsx)", wait: 350 },
      { out: "  {d}⎿  Updated with{/} {g}1 addition{/} {d}and{/} {r}1 removal{/}", wait: 300 },
      { out: "" },
      { out: "{o}●{/} {w}Bash{/}(npm run check)", wait: 350 },
      { out: "  {d}⎿  No type errors{/}", wait: 400 },
      { out: "" },
      { out: "{o}●{/} {w}Bash{/}(ntn workers deploy --name hello-block)", wait: 350 },
      { out: "  {d}⎿  ✔ Deployed hello-block{/}", wait: 900 },
      { out: "" },
      { out: "{o}●{/} Done! {w}Hello world{/} is live. Type /hello-world on any Notion page to add it.", wait: 300 },
    ],
    visual: "notion",
  },
]

type Line = { kind: "cmd"; dir: string; text: string; typing?: boolean } | { kind: "out"; text: string } | { kind: "tui" }

/** Turn a step's segments into terminal lines, starting in `dir`. */
function linesFor(segs: Seg[], startDir: string) {
  let dir = startDir
  const lines: Line[] = []
  for (const s of segs) {
    if ("cmd" in s) lines.push({ kind: "cmd", dir, text: s.cmd })
    else if ("out" in s) lines.push({ kind: "out", text: s.out })
    else if ("dir" in s) dir = s.dir
    else if ("tui" in s) lines.push({ kind: "tui" })
  }
  return { lines, dir }
}


const COLORS: Record<string, string> = { o: "t-orange", g: "t-green", d: "t-dim", b: "t-blue", c: "t-cyan", y: "t-yellow", m: "t-magenta", w: "t-bold", r: "t-red" }
function Ansi({ text }: { text: string }) {
  const parts: ReactNode[] = []
  const re = /\{([ogdbcymwr])\}(.*?)\{\/\}/g
  let last = 0, m: RegExpExecArray | null, k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    parts.push(<span key={k++} className={COLORS[m[1]]}>{m[2]}</span>)
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

/** Selectable commands for a step, so viewers can run them in their own terminal. */
function CommandBox({ step }: { step: Step }) {
  const cmds = step.manual ?? step.segs.flatMap(seg => ("cmd" in seg ? [seg.cmd] : []))
  if (!cmds.length) return null
  const selectAll = (el: HTMLElement) => {
    const range = document.createRange(); range.selectNodeContents(el)
    const sel = window.getSelection(); sel?.removeAllRanges(); sel?.addRange(range)
  }
  return (
    <div className="local-cmds">
      <span className="local-cmds-label">{step.manualLabel ?? "Run it yourself"}</span>
      <pre className={cmds.length === 1 && cmds[0].length > 200 ? "is-long" : undefined} tabIndex={0} aria-label={`Commands for ${step.title}`} onClick={e => { if (!window.getSelection()?.toString()) selectAll(e.currentTarget) }} onFocus={e => selectAll(e.currentTarget)}>{cmds.join("\n")}</pre>
    </div>
  )
}

function Prompt({ dir }: { dir: string }) {
  return <span className="t-prompt">{USER} {dir} % </span>
}

export function LocalTutorial({ guide, onGuide, onDirty }: { guide: Guide; onGuide: (guide: Guide) => void; onDirty?: (dirty: boolean) => void }) {
  const STEPS = guide === "agent" ? AGENT_STEPS : QUICKSTART_STEPS
  const [completed, setCompleted] = useState(0) // steps fully run
  const [running, setRunning] = useState(false)
  const [live, setLive] = useState<Line[]>([]) // lines of the step being animated
  const [liveDir, setLiveDir] = useState("~")
  const termRef = useRef<HTMLDivElement>(null)
  const runRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { runRef.current?.focus({ preventScroll: true }) }, [])
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  const history = useMemo(() => {
    let dir = "~"
    const out: Line[] = []
    for (let i = 0; i < completed; i++) { const r = linesFor(STEPS[i].segs, dir); out.push(...r.lines); dir = r.dir }
    return { lines: out, dir }
  }, [completed, STEPS])

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clear, [])
  useEffect(() => { onDirty?.(completed > 0 || running) }, [completed, running, onDirty])

  const current = Math.min(completed, STEPS.length - 1)
  const finished = completed >= STEPS.length

  const run = useCallback(() => {
    if (running || finished) return
    const step = STEPS[completed]
    if (!step.segs.length) { setCompleted(c => c + 1); return }
    setRunning(true); setLive([]); setLiveDir(history.dir)
    let at = 250
    let dir = history.dir
    const push = (fn: () => void, delay: number) => { at += delay; timers.current.push(setTimeout(fn, at)) }
    for (const s of step.segs) {
      if ("cmd" in s) {
        const d = dir
        push(() => setLive(l => [...l, { kind: "cmd", dir: d, text: "", typing: true }]), 120)
        for (let i = 1; i <= s.cmd.length; i++) {
          const text = s.cmd.slice(0, i)
          push(() => setLive(l => [...l.slice(0, -1), { kind: "cmd", dir: d, text, typing: true }]), s.paste ? 0 : s.cmd.length > 60 ? 9 : 22 + Math.random() * 18)
        }
        if (s.paste) at += 500
        push(() => setLive(l => [...l.slice(0, -1), { kind: "cmd", dir: d, text: s.cmd }]), 260)
      } else if ("out" in s) {
        push(() => setLive(l => [...l, { kind: "out", text: s.out }]), s.wait ?? 70)
      } else if ("dir" in s) {
        dir = s.dir
      } else if ("tui" in s) {
        push(() => setLive(l => [...l, { kind: "tui" }]), 0)
      } else {
        at += s.pause
      }
    }
    // Steps without commands (inserting into a page) finish automatically.
    let next = completed + 1
    while (next < STEPS.length && !STEPS[next].segs.length) next++
    push(() => { setRunning(false); setLive([]); setCompleted(next) }, 350)
  }, [running, finished, completed, history.dir, STEPS])

  const jump = (index: number) => { clear(); setRunning(false); setLive([]); setCompleted(index) }
  const restart = () => jump(0)
  const prev = () => jump(running ? completed : Math.max(0, completed - 1))
  const next = () => { if (running) jump(Math.min(STEPS.length, completed + 1)); else if (!finished) run() }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
      const target = e.target as HTMLElement | null
      if (target && target.closest("button, a, input, textarea")) return
      e.preventDefault(); run()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [run])

  const stepsRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const list = stepsRef.current, li = list?.querySelector<HTMLElement>("li.is-current")
    if (list && li && list.scrollHeight > list.clientHeight) list.scrollTo({ top: li.offsetTop - list.offsetTop - 8, behavior: "smooth" })
  }, [completed])
  useEffect(() => { const t = termRef.current; if (t) t.scrollTop = t.scrollHeight }, [history, live])

  const lines = [...history.lines, ...live]
  const idleDir = running ? liveDir : history.dir
  const previewAt = STEPS.findIndex(step => step.visual === "preview")
  const previewOpen = previewAt >= 0 && ((running && completed === previewAt && live.length > 3) || (!running && completed === previewAt + 1))
  const tuiAt = lines.findIndex(l => l.kind === "tui")
  const inTui = tuiAt >= 0
  const transcript = inTui ? lines.slice(tuiAt + 1) : []
  const typingLine = inTui && transcript.length && transcript[transcript.length - 1].kind === "cmd" && (transcript[transcript.length - 1] as { typing?: boolean }).typing ? transcript[transcript.length - 1] as { text: string } : null
  const showNotion = finished
  const nextLabel = finished ? "Start over" : running ? "Running…" : STEPS[completed].segs.length ? `Run step ${completed + 1}` : "Insert the block"

  return (
    <section className="local" aria-label="Build locally tutorial">
      <aside className="local-steps" ref={stepsRef}>
        <p className="local-kicker">{guide === "agent" ? "Coding agent" : "Quickstart"}</p>
        <h2>{guide === "agent" ? "Build with a coding agent" : "Build locally"}</h2>
        <p className="local-intro">{guide === "agent" ? "Hand the Develop locally prompt to Claude Code and let it build and deploy your block." : "Scaffold a custom block, preview it locally, and add it to a Notion page."}</p>
        {guide === "quickstart"
          ? <button className="guide-button" onClick={() => onGuide("agent")}><span className="guide-spark" aria-hidden="true">{"{}"}</span> Build with Coding Agent</button>
          : <button className="guide-button is-secondary" onClick={() => onGuide("quickstart")}><span aria-hidden="true">←</span> Build step by step instead</button>}
        <ol>
          {STEPS.map((s, i) => (
            <li key={s.title} className={i < completed ? "is-done" : i === current && !finished ? "is-current" : ""}>
              <button onClick={() => jump(i)} aria-current={i === current && !finished ? "step" : undefined}>
                <span className="local-num" aria-hidden="true">{i < completed ? "✓" : i + 1}</span>
                <span className="local-title">{s.title}</span>
              </button>
              {i === current && !finished && <p className="local-body">{s.body}</p>}
              {i === current && !finished && <CommandBox step={s} />}
            </li>
          ))}
        </ol>
        {finished && (
          <div className="local-finish">
            <strong>Your block is live 🎉</strong>
            <p>Share the page to let others use the block. To let teammates add it to their own pages, share the Worker from the Developer Portal.</p>
          </div>
        )}
        <div className="local-actions">
          <button ref={runRef} className="local-run" onClick={finished ? restart : run} disabled={running}>{nextLabel}</button>
          {!running && !finished && <span className="local-hint">or press Enter</span>}
        </div>
      </aside>

      <div className="local-fab" role="group" aria-label="Step navigation">
        <button onClick={prev} disabled={completed === 0 && !running} aria-label="Previous step">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <span className="local-fab-count" aria-live="polite">{Math.min(completed + (running ? 1 : finished ? 0 : 1), STEPS.length)} / {STEPS.length}</span>
        <button onClick={next} disabled={finished} aria-label={running ? "Skip to the end of this step" : "Next step"}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>

      <div className="local-stage">
        <div className={"mac-terminal" + (inTui ? " is-claude" : "")} role="img" aria-label="Terminal">
          <div className="mac-titlebar">
            <span className="mac-lights" aria-hidden="true"><i /><i /><i /></span>
            <span className="mac-title">{inTui ? "kebin — ✳\uFE0E Claude Code — claude — 100×32" : `${idleDir === "~" ? "kebin" : idleDir} — -zsh — 100×32`}</span>
          </div>
          {!inTui && (
            <div className="mac-body" ref={termRef}>
              <div className="t-line t-dim">Last login: Mon Dec 14 11:02:17 on ttys002</div>
              {lines.map((l, i) => l.kind === "cmd"
                ? <div key={i} className="t-line"><Prompt dir={l.dir} /><span className="t-cmd">{l.text}</span>{l.typing && <span className="t-cursor" />}</div>
                : l.kind === "out" ? <div key={i} className="t-line"><Ansi text={l.text} />{"\u200b"}</div> : null)}
              {(running ? live.length === 0 : completed !== previewAt + 1) && <div className="t-line"><Prompt dir={idleDir} /><span className="t-cursor" /></div>}
              {!running && previewAt >= 0 && completed === previewAt + 1 && <div className="t-line"><span className="t-cursor" /></div>}
            </div>
          )}
          {inTui && (
            <div className="claude-screen">
              <div className="mac-body claude-scroll" ref={termRef}>
                <div className="claude-head">
                  <svg className="claude-mascot" viewBox="0 0 22 14" width="66" height="42" aria-hidden="true" shapeRendering="crispEdges">
                    <rect x="2" y="0" width="18" height="10" fill="#d97757" /><rect x="0" y="3" width="2" height="2" fill="#d97757" /><rect x="20" y="3" width="2" height="2" fill="#d97757" />
                    <rect x="6" y="3" width="1.4" height="2.4" fill="#1e1e1e" /><rect x="14.6" y="3" width="1.4" height="2.4" fill="#1e1e1e" />
                    <rect x="3" y="11" width="1.6" height="2.6" fill="#d97757" /><rect x="6" y="11" width="1.6" height="2.6" fill="#d97757" /><rect x="14.4" y="11" width="1.6" height="2.6" fill="#d97757" /><rect x="17.4" y="11" width="1.6" height="2.6" fill="#d97757" />
                  </svg>
                  <div><div><span className="t-bold">Claude Code</span> <span className="t-dim">v2.1.328</span></div><div className="t-dim">Opus 5.5 · API Usage Billing</div><div className="t-dim">/Users/kebin</div></div>
                </div>
                <div className="t-line claude-note">▏ Using Opus 5.5 (from .claude/settings.json) · /model</div>
                {transcript.map((l, i) => l.kind === "cmd"
                  ? (l.typing ? null : <div key={i} className="t-line claude-user">{"> "}<span className="t-cmd">{l.text}</span></div>)
                  : l.kind === "out" ? <div key={i} className="t-line"><Ansi text={l.text} />{"\u200b"}</div> : null)}
                {running && !typingLine && transcript.length > 0 && <div className="t-line claude-working"><span className="t-orange">{"✳\uFE0E"}</span> <span className="t-dim">Working… (esc to interrupt)</span></div>}
              </div>
              <div className="claude-effort">◐ medium · /effort</div>
              <div className="claude-input">
                <span className="claude-caret">❯</span>
                {typingLine
                  ? <span className="t-cmd">{typingLine.text}<span className="t-cursor" /></span>
                  : <span><span className="t-cursor" /><span className="t-dim">Try "write a test for &lt;filepath&gt;"</span></span>}
              </div>
              <div className="claude-foot"><span className="t-yellow">⏵⏵ auto mode on</span> <span className="t-dim">(shift+tab to cycle) · ← for agents</span></div>
            </div>
          )}
        </div>

        {previewOpen && (
          <div className="mac-browser" aria-label="Dev shell preview">
            <div className="mac-titlebar light">
              <span className="mac-lights" aria-hidden="true"><i /><i /><i /></span>
              <span className="mac-url">localhost:5173</span>
            </div>
            <div className="hello-card">
              <span className="hello-wave" aria-hidden="true">👋</span>
              <div><strong>Hello from my block</strong><p>Your custom block is ready to edit.</p></div>
            </div>
          </div>
        )}

        {showNotion && (
          <div className="mac-notion" aria-label="Notion page with the Hello world block">
            <div className="mac-titlebar light">
              <span className="mac-lights" aria-hidden="true"><i /><i /><i /></span>
              <span className="mac-url">Notion — My page</span>
            </div>
            <div className="mini-page">
              <h3>My page</h3>
              <div className="hello-card inserted">
                <span className="hello-wave" aria-hidden="true">👋</span>
                <div><strong>Hello from my block</strong><p>Your custom block is ready to edit.</p></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
