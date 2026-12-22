// @ts-nocheck
import { NotionCustomBlock, useTheme } from '@notionhq/custom-blocks/react'
import { getEmbedRoot } from "../sdk/host"
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import ReactDOM from 'react-dom/client'

type Row = { date: string; revenue: number; core: number; ubp: number; infra: number; tokens: number }
type Scope = 'External AI' | 'Core AI'
type Mode = 'dark' | 'light'

// Weekly figures in $M; tokens in trillions.
const dates = ['Aug 17','Aug 24','Aug 31','Sep 7','Sep 14','Sep 21','Sep 28','Oct 5','Oct 12','Oct 19','Oct 26','Nov 2','Nov 9','Nov 16','Nov 23']
const core = [1.28,1.30,1.42,1.53,1.21,1.06,1.18,1.14,1.02,.96,.91,.80,.64,.55,.48]
const ubp = [.19,.18,.21,.22,.20,.18,.19,.19,.18,.18,.17,.16,.15,.14,.13]
const revenue = [4.8,4.82,4.84,4.86,4.9,4.94,4.96,4.99,5.04,5.08,5.11,5.15,5.19,5.23,5.27]
const tokens = [1.05,1.09,1.11,1.12,1.24,1.31,1.34,1.40,1.46,1.53,1.58,1.64,1.71,1.79,1.84]
const data: Row[] = dates.map((date, i) => ({ date, revenue: revenue[i], core: core[i], ubp: ubp[i], infra: .08, tokens: tokens[i] }))

const TARGET = 75, STRETCH = 85
const total = (r: Row, s: Scope) => s === 'External AI' ? r.core + r.ubp + r.infra : r.core
const external = (r: Row) => total(r, 'External AI')
const margin = (r: Row, s: Scope) => 100 * (1 - total(r, s) / r.revenue)
const headroom = (r: Row, s: Scope) => (1 - TARGET / 100) * r.revenue - total(r, s)
const perToken = (r: Row) => (r.core + r.ubp) / r.tokens
const minus = '−'
const money = (n: number) => { const a = Math.abs(n), s = n < 0 ? minus : ''; return a >= 1 ? `${s}$${a.toFixed(2)}M` : `${s}$${Math.round(a * 1000)}k` }
const axisMoney = (n: number) => `${n < 0 ? minus : ''}$${Math.abs(n).toFixed(Math.abs(n) % 1 ? 1 : 0)}M`
const percent = (n: number) => `${n.toFixed(1)}%`
const signed = (n: number, unit: string, digits = 1) => `${n >= 0 ? '+' : minus}${Math.abs(n).toFixed(digits)}${unit}`

const palettes = {
  dark: { blue: '#5e9fe8', green: '#4fb487', orange: '#de9255', gray: '#7d7c78', amber: '#e4b04a', red: '#e97366', grid: 'rgba(255,255,255,.08)', zero: 'rgba(255,255,255,.32)', bg: '#191919' },
  light: { blue: '#2783de', green: '#3e9a69', orange: '#d5803b', gray: '#a3a19c', amber: '#c08a12', red: '#e56458', grid: '#ecebe9', zero: '#b9b7b3', bg: '#ffffff' },
}
type Palette = typeof palettes.dark
const PaletteContext = createContext<Palette>(palettes.dark)

const MODE_KEY = 'ai-kpis-dashboard-mode'
const readOverride = (): Mode | null => { try { const v = localStorage.getItem(MODE_KEY); return v === 'light' || v === 'dark' ? v : null } catch { return null } }

function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setWidth(Math.round(el.getBoundingClientRect().width))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width]
}

function ModeToggle({ mode, onToggle }: { mode: Mode; onToggle: () => void }) {
  const next = mode === 'dark' ? 'light' : 'dark'
  return <button type="button" className="icon-btn" onClick={onToggle} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{mode === 'dark'
      ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></>
      : <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />}</svg>
  </button>
}

function Segmented<T extends string | number>({ label, options, value, onChange, render }: { label: string; options: T[]; value: T; onChange: (v: T) => void; render?: (v: T) => string }) {
  return <div className="seg" role="group" aria-label={label}>{options.map(o =>
    <button key={o} type="button" aria-pressed={value === o} className={value === o ? 'active' : ''} onClick={() => onChange(o)}>{render ? render(o) : String(o)}</button>)}
  </div>
}

function Spark({ values, tint }: { values: number[]; tint: string }) {
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1
  const y = (v: number) => 34 - (v - min) / span * 28
  const pts = values.map((v, i) => `${(i / (values.length - 1) * 200).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  return <svg className="spark" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true">
    <polygon points={`0,40 ${pts} 200,40`} fill={tint} opacity=".12" />
    <polyline points={pts} fill="none" stroke={tint} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
  </svg>
}

type Tone = 'good' | 'bad' | 'neutral'
function Card({ label, value, change, tone, values, tint, hero }: { label: string; value: string; change: string; tone: Tone; values: number[]; tint: string; hero?: boolean }) {
  const arrow = change.startsWith(minus) ? '↓' : '↑'
  return <div className={`card${hero ? ' hero' : ''}`}>
    <div className="card-label">{label}</div>
    <div className="value">{value}</div>
    <div className={`delta ${tone}`}><span aria-hidden="true">{arrow}</span> {change.replace(/^[+−]/, '')}<span className="wow"> vs last week</span></div>
    <Spark values={values} tint={tint} />
  </div>
}

type Tip = { title: string; items: { label: string; value: string; color?: string }[] }
function ChartFrame({ rows, height, ticks, domain, fmt, children, tip, label, zeroLine }: {
  rows: Row[]; height: number; ticks: number[]; domain: [number, number]; fmt: (n: number) => string; label: string; zeroLine?: boolean
  tip: (i: number) => Tip
  children: (g: { x: (i: number) => number; y: (v: number) => number; band: number; hover: number | null; x0: number; x1: number }) => ReactNode
}) {
  const color = useContext(PaletteContext)
  const [ref, w] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const L = 52, R = 8, T = 10, B = 28, pw = Math.max(1, w - L - R), ph = height - T - B
  const n = rows.length, band = pw / n
  const x = (i: number) => L + band * (i + .5)
  const y = (v: number) => T + (domain[1] - v) / (domain[1] - domain[0]) * ph
  const every = Math.max(1, Math.ceil(64 / band))
  const onMove = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.floor((e.clientX - r.left - L) / band)
    setHover(i >= 0 && i < n ? i : null)
  }, [band, n])
  const t = hover === null ? null : tip(hover)
  const tipLeft = hover === null ? 0 : (x(hover) + band / 2 + 192 <= w ? x(hover) + band / 2 + 8 : Math.max(0, x(hover) - band / 2 - 188))
  return <div className="chart-frame" ref={ref} style={{ height }}>
    {w > 0 && <svg width={w} height={height} role="img" aria-label={label} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
      {ticks.map(v => <g key={v}>
        <line x1={L} x2={w - R} y1={y(v)} y2={y(v)} stroke={zeroLine && v === 0 ? color.zero : color.grid} />
        <text x={L - 8} y={y(v) + 4} textAnchor="end" className="axis">{fmt(v)}</text>
      </g>)}
      {hover !== null && <rect x={L + band * hover} y={T} width={band} height={ph} className="hover-band" />}
      {children({ x, y, band, hover, x0: L, x1: w - R })}
      {rows.map((r, i) => (n - 1 - i) % every === 0 && <text key={r.date} x={x(i)} y={height - 8} textAnchor={i === n - 1 && band < 40 ? 'end' : 'middle'} className="axis">{r.date}</text>)}
    </svg>}
    {t && <div className="tip" style={{ left: tipLeft }} role="status">
      <div className="tip-title">Week of {t.title}</div>
      {t.items.map(it => <div className="tip-row" key={it.label}><span>{it.color && <i style={{ background: it.color }} />}{it.label}</span><b>{it.value}</b></div>)}
    </div>}
  </div>
}

function LineChart({ rows, values, domain, ticks, fmt, tint, label, name, targets = [], height = 240, valueFmt }: {
  rows: Row[]; values: number[]; domain: [number, number]; ticks: number[]; fmt: (n: number) => string; tint: string; label: string; name: string
  targets?: { value: number; label: string; color: string }[]; height?: number; valueFmt: (n: number) => string
}) {
  const color = useContext(PaletteContext)
  return <ChartFrame rows={rows} height={height} ticks={ticks} domain={domain} fmt={fmt} label={label}
    tip={i => ({ title: rows[i].date, items: [{ label: name, value: valueFmt(values[i]), color: tint }] })}>
    {({ x, y, hover, x0, x1 }) => <>
      {targets.map(t => <g key={t.label}>
        <line x1={x0} x2={x1} y1={y(t.value)} y2={y(t.value)} stroke={t.color} strokeWidth="1.5" strokeDasharray="5 5" />
      </g>)}
      <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={tint} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />
      {values.map((v, i) => (hover === i || i === values.length - 1) && <circle key={i} cx={x(i)} cy={y(v)} r="4" fill={tint} stroke={color.bg} strokeWidth="2" />)}
    </>}
  </ChartFrame>
}

function CostBars({ rows, scope }: { rows: Row[]; scope: Scope }) {
  const color = useContext(PaletteContext)
  const parts = (r: Row) => scope === 'External AI'
    ? [{ v: r.core, c: color.blue, label: 'Core AI' }, { v: r.ubp, c: color.orange, label: 'Other AI' }, { v: r.infra, c: color.gray, label: 'AI infrastructure' }]
    : [{ v: r.core, c: color.blue, label: 'Core AI' }]
  return <ChartFrame rows={rows} height={240} ticks={[0, .5, 1, 1.5, 2]} domain={[0, 2]} fmt={axisMoney} label={`Weekly ${scope} cost by category. Exact values are in the weekly data table.`}
    tip={i => ({ title: rows[i].date, items: [...parts(rows[i]).map(p => ({ label: p.label, value: money(p.v), color: p.c })), ...(scope === 'External AI' ? [{ label: 'Total', value: money(total(rows[i], scope)) }] : [])] })}>
    {({ x, y, band }) => rows.map((r, i) => {
      const bw = Math.min(36, band * .62); let cum = 0
      return <g key={r.date}>{parts(r).map((p, j, arr) => {
        const y1 = y(cum + p.v), h = y(cum) - y1; cum += p.v
        return <rect key={j} x={x(i) - bw / 2} y={y1 + (j < arr.length - 1 ? 1 : 0)} width={bw} height={Math.max(0, h - (j < arr.length - 1 ? 1 : 0))} rx={j === arr.length - 1 ? 2 : 0} fill={p.c} />
      })}</g>
    })}
  </ChartFrame>
}

function HeadroomBars({ rows, scope }: { rows: Row[]; scope: Scope }) {
  const color = useContext(PaletteContext)
  return <ChartFrame rows={rows} height={220} ticks={[-.5, 0, .5]} domain={[-.75, .75]} fmt={axisMoney} zeroLine label="Weekly headroom to the FY27 cost ceiling. Exact values are in the weekly data table."
    tip={i => { const h = headroom(rows[i], scope); return { title: rows[i].date, items: [{ label: h >= 0 ? 'Under ceiling' : 'Over ceiling', value: money(h), color: h >= 0 ? color.green : color.red }, { label: 'Cost ceiling', value: money(.25 * rows[i].revenue) }] } }}>
    {({ x, y, band }) => rows.map((r, i) => {
      const h = headroom(r, scope), bw = Math.min(36, band * .62)
      return <rect key={r.date} x={x(i) - bw / 2} y={Math.min(y(h), y(0))} width={bw} height={Math.max(1, Math.abs(y(h) - y(0)))} rx="2" fill={h >= 0 ? color.green : color.red} />
    })}
  </ChartFrame>
}

function Legend({ items }: { items: { color: string; label: string; line?: boolean; dashed?: boolean }[] }) {
  return <div className="legend">{items.map(i => <span key={i.label}><i className={i.dashed ? 'dashed' : i.line ? 'line' : 'swatch'} style={i.dashed ? { borderColor: i.color } : { background: i.color }} />{i.label}</span>)}</div>
}

function App() {
  const notionTheme = useTheme()
  const [override, setOverride] = useState<Mode | null>(readOverride)
  const mode: Mode = override ?? (notionTheme === 'light' ? 'light' : 'dark')
  const color = palettes[mode]
  useEffect(() => { getEmbedRoot()?.setAttribute("data-mode", mode) }, [mode])
  const toggleMode = () => {
    const next: Mode = mode === 'dark' ? 'light' : 'dark'
    const value = next === notionTheme ? null : next
    setOverride(value)
    try { value ? localStorage.setItem(MODE_KEY, value) : localStorage.removeItem(MODE_KEY) } catch { /* storage unavailable */ }
  }

  const [scope, setScope] = useState<Scope>('External AI')
  const [weeks, setWeeks] = useState(15)
  const rows = data.slice(-weeks)
  const last = rows.at(-1)!, prev = rows.at(-2)!
  const m = margin(last, scope), pm = margin(prev, scope)
  const ms = rows.map(r => margin(r, scope))
  const pct = (a: number, b: number) => (a / b - 1) * 100
  const costTone = (d: number): Tone => d <= 0 ? 'good' : 'bad'
  const extChange = pct(external(last), external(prev)), coreChange = pct(last.core, prev.core), revChange = pct(last.revenue, prev.revenue)
  const gap = m - TARGET

  return <PaletteContext.Provider value={color}><main>
    <header>
      <div className="title">
        <div className="eyebrow">Lumi Labs <span aria-hidden="true">/</span> Analytics</div>
        <h1>AI KPIs</h1>
        <p>{scope} cost and margin · {weeks} weeks ending {last.date}, 2026</p>
      </div>
      <div className="controls">
        <Segmented label="AI cost scope" options={['External AI', 'Core AI'] as Scope[]} value={scope} onChange={setScope} />
        <Segmented label="Time range" options={[6, 12, 15]} value={weeks} onChange={setWeeks} render={n => `${n}w`} />
        <ModeToggle mode={mode} onToggle={toggleMode} />
      </div>
    </header>

    <section className="cards" aria-label={`Key metrics for the week of ${last.date}`}>
      <Card hero label={`AI margin · ${scope}`} value={percent(m)} change={signed(m - pm, ' pts')} tone={m >= pm ? 'good' : 'bad'} values={ms} tint={color.blue} />
      <Card label="vs FY27 target (75%)" value={signed(gap, ' pts')} change={signed(m - pm, ' pts')} tone={gap >= 0 ? 'good' : 'bad'} values={ms.map(v => v - TARGET)} tint={gap >= 0 ? color.green : color.red} />
      <Card label="External AI cost" value={money(external(last))} change={signed(extChange, '%')} tone={costTone(extChange)} values={rows.map(external)} tint={color.orange} />
      <Card label="Core AI cost" value={money(last.core)} change={signed(coreChange, '%')} tone={costTone(coreChange)} values={rows.map(r => r.core)} tint={color.blue} />
      <Card label="Revenue" value={money(last.revenue)} change={signed(revChange, '%')} tone={revChange >= 0 ? 'good' : 'bad'} values={rows.map(r => r.revenue)} tint={color.green} />
    </section>

    <h2 className="section-label">Margin</h2>
    <section className="panel">
      <div className="panel-head"><h3>AI margin vs target</h3><p>1 − {scope} cost ÷ revenue. FY27 target is 75%; FY28 preliminary target is 85%.</p></div>
      <LineChart rows={rows} values={ms} domain={[55, 95]} ticks={[55, 65, 75, 85, 95]} fmt={n => `${n}%`} valueFmt={percent} name="AI margin" tint={color.blue}
        label={`AI margin by week, from ${percent(ms[0])} on ${rows[0].date} to ${percent(m)} on ${last.date}. Exact values are in the weekly data table.`}
        targets={[{ value: TARGET, label: 'FY27 target', color: color.green }, { value: STRETCH, label: 'FY28 preliminary', color: color.amber }]} />
      <Legend items={[{ label: 'AI margin', color: color.blue, line: true }, { label: 'FY27 target · 75%', color: color.green, dashed: true }, { label: 'FY28 preliminary · 85%', color: color.amber, dashed: true }]} />
    </section>

    <div className="grid-2">
      <section className="panel">
        <div className="panel-head"><h3>{scope} cost</h3><p>{scope === 'External AI' ? 'Core AI, other AI, and AI infrastructure.' : 'Core AI model spend only.'}</p></div>
        <CostBars rows={rows} scope={scope} />
        <Legend items={scope === 'External AI' ? [{ label: 'Core AI', color: color.blue }, { label: 'Other AI', color: color.orange }, { label: 'AI infrastructure', color: color.gray }] : [{ label: 'Core AI', color: color.blue }]} />
      </section>
      <section className="panel">
        <div className="panel-head"><h3>Headroom to FY27 target</h3><p>Cost ceiling (25% of revenue) minus {scope} cost.</p></div>
        <HeadroomBars rows={rows} scope={scope} />
        <Legend items={[{ label: 'Under ceiling', color: color.green }, { label: 'Over ceiling', color: color.red }]} />
      </section>
    </div>

    <h2 className="section-label">Volume and price</h2>
    <div className="grid-2">
      <section className="panel">
        <div className="panel-head"><h3>Revenue</h3><p>Weekly revenue used to calculate margin.</p></div>
        <LineChart rows={rows} values={rows.map(r => r.revenue)} domain={[4.6, 5.4]} ticks={[4.6, 4.8, 5, 5.2, 5.4]} fmt={n => `$${n.toFixed(1)}M`} valueFmt={money} name="Revenue" tint={color.green} height={200}
          label={`Weekly revenue, from ${money(rows[0].revenue)} to ${money(last.revenue)}.`} />
      </section>
      <section className="panel">
        <div className="panel-head"><h3>Cost per 1M tokens</h3><p>Core AI and other AI cost ÷ tokens. Excludes infrastructure.</p></div>
        <LineChart rows={rows} values={rows.map(perToken)} domain={[0, 1.6]} ticks={[0, .4, .8, 1.2, 1.6]} fmt={n => `$${n.toFixed(2)}`} valueFmt={n => `$${n.toFixed(2)}`} name="Cost per 1M tokens" tint={color.orange} height={200}
          label={`Cost per million tokens, from $${perToken(rows[0]).toFixed(2)} to $${perToken(last).toFixed(2)}.`} />
      </section>
    </div>

    <details>
      <summary>Weekly data</summary>
      <div className="table-wrap"><table>
        <thead><tr><th scope="col">Week of</th><th scope="col">Revenue</th><th scope="col">Core AI</th><th scope="col">Other AI</th><th scope="col">Infra</th><th scope="col">{scope} cost</th><th scope="col">Margin</th><th scope="col">Headroom</th><th scope="col">Tokens</th></tr></thead>
        <tbody>{rows.slice().reverse().map(r => <tr key={r.date}><th scope="row">{r.date}</th><td>{money(r.revenue)}</td><td>{money(r.core)}</td><td>{money(r.ubp)}</td><td>{money(r.infra)}</td><td>{money(total(r, scope))}</td><td>{percent(margin(r, scope))}</td><td className={headroom(r, scope) >= 0 ? 'good' : 'bad'}>{money(headroom(r, scope))}</td><td>{r.tokens.toFixed(2)}T</td></tr>)}</tbody>
      </table></div>
    </details>
  </main></PaletteContext.Provider>
}

export { App }
