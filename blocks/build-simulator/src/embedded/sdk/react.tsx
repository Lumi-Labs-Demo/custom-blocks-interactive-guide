// @ts-nocheck
import { useMemo, useSyncExternalStore, type ReactNode } from "react"
import { host, pageData, pageRef, subscribe } from "./host"

export function NotionCustomBlock({ children }: { children: ReactNode }) { return <>{children}</> }
export function useTheme() { return useSyncExternalStore(subscribe, () => host.theme) }

const IN_PROGRESS_OUT = /^(not started|new idea|backlog|planning|planned|done|complete|completed|launched|shipped|cancel+ed|archived)$/i
function matches(row: any, filter: any): boolean {
  if (!filter) return true
  if (filter.and) return filter.and.every((f: any) => matches(row, f))
  if (filter.or) return filter.or.some((f: any) => matches(row, f))
  const groups = filter.status?.groupEquals
  if (groups && filter.key) {
    const name = row.props[filter.key]?.status?.name ?? ""
    if (groups.includes("In progress")) return !IN_PROGRESS_OUT.test(name)
    if (groups.includes("Complete")) return /done|complete|launched|shipped/i.test(name)
    return true
  }
  return true
}
export function useQuerySubscription(query: any, options: any = {}) {
  const version = useSyncExternalStore(subscribe, () => host.version)
  const key = query?.source ?? ""
  return useMemo(() => {
    const rows = (host.rows.get(key) ?? []).filter(r => matches(r, query?.args?.filter)).slice(0, options.limit ?? 999)
    return { status: "success", items: rows.map(r => { r.source = key; return { page: pageRef(key, r), data: pageData(r) } }), hasMore: false, error: undefined, refresh() {} }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, key, JSON.stringify(query?.args ?? null), options.limit])
}
const viewerUser = { getName: async () => ({ status: "success", name: "kebin" }), getAvatarUrl: async () => ({ status: "success", avatarUrl: "" }) }
export function useViewer() { return { status: "success", type: "user", user: viewerUser } }
