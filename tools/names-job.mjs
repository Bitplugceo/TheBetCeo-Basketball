/* Design: Team names. Cloudbet writes some teams short ("BKN Nets"). This looks at every game the recorder saved and says which names of Cloudbet do
   not fit the names of the results. It reads the storage directly and stores nothing.
   CF_TOKEN=... CF_ACC=... node tools/names-job.mjs */
import fs from "fs";
import { workerMatcher } from "./line-history-job.mjs";
const T = String(process.env.CF_TOKEN || "").trim(), A = String(process.env.CF_ACC || "").trim(), base = (process.env.CF_API || "https://api.cloudflare.com/client/v4") + "/accounts/" + A + "/r2/buckets/thebetceobrain/objects";
const call = async (url) => { for (let i = 0; ; i++) { const r = await fetch(url, { headers: { Authorization: "Bearer " + T }, signal: AbortSignal.timeout(60000) }).catch(() => ({ ok: false, status: 0 })); if (r.ok || r.status === 404) return r; if (i >= 4) throw new Error("storage answered " + r.status); await new Promise((f) => setTimeout(f, 1500 * (i + 1))); } };
const list = async (prefix) => { const out = []; let cur = null; for (;;) { const j = await (await call(base + "?per_page=1000&prefix=" + encodeURIComponent(prefix) + (cur ? "&cursor=" + encodeURIComponent(cur) : ""))).json(); (j.result || []).forEach((o) => out.push(o.key)); cur = j.result_info && j.result_info.cursor; if (!cur || !(j.result_info && j.result_info.is_truncated)) return out; } };
const read = async (k) => { const r = await call(base + "/" + encodeURIComponent(k)); return r.ok ? JSON.parse(await r.text()) : null; };
const keys = (await list("bb-lines/v1/raw/")).filter((k) => /\/(cb|sr|sb)-\d+\.json$/.test(k)), cb = new Map(), sr = new Map(), sb = new Map();
for (let i = 0; i < keys.length; i += 8) for (const [k, p] of await Promise.all(keys.slice(i, i + 8).map(async (k) => [k, await read(k).catch(() => null)]))) {
  if (!p) continue;
  if (p.src === "cb") for (const c of (p.raw && p.raw.competitions) || []) for (const e of c.events || []) cb.set(e.id, { id: e.id, t: Date.parse(e.cutoffTime || e.startTime), comp: c.key, name: c.name, h: e.home || {}, a: e.away || {}, at: p.at });
  if (p.src === "sr") for (const g of p.g) sr.set(g.i, g); if (p.src === "sb") for (const g of p.g) sb.set(g.i, g);
}
const find = workerMatcher(fs.readFileSync(new URL("../new-worker.js", import.meta.url), "utf8")), n = (a) => ({ name: a[0], mediumname: a[1], nickname: a[2], abbr: a[3] });
const pool = [...sr.values()].map((g) => ({ _id: g.i, _dt: { uts: g.t / 1000 }, __w: !!g.w, teams: { home: n(g.h), away: n(g.a) } })), poolSb = [...sb.values()].map((g) => ({ _id: g.i, _dt: { uts: g.t / 1000 }, __w: false, teams: { home: { name: g.h }, away: { name: g.a } } }));
console.log("Pieces " + keys.length + "; games: Cloudbet " + cb.size + ", results " + sr.size + ", SportyBet " + sb.size);
const one = [...cb.values()][0]; console.log("One Cloudbet game, its team fields:", JSON.stringify({ comp: one.comp, name: one.name, home: one.h, away: one.a }));
const rows = [...cb.values()].sort((x, y) => (x.comp < y.comp ? -1 : x.comp > y.comp ? 1 : x.t - y.t));
for (const e of rows) {
  const r = find(pool, e.h.name, e.a.name, e.t), s = find(poolSb, e.h.name, e.a.name, e.t), g = r && sr.get(Number(r.id)), b = s && sb.get(Number(s.id));
  console.log([e.comp, new Date(e.t).toISOString().slice(5, 16), e.h.name + " {" + (e.h.key || "") + "|" + (e.h.abbreviation || "") + "}", e.a.name + " {" + (e.a.key || "") + "|" + (e.a.abbreviation || "") + "}", g ? "SR " + g.h.join("/") + " - " + g.a.join("/") : "SR none", b ? "SB " + b.h + " - " + b.a : "SB none"].join(" ; "));
}
