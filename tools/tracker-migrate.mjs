/* Design: One-time move of the synced tracker from one large file to small daily parts. The old file stays as the back-up. */
import fs from "node:fs"; import { fileURLToPath } from "node:url"; import path from "node:path";
const html = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html"), "utf8");
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error("page part missing: " + a); return html.slice(i, j); };
export const slim = new Function(cut("const BB_TRACKER_SETTLED_DROP", "function ensureTrackedPickKeys") + "\nreturn bbTrackerSlimPick;")();
const dayOf = (p) => { const s = String(p.createdAt || p.eventDate || ""); if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10); const t = Date.parse(s); return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : "0000-00-00"; };
const settled = (p) => { const s = String(p.resultStatus || "").toLowerCase(); return s !== "" && s !== "pending"; };
/* Design: A pick that is still open 36 hours after its game cannot settle any more and is left out. */
export function plan(state, nowMs) {
  const now = nowMs || Date.now(), keep = [], stale = [], seen = new Set();
  [...(state.activePicks || []), ...(state.archivedPicks || [])].forEach((p) => {
    const k = p && String(p.pickId || p.signature || ""); if (!k || seen.has(k)) return; seen.add(k);
    const at = Date.parse(p.eventDate || "") || Date.parse(p.createdAt || "") || 0;
    if (!settled(p) && at && now - at >= 36 * 36e5) { stale.push(p); return; }
    const o = slim(p, now); for (const f in o) if (f.charCodeAt(0) === 95) delete o[f]; keep.push(o);
  });
  keep.sort((a, b) => (dayOf(a) < dayOf(b) ? -1 : dayOf(a) > dayOf(b) ? 1 : 0));
  const posts = []; let cur = null;
  keep.forEach((p) => { const day = dayOf(p), n = JSON.stringify(p).length + 1; if (!cur || cur.picks.length >= 30 || cur.bytes + n > 120000 || (!cur.days.has(day) && cur.days.size >= 2)) { cur = { picks: [], days: new Set(), bytes: 200 }; posts.push(cur); } cur.picks.push(p); cur.days.add(day); cur.bytes += n; });
  const deletes = stale.flatMap((p) => [...new Set([p.pickId, p.signature].filter(Boolean).map(String))].map((key) => ({ key: key })));
  return { posts: posts.map((x) => ({ migrate: true, picks: x.picks })), deletes: deletes, keep: keep.length, stale: stale };
}
export async function migrate(state, post) {
  const pl = plan(state); let accepted = 0, last = null;
  for (let i = 0; i < pl.posts.length; i++) { const b = pl.posts[i]; if (i === 0) b.deletes = pl.deletes; last = await post(b); if (!last || last.ok !== true) throw new Error("part " + (i + 1) + "/" + pl.posts.length + " refused: " + JSON.stringify(last).slice(0, 200)); accepted += last.accepted.length; }
  return { parts: pl.posts.length, picks: pl.keep, accepted: accepted, staleRemoved: pl.stale.length, stats: last && last.manifest && last.manifest.stats };
}
