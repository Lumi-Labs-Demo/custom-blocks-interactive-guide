import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { CHIP_IDS, DEMOS, buildSteps, type Demo } from "./demos"
import { Icon, Spinner } from "./icons"
import { EmbeddedDemo } from "./EmbeddedDemo"
import { LocalTutorial, type Guide } from "./LocalTutorial"
import orgArt from "./illustrations/org-chart.png"
import whiteboardArt from "./illustrations/whiteboard.png"
import habitArt from "./illustrations/habit-tracker.png"
import helloArt from "./illustrations/hello-world.png"
import agentIcons from "./illustrations/agent-icons.png"
import developerPrompt from "./developer-prompt.txt?raw"

/**
 * page     → a blank Notion page with "/custom block" typed, waiting for Enter
 * idle     → nothing chosen yet
 * typing   → the chosen prompt is being typed into the composer
 * ready    → the prompt is complete and waiting for the viewer to press send
 * sending  → brief press feedback before the chat opens
 * building → the simulated build is running
 * done     → the build finished and the result can be opened
 */
type Phase = "page" | "idle" | "typing" | "ready" | "sending" | "building" | "done"

export type Host = {
  openPage: (pageId: Demo["pageId"]) => Promise<boolean>
  /** Resolves true when handled, or an error code when the link couldn’t open. */
  openLink: (url: string) => Promise<true | string>
}

const QUICKSTART = "https://developers.notion.com/custom-blocks/quickstart"
const BLOCK_ID = "42b528c5-00f1-8032-9eae-c61f1733a953"
const DEV_PROMPT = developerPrompt.trimEnd()
const TILES = [
  { art: orgArt, title: "Org chart", description: "Visualize your team and how everyone connects", id: "org" },
  { art: whiteboardArt, title: "Whiteboard", description: "Tool for collaborative brainstorming and annotations", id: "whiteboard" },
  { art: habitArt, title: "Habit tracker", description: "Build routines and track your daily progress", id: "habit" },
  { art: helloArt, title: "Hello world", description: "Start with a simple custom block and make it your own", id: "" },
]
function BrickIcon({ size }: { size: number }) {
  return (
    <svg className="brick" width={size} height={size * 0.74} viewBox="0 0 70 52" aria-hidden="true">
      {[[0,0,14],[18,0,30],[52,0,18],[0,18,30],[34,18,36],[0,36,14],[18,36,30],[52,36,18]].map(([x, y, w]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={14} fill="#d44c47" />)}
    </svg>
  )
}

const YOURS = [["🛒", "Groceries"], ["🐙", "Github PRs"], ["🏭", "Agent Factory"], ["🧠", "Second Brain"]]

function formatElapsed(seconds: number) {
  const m = Math.floor(seconds / 60), s = seconds % 60
  return m ? `${m}m ${s}s` : `${s}s`
}

/** Delay before the next character, so the prompt lands with a human rhythm. */
function keyDelay(previous: string) {
  if (previous === "," || previous === ".") return 150 + Math.random() * 90
  if (previous === " ") return 26 + Math.random() * 44
  return 13 + Math.random() * 27 + (Math.random() < 0.04 ? 110 : 0)
}

const DOCS_URL = "https://developers.notion.com/custom-blocks/overview"
const VIDEO_URL = "https://www.youtube.com/watch?v=FJWy6VrY8kI"

function DeveloperView({ onBack, onCopyPrompt, host }: { onBack: () => void; onCopyPrompt: () => void; host: Host }) {
  const [message, setMessage] = useState("")
  const [demoNotice, setDemoNotice] = useState<null | "prompt" | "quickstart">(null)
  const copy = async (text: string, label: string) => {
    try { await navigator.clipboard.writeText(text); setMessage(`${label} copied.`) }
    catch { setMessage(`Couldn’t copy ${label.toLowerCase()}. Select the text and copy it instead.`) }
  }
  const openQuickstart = async () => {
    if ((await host.openLink(QUICKSTART)) !== true) setDemoNotice("quickstart")
  }
  return (
    <div className="developer-view">
      <button className="back-button" onClick={onBack}><Icon name="back" size={18} /> Back</button>
      <div className="developer-inner">
        <img className="agent-icons" src={agentIcons} alt="" />
        <div className="developer-heading">
          <h2 id="developer-title">Deploy with your agent</h2>
          <button className="copy-prompt" onClick={() => { navigator.clipboard?.writeText(DEV_PROMPT).catch(() => {}); onCopyPrompt() }}><Icon name="copy" size={18} /> Copy prompt</button>
        </div>
        <pre className="developer-prompt" tabIndex={0} role="region" aria-label="Developer prompt">{DEV_PROMPT}</pre>
        <p className="quickstart-copy">Rather do it yourself? Read the <button className="quickstart-link" onClick={openQuickstart}>Quickstart</button></p>
        <h2 className="developer-tools">Developer tools</h2>
        <div className="developer-row">
          <div><strong>Local preview</strong><p>Preview local code against real Notion data. Database edits are saved.</p></div>
          <button className="enable-preview" title="Local preview is available in Notion’s developer tools.">Enable</button>
        </div>
        <div className="developer-row block-id">
          <strong>Block ID</strong>
          <button className="copy-id" onClick={() => copy(BLOCK_ID, "Block ID")} aria-label="Copy block ID"><code>{BLOCK_ID}</code><Icon name="copy" size={17} /></button>
        </div>
        <p className="modal-status" role="status">{message}</p>
      </div>
      {demoNotice && (
        <div className="demo-notice-backdrop" onClick={() => setDemoNotice(null)}>
          <div className="demo-notice" role="alertdialog" aria-modal="true" aria-labelledby="demo-notice-title" aria-describedby="demo-notice-text" onClick={e => e.stopPropagation()}>
            <h3 id="demo-notice-title">This is just a demo</h3>
            <p id="demo-notice-text">{demoNotice === "prompt" ? "This prompt is only an example. When you create a custom block yourself, the prompt you get will be different." : "Find the Quickstart at developers.notion.com/custom-blocks/quickstart."}</p>
            <button className="demo-notice-ok" autoFocus onClick={() => setDemoNotice(null)}>Got it</button>
          </div>
        </div>
      )}
    </div>
  )
}

export function App({ theme, host }: { theme: "light" | "dark"; host: Host }) {
  const [phase, setPhase] = useState<Phase>("page")
  const [demo, setDemo] = useState<Demo | null>(null)
  const [run, setRun] = useState(0)
  const [typed, setTyped] = useState("")
  const [active, setActive] = useState(-1)
  const [tick, setTick] = useState(0)
  const [answer, setAnswer] = useState("")
  const [logOpen, setLogOpen] = useState(true)
  const [error, setError] = useState("")
  const [developerOpen, setDeveloperOpen] = useState(false)
  const [sentAt, setSentAt] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [chatMin, setChatMin] = useState(false)
  const [mode, setMode] = useState<"notion" | "local">("notion")
  const [localRun, setLocalRun] = useState(0)
  const [localGuide, setLocalGuide] = useState<Guide>("quickstart")
  const [localDirty, setLocalDirty] = useState(false)
  const [docsOpen, setDocsOpen] = useState<null | { url: string; title: string; code?: string }>(null)
  const [docsCopied, setDocsCopied] = useState(false)
  const openGuide = (guide: Guide) => { reset(); setLocalGuide(guide); setLocalRun(n => n + 1); setMode("local") }
  const rootRef = useRef<HTMLElement>(null)
  const composeRef = useRef<HTMLDivElement>(null)
  const sendRef = useRef<HTMLButtonElement>(null)
  const chatRef = useRef<HTMLDivElement>(null)
  const openRef = useRef<HTMLButtonElement>(null)

  const steps = useMemo(() => (demo ? buildSteps(demo) : []), [demo])
  const finalAnswer = demo ? `The build is complete. Open ${demo.title} to explore the finished Custom UI.` : ""
  const inBuilder = phase === "idle" || phase === "typing" || phase === "ready" || phase === "sending"
  const done = phase === "done"

  // A time-driven pulse keeps the "your turn" cues breathing even where CSS animation is suppressed.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (phase !== "page" && phase !== "idle" && phase !== "ready") { root.style.setProperty("--pulse", "0"); return }
    let frame = 0
    const started = performance.now()
    const paint = (now: number) => {
      root.style.setProperty("--pulse", ((1 - Math.cos(((now - started) * 2 * Math.PI) / 2000)) / 2).toFixed(3))
      frame = requestAnimationFrame(paint)
    }
    frame = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(frame)
  }, [phase])

  // Type the chosen prompt one character at a time.
  useEffect(() => {
    if (phase !== "typing" || !demo) return
    const prompt = demo.prompt
    let i = 0
    let timer: ReturnType<typeof setTimeout>
    const typeNext = () => {
      i += 1
      setTyped(prompt.slice(0, i))
      if (i >= prompt.length) { setPhase("ready"); return }
      timer = setTimeout(typeNext, keyDelay(prompt[i - 1]))
    }
    timer = setTimeout(typeNext, 320)
    return () => clearTimeout(timer)
  }, [phase, demo, run])

  // Brief press feedback, then open the chat.
  useEffect(() => {
    if (phase !== "sending") return
    const timer = setTimeout(() => setPhase("building"), 200)
    return () => clearTimeout(timer)
  }, [phase])

  // Run the build one step at a time.
  useEffect(() => {
    if (phase !== "building") return
    const timers: ReturnType<typeof setTimeout>[] = []
    let at = 150
    steps.forEach((step, index) => {
      timers.push(setTimeout(() => { setActive(index); setTick(0) }, at))
      const ticks = step.ticks ?? []
      ticks.forEach((_, k) => { if (k > 0) timers.push(setTimeout(() => setTick(k), at + (step.ms * k) / ticks.length)) })
      at += step.ms
    })
    timers.push(setTimeout(() => { setActive(steps.length); setPhase("done") }, at))
    return () => timers.forEach(clearTimeout)
  }, [phase, steps])

  // Count the working time while the build runs.
  useEffect(() => {
    if (phase !== "building") return
    const timer = setInterval(() => setElapsed(Math.max(1, Math.round((Date.now() - sentAt) / 1000))), 500)
    return () => clearInterval(timer)
  }, [phase, sentAt])

  // Write the closing message once the build finishes.
  useEffect(() => {
    if (phase !== "done") return
    setElapsed(Math.max(1, Math.round((Date.now() - sentAt) / 1000)))
    setLogOpen(false)
    const words = finalAnswer.split(" ")
    let i = 0
    const timer = setInterval(() => {
      i += 1
      setAnswer(words.slice(0, i).join(" "))
      if (i >= words.length) clearInterval(timer)
    }, 25)
    return () => clearInterval(timer)
  }, [phase, finalAnswer]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the newest activity in view.
  useEffect(() => {
    const chat = chatRef.current
    if (chat) chat.scrollTop = chat.scrollHeight
  }, [active, tick, answer, phase, logOpen])

  useEffect(() => {
    if (phase === "building") rootRef.current?.scrollIntoView({ block: "nearest" })
  }, [phase])

  const answered = done && answer === finalAnswer
  const timeLabel = useMemo(() => new Date(sentAt || Date.now()).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }), [sentAt])

  const choose = (next: Demo) => {
    setDemo(next); setTyped(""); setError(""); setRun(value => value + 1); setPhase("typing")
    requestAnimationFrame(() => {
      composeRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
      sendRef.current?.focus({ preventScroll: true })
    })
  }
  const send = useCallback(() => {
    if (!demo || (phase !== "typing" && phase !== "ready")) return
    setTyped(demo.prompt); setActive(-1); setTick(0); setAnswer(""); setLogOpen(true); setError(""); setSentAt(Date.now()); setElapsed(0); setChatMin(false); setPhase("sending")
  }, [demo, phase])
  const reset = () => {
    setPhase("page"); setDeveloperOpen(false); setDemo(null); setTyped(""); setActive(-1); setTick(0); setAnswer(""); setError(""); setLogOpen(true)
  }
  const skip = () => { setActive(steps.length); setPhase("done") }
  // Clicking the finished block closes the sidebar to reveal the full page.
  const openDemo = () => {
    if (!demo) return
    setError(""); setChatMin(true)
    rootRef.current?.querySelector(".doc")?.scrollTo({ top: 0, behavior: "smooth" })
  }

  // On the blank page, Enter picks "Custom block" from the slash menu.
  const openBuilder = () => setPhase("idle")
  useEffect(() => {
    if (phase !== "page" || mode !== "notion") return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.target instanceof Element && event.target.closest("button, a, input, textarea, dialog")) return
      event.preventDefault()
      openBuilder()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [phase, mode])

  // Enter sends the finished prompt, wherever focus happens to be.
  useEffect(() => {
    if (phase !== "ready") return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.target instanceof Element && event.target.closest("button, a, input, textarea, dialog")) return
      event.preventDefault()
      send()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [phase, send])

  const status = phase === "typing" && demo ? `Typing the prompt for ${demo.title}.`
    : phase === "ready" ? "The prompt is ready. Press send to start the build."
    : phase === "building" ? "Notion AI is building."
    : done && demo ? `${demo.title} is ready.` : ""

  const chatTitle = !demo ? "" : active < 1 && !done ? `Create a custom block: ${demo.prompt}` : `Build ${demo.title} block`
  const inChat = phase === "building" || done

  return (
    <main className="app" data-mode={mode} data-phase={phase} data-theme={theme} data-sidebar={inChat && demo && !chatMin ? "open" : "closed"} ref={rootRef}>
      <header className="topbar">
        <span className="crumb"><BrickIcon size={16} /><span className="crumb-url">ntn.so/custom-blocks-guide</span></span>
        <span className="privacy"><Icon name="lock" size={13} />Private<Icon name="down" size={12} /></span>
        <span className="topbar-spacer" />
        {mode === "notion" && phase === "building" && <button className="ghost-button" onClick={skip}>Skip ahead <Icon name="skip" size={14} /></button>}
        {mode === "notion" && phase !== "page" && <button className="ghost-button" onClick={reset}><Icon name="restart" size={16} /> Start over</button>}
        {mode === "local" && localDirty && <button className="ghost-button" onClick={() => setLocalRun(n => n + 1)}><Icon name="restart" size={16} /> Start over</button>}
        <a className="ghost-button doc-link" href={VIDEO_URL} target="_blank" rel="noreferrer" onClick={async e => { e.preventDefault(); const r = await host.openLink(VIDEO_URL); if (r !== true) setDocsOpen({ url: VIDEO_URL, title: "Video tutorial", code: r }) }}><Icon name="video" size={16} /> Video Tutorial</a>
        <a className="ghost-button doc-link" href={DOCS_URL} target="_blank" rel="noreferrer" onClick={async e => { e.preventDefault(); const r = await host.openLink(DOCS_URL); if (r !== true) setDocsOpen({ url: DOCS_URL, title: "Custom blocks documentation", code: r }) }}><Icon name="book" size={16} /> Documentation</a>
        <div className="mode-switch" role="group" aria-label="Tutorial">
          <button aria-pressed={mode === "notion"} onClick={e => { e.currentTarget.blur(); if (mode !== "notion") { reset(); setMode("notion") } }}>Build on Notion</button>
          <button aria-pressed={mode === "local"} onClick={() => { if (mode !== "local") openGuide("quickstart") }}>Build Locally</button>
        </div>
      </header>
      {docsOpen && (
        <div className="demo-notice-backdrop" onClick={() => { setDocsOpen(null); setDocsCopied(false) }}>
          <div className="demo-notice" role="dialog" aria-modal="true" aria-labelledby="docs-title" onClick={e => e.stopPropagation()}>
            <h3 id="docs-title">{docsOpen.title}</h3>
            <p>{docsOpen.code === "grant_required" ? <>This block needs permission to open <strong>{new URL(docsOpen.url).host}</strong>. Reload the page and approve it when Notion asks, or copy the link below.</> : <>Copy this link and open it in a new tab.</>}</p>
            {docsOpen.code && docsOpen.code !== "grant_required" && <p className="docs-code">Reason: {docsOpen.code}</p>}
            <code className="docs-url">{docsOpen.url}</code>
            <div className="docs-actions">
              <button className="demo-notice-ok is-secondary" onClick={() => { setDocsOpen(null); setDocsCopied(false) }}>Close</button>
              <button className="demo-notice-ok" autoFocus onClick={async () => { try { await navigator.clipboard.writeText(docsOpen.url); setDocsCopied(true) } catch { setDocsCopied(false) } }}>{docsCopied ? "Copied" : "Copy link"}</button>
            </div>
          </div>
        </div>
      )}
      {mode === "local" && <LocalTutorial key={`${localGuide}-${localRun}`} guide={localGuide} onGuide={openGuide} onDirty={setLocalDirty} />}
      <p className="sr-only" role="status">{status}</p>

      <section className="doc" aria-label="Custom Blocks Interactive Tutorial page">
        <div className="doc-inner">
          <div className="doc-icon"><BrickIcon size={78} /></div>
          <h1 className="doc-title">Custom Blocks Interactive Tutorial</h1>
          {phase === "page" && (
            <>
              <div className="slash-line"><span className="slash-query">/custom<span className="caret" aria-hidden="true" /></span></div>
              <div className="slash-menu" role="listbox" aria-label="Filtered results">
                <div className="slash-group">Filtered results</div>
                <div className="slash-item" role="option" aria-selected="false"><span className="slash-icon"><Icon name="custom" size={18} /></span><span className="slash-label">Custom view</span><span className="slash-sub">· Database</span><span className="beta">Beta</span></div>
                <div className="slash-item" role="option" aria-selected="false"><span className="slash-icon"><Icon name="custom" size={18} /></span><span className="slash-label">Custom page</span><span className="beta">Beta</span></div>
                <button className="slash-item is-active discoverable" role="option" aria-selected="true" onClick={openBuilder}>
                  <span className="slash-icon"><Icon name="custom" size={18} /></span><span className="slash-label">Custom block</span><span className="beta">Beta</span>
                </button>
                <div className="slash-foot"><span>Close menu</span><span>esc</span></div>
              </div>
            </>
          )}
          {phase !== "page" && !done && <div className="setup-block"><Icon name="custom" size={20} /><span>Set up custom block</span></div>}
          {done && demo && (
            <div className="built-block">
              <EmbeddedDemo id={demo.id} theme={theme} />
            </div>
          )}
        </div>
      </section>

      {inBuilder && (
        <div className="modal-backdrop">
          <section className={"builder" + (developerOpen ? " is-developer" : "")} role="dialog" aria-label={developerOpen ? "Deploy with your agent" : "Build new custom UI"}>
            <button className="modal-close builder-close" aria-label="Close" onClick={reset}><Icon name="close" size={20} /></button>
            {developerOpen ? <DeveloperView host={host} onBack={() => setDeveloperOpen(false)} onCopyPrompt={() => openGuide("agent")} /> : <>
            <div className="title-line"><h1>Build new custom UI</h1><span className="alpha">Beta</span></div>
            <p className="subtitle">Your data, your interface, your style</p>
            <div className="builder-content">
              <div className="tiles">
                {TILES.map(tile => {
                  const target = DEMOS.find(item => item.id === tile.id)
                  const body = <><img src={tile.art} alt="" /><div><h2>{tile.title}</h2><p>{tile.description}</p></div></>
                  return target
                    ? <button key={tile.title} className={"tile tile-button discoverable" + (demo?.id === target.id ? " selected" : "")} aria-pressed={demo?.id === target.id} disabled={phase === "sending"} onClick={() => choose(target)}>{body}</button>
                    : <article key={tile.title} className="tile">{body}</article>
                })}
              </div>
              <aside className="yours" aria-label="Yours">
                <h2>Yours</h2>
                {YOURS.map(([icon, label]) => <div className="your-item" key={label}><span aria-hidden="true">{icon}</span>{label}</div>)}
                <div className="your-item secondary"><span aria-hidden="true">•••</span>More</div>
                <hr />
                <button className="your-item secondary develop-button discoverable" onClick={() => setDeveloperOpen(true)}><span className="braces" aria-hidden="true">&#123;&#125;</span>Develop locally</button>
                <div className="your-item secondary"><span aria-hidden="true">▤</span>Learn</div>
              </aside>
            </div>
            <div className="compose-area" ref={composeRef}>
              <div className="suggestions" role="group" aria-label="Ideas to build">
                {DEMOS.filter(item => CHIP_IDS.includes(item.id)).map(item => (
                  <button key={item.id} className={"chip discoverable" + (demo?.id === item.id ? " selected" : "")} aria-pressed={demo?.id === item.id} disabled={phase === "sending"} onClick={() => choose(item)}>
                    <span aria-hidden="true">{item.icon}</span>{item.choice}
                  </button>
                ))}
              </div>
              <div className={"composer" + (phase !== "idle" ? " is-active" : "")}>
                <div className={"compose-text" + (typed ? "" : " placeholder")}>
                  {typed || "Or, just describe your idea"}
                  {(phase === "typing" || phase === "ready") && <span className="caret" aria-hidden="true" />}
                </div>
                <div className="compose-toolbar">
                  <div className="toolbar-left"><Icon name="plus" size={20} /><span>Skip all approvals</span></div>
                  <div className="toolbar-right">
                    {phase === "ready" && <span className="send-hint">Press send to start the build</span>}
                    <span className="auto">Auto</span>
                    <span className="mic"><Icon name="mic" size={18} /></span>
                    <button ref={sendRef} className="send" aria-label="Send prompt" disabled={phase === "idle" || phase === "sending"} onClick={send}><Icon name="arrow" size={18} /></button>
                  </div>
                </div>
              </div>
            </div>
            </>}
          </section>
        </div>
      )}

      {inChat && demo && chatMin && (
        <button className="chat-pill" onClick={() => setChatMin(false)}><span className="ai-mark"><Icon name="sparkle" size={14} /></span><span>{chatTitle}</span><Icon name="up" size={14} /></button>
      )}
      {inChat && demo && !chatMin && (
        <aside className="chat-panel chat-sidebar" aria-label="Notion AI chat sidebar">
          <div className="chat-head">
            <span className="ai-mark"><Icon name="sparkle" size={15} /></span>
            <strong title={chatTitle}>{chatTitle}</strong><Icon name="down" size={14} />
            <span className="chat-tools" aria-hidden="true"><Icon name="edit" size={16} /><Icon name="more" size={16} /></span><button className="chat-min" aria-label="Close sidebar" title="Close sidebar" onClick={() => setChatMin(true)}><Icon name="close" size={16} /></button>
          </div>
          <div className="chat-scroll" ref={chatRef}>
            <div className="chat-stamp">Notion AI · {timeLabel}</div>
            <div className="user-message">
              <div>Create a custom block:</div>
              <p>{demo.prompt}</p>
              <div className="target">Target block: <span><BrickIcon size={14} /> Custom Blocks - Untitled</span></div>
            </div>
            {active < 0 && !done ? (
              <div className="work-title is-working connecting"><span>Connecting the details</span></div>
            ) : (
              <button className={"work-title" + (done ? "" : " is-working")} aria-expanded={logOpen} onClick={() => setLogOpen(open => !open)}>
                <span>{done ? `Worked for ${formatElapsed(elapsed)}` : `Working for ${formatElapsed(elapsed)}`}</span><span className={"work-chevron" + (logOpen ? "" : " is-closed")}><Icon name="down" size={14} /></span>
              </button>
            )}
            {logOpen && active >= 0 && (
              <div className="activity-log">
                {steps.slice(0, Math.min(active + 1, steps.length)).map((step, index) => {
                  const running = index === active && !done
                  return (
                    <div className={"activity-row" + (running ? " is-running" : "")} key={step.label}>
                      {running ? <Spinner /> : <Icon name={step.icon} size={15} />}
                      <span className="activity-text">{step.label}{running && step.ticks && <code>{step.ticks[Math.min(tick, step.ticks.length - 1)]}</code>}</span>
                    </div>
                  )
                })}
              </div>
            )}
            {done && (
              <div className="completion">
                <p>{answer}</p>
                {answered && (
                  <>
                    <button ref={openRef} className="page-link" onClick={openDemo}><span aria-hidden="true">{demo.icon}</span><span>{demo.title}</span><Icon name="open" size={14} /></button>
                    <div className="message-actions"><Icon name="copy" size={15} /><Icon name="plus" size={15} /><span>{timeLabel}</span></div>
                  </>
                )}
              </div>
            )}
            {error && <p className="error" role="alert">{error}</p>}
          </div>
          <div className="chat-compose" aria-hidden="true">
            <div className="chat-placeholder"><span className="chat-caret" />Ask Notion AI</div>
            <div className="compose-toolbar">
              <div className="toolbar-left chat-toolbar-left"><Icon name="plus" size={18} /><Icon name="warning" size={18} /></div>
              <div className="toolbar-right"><span className="auto">Auto</span><span className="mic"><Icon name="mic" size={17} /></span><span className={"send-static" + (done ? "" : " is-busy")}><Icon name={done ? "arrow" : "stop"} size={16} /></span></div>
            </div>
          </div>
        </aside>
      )}
    </main>
  )
}
