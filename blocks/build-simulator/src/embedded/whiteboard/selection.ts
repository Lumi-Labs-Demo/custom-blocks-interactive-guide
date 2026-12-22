// @ts-nocheck
import type { BoardItem, Point } from "./model"

export type Rect = { x: number; y: number; width: number; height: number }

export function rectangleBetween(a: Point, b: Point): Rect {
  return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), width: Math.abs(b[0] - a[0]), height: Math.abs(b[1] - a[1]) }
}

function inRect([x, y]: Point, r: Rect): boolean {
  return x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height
}

/** Liang–Barsky clipping: detects crossing even if both endpoints are outside. */
function segmentTouchesRect(a: Point, b: Point, r: Rect): boolean {
  let t0 = 0, t1 = 1
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const p = [-dx, dx, -dy, dy]
  const q = [a[0] - r.x, r.x + r.width - a[0], a[1] - r.y, r.y + r.height - a[1]]
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return false; continue }
    const t = q[i] / p[i]
    if (p[i] < 0) t0 = Math.max(t0, t)
    else t1 = Math.min(t1, t)
    if (t0 > t1) return false
  }
  return true
}

/** A marquee selects touched notes and strokes, not a line's empty bounding box. */
export function marqueeTouchesItem(rect: Rect, item: BoardItem): boolean {
  if (item.type === "sticky") {
    return item.x <= rect.x + rect.width && item.x + item.width >= rect.x && item.y <= rect.y + rect.height && item.y + item.height >= rect.y
  }
  const pad = Math.max(1, item.strokeWidth / 2)
  const r = { x: rect.x - pad, y: rect.y - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }
  const points = item.points.map(([x, y]) => [x + item.x, y + item.y] as Point)
  if (points.length === 1) return inRect(points[0], r)
  return points.some((p, i) => i > 0 && segmentTouchesRect(points[i - 1], p, r))
}

/** Keep a group together when it hits any edge of the finite canvas. */
export function clampGroupDelta(items: BoardItem[], dx: number, dy: number, worldWidth: number, worldHeight: number): Point {
  if (!items.length) return [0, 0]
  const minX = Math.min(...items.map(i => i.x)), minY = Math.min(...items.map(i => i.y))
  const maxX = Math.max(...items.map(i => i.x + i.width)), maxY = Math.max(...items.map(i => i.y + i.height))
  return [Math.max(-minX, Math.min(dx, worldWidth - maxX)) || 0, Math.max(-minY, Math.min(dy, worldHeight - maxY)) || 0]
}
