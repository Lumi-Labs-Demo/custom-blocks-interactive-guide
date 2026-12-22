// @ts-nocheck
/** In-page stand-in for the Notion host, used by the embedded demo blocks. */
type Listener = () => void
const listeners = new Set<Listener>()
export const host = { theme: "light" as "light" | "dark", root: null as HTMLElement | null, rows: new Map<string, any[]>(), version: 0 }
export function subscribe(fn: Listener) { listeners.add(fn); return () => listeners.delete(fn) }
export function notify() { host.version++; listeners.forEach(fn => fn()) }
export function setTheme(theme: "light" | "dark") { if (host.theme !== theme) { host.theme = theme; notify() } }
export function getEmbedRoot() { return host.root }
export function loadRows(data: Record<string, any[]>) { for (const [key, rows] of Object.entries(data)) if (!host.rows.has(key)) host.rows.set(key, rows.map(r => ({ ...r, props: { ...r.props } }))) }

function plain(items: any[] = []) { return items.map(i => ({ ...i, plainText: i.plainText ?? i.text?.content ?? "" })) }
function normalize(write: any) {
  if (!write) return write
  if (write.type === "title") return { type: "title", title: plain(write.title) }
  if (write.type === "rich_text") return { type: "rich_text", richText: plain(write.richText) }
  return write
}
export function pageData(row: any) {
  const get = (k: string) => (row.props[k] ? { id: k, ...row.props[k] } : null)
  return {
    object: "page", parent: { type: "data_source", dataSourceKey: row.source }, createdBy: null, lastEditedBy: null,
    createdTime: row.createdTime ?? null, lastEditedTime: row.lastEditedTime ?? null, icon: row.icon ?? null, cover: null,
    url: row.url ?? null, publicUrl: null, isArchived: false, inTrash: false,
    getPropertyByKey: get, getPropertyById: get,
    getPropertiesByKey: () => Object.fromEntries(Object.keys(row.props).map(k => [k, get(k)])),
    getPropertiesById: () => Object.fromEntries(Object.keys(row.props).map(k => [k, get(k)])),
  }
}
export function pageRef(source: string, row: any): any {
  const ref = {
    target: { pageId: row.id, dataSourceKey: source },
    async get() { return { status: "success", page: ref, data: pageData(row) } },
    async updateByKey(args: any = {}) {
      for (const [k, v] of Object.entries(args.properties ?? {})) row.props[k] = normalize(v)
      if (args.icon) row.icon = args.icon
      row.lastEditedTime = new Date().toISOString(); notify()
      return { status: "success", page: ref, data: pageData(row) }
    },
    async update(args: any) { return ref.updateByKey(args) },
    async archive() { host.rows.set(source, (host.rows.get(source) ?? []).filter(r => r !== row)); notify(); return { status: "success" } },
  }
  return ref
}
export function createRow(source: string, properties: any) {
  const row = { id: crypto.randomUUID(), source, createdTime: new Date().toISOString(), props: {} as any }
  for (const [k, v] of Object.entries(properties ?? {})) row.props[k] = normalize(v)
  host.rows.set(source, [row, ...(host.rows.get(source) ?? [])]); notify()
  return row
}
