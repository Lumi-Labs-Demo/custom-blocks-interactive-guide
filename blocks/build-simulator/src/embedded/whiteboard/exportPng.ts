// @ts-nocheck
import type { BoardItem, ItemColor, Point } from "./model";
import { arrowHead, smoothPath, stickyRotation } from "./geometry";

// Export uses a light paper palette so ink remains legible regardless of theme.
const fills: Record<ItemColor, string> = { yellow: "#fff1bd", blue: "#dceeff", pink: "#fbe2ec", green: "#def1e3", purple: "#ece1f6", red: "#fbe1dc", gray: "#eeeeec" };
const inks: Record<ItemColor, string> = { gray: "#292929", blue: "#287bb8", red: "#c34e40", green: "#438961", purple: "#8860a6", yellow: "#a67c00", pink: "#b84f81" };

function textLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
 const lines: string[] = [];
 for (const paragraph of text.split("\n")) {
  if (!paragraph) { lines.push(""); continue; }
  let line = "";
  // Preserve whitespace and break long words, including text without spaces.
  for (const token of paragraph.match(/\S+\s*|\s+/gu) ?? []) {
   if (line && ctx.measureText(line + token).width > maxWidth) { lines.push(line.trimEnd()); line = ""; }
   for (const char of token) {
    if (line && ctx.measureText(line + char).width > maxWidth) { lines.push(line.trimEnd()); line = ""; }
    line += char;
   }
  }
  lines.push(line.trimEnd());
 }
 return lines;
}

export function renderBoardPng(items: BoardItem[]): HTMLCanvasElement {
 if (!items.length) throw new Error("Add something to the board before exporting.");
 // Padding accounts for note rotation, arrowheads and shadows.
 const padding = 48;
 const minX = Math.min(...items.map(i => i.x)) - padding;
 const minY = Math.min(...items.map(i => i.y)) - padding;
 const maxX = Math.max(...items.map(i => i.x + i.width)) + padding;
 const maxY = Math.max(...items.map(i => i.y + i.height)) + padding;
 const w = Math.max(1, maxX - minX), h = Math.max(1, maxY - minY);
 const scale = Math.min(2, 8192 / w, 8192 / h, Math.sqrt(32000000 / (w * h)));
 const canvas = document.createElement("canvas");
 canvas.width = Math.ceil(w * scale); canvas.height = Math.ceil(h * scale);
 const ctx = canvas.getContext("2d");
 if (!ctx) throw new Error("PNG export is not available in this browser.");
 ctx.scale(scale, scale); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); ctx.translate(-minX, -minY);
 for (const item of [...items].sort((a, b) => a.z - b.z || a.id.localeCompare(b.id))) {
  ctx.save();
  if (item.type === "sticky") {
   ctx.translate(item.x + item.width / 2, item.y + item.height / 2);
   ctx.rotate(stickyRotation(item.id) * Math.PI / 180);
   ctx.translate(-item.width / 2, -item.height / 2);
   ctx.shadowColor = "rgba(0,0,0,0.12)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
   ctx.fillStyle = fills[item.color]; ctx.beginPath(); ctx.roundRect(0, 0, item.width, item.height, 4); ctx.fill();
   ctx.shadowColor = "transparent";
   ctx.beginPath(); ctx.rect(0, 0, item.width, item.height); ctx.clip();
   const size = item.title.length <= 48 ? 16 : item.title.length <= 140 ? 14 : 12;
   const lineHeight = size * 1.4;
   ctx.font = `${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
   ctx.fillStyle = "#292929"; ctx.textBaseline = "top";
   textLines(ctx, item.title, Math.max(1, item.width - 24)).forEach((line, n) => ctx.fillText(line, 12, 12 + n * lineHeight));
  } else {
   const points = item.points.map(([x, y]) => [x + item.x, y + item.y] as Point);
   ctx.strokeStyle = inks[item.color]; ctx.fillStyle = inks[item.color]; ctx.lineWidth = item.strokeWidth; ctx.lineCap = "round"; ctx.lineJoin = "round";
   if (item.type === "arrow" && points.length >= 2) {
    const start = points[0], end = points[points.length - 1];
    const head = Math.max(9, item.strokeWidth * 2.5 + 4), len = Math.hypot(end[0] - start[0], end[1] - start[1]);
    const t = len > 0 ? Math.max(0, (len - head * 0.6) / len) : 0;
    ctx.beginPath(); ctx.moveTo(...start); ctx.lineTo(start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t); ctx.stroke();
    const [a, b] = arrowHead(start, end, head); ctx.beginPath(); ctx.moveTo(...end); ctx.lineTo(...a); ctx.lineTo(...b); ctx.closePath(); ctx.fill();
   } else if (points.length) ctx.stroke(new Path2D(smoothPath(points)));
  }
  ctx.restore();
 }
 return canvas;
}
