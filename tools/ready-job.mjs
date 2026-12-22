/* Design: The ready predictions, one finished file for the app. The background run predicts today's and tomorrow's games, but the app never got them: the server had
   to read and shrink some hundred full records inside one request, which is far more work than one request may do there. So this packs them here, right after the
   predictions were made, and the server only hands the file out.
     learn/<user>/ready/all.json.gz       first line { v, at, n }, then one record per line: the newest of every game still to start, small, with its picks for the tracker
     learn/<user>/ready/in/<id>.json.gz   the checked inputs of one game; the app asks for them only when that game is opened
   With --ask it asks the server for the file exactly as a phone does (two requests), so a file that lies ready but is not handed out is noticed.
   Only totals are printed: no team, no line and no pick.
     CF_TOKEN=... CF_ACC=... node tools/ready-job.mjs [--write] [--loop=<minutes>]
     BB_ENGINE_PIN=... node tools/ready-job.mjs --ask */
import { createRequire } from "module"; import { fileURLToPath } from "url"; import path from "path"; import zlib from "zlib"; import { openStore } from "./r2-store.mjs";
const need = createRequire(import.meta.url), BBCompact = need("../shared/bb-compact.js"), DAY = 864e5, day = (ms) => new Date(ms).toISOString().slice(0, 10);

const plain = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
/* the newest record of every game still to start; one with a line goes before one without, and a real answer before one that only says something was not read */
export function newest(rows, now) {
  const one = new Map(), worth = (b) => (BBCompact.hasLine(b) ? 2 : 0) + (BBCompact.broken(b) ? 0 : 1), better = (a, b) => worth(a) - worth(b) || Number(a.capturedAtMs) - Number(b.capturedAtMs);
  for (const b of rows) {
    if (!b || !b.id || !Array.isArray(b.markets) || !(Number(b.eventDateMs) > now)) continue;
    const k = plain(b.league) + "|" + [plain(b.homeTeam), plain(b.awayTeam)].sort().join("~"), l = one.get(k) || [], i = l.findIndex((x) => Math.abs(Number(x.eventDateMs) - Number(b.eventDateMs)) < 3 * 36e5);
    if (i < 0) l.push(b); else if (better(b, l[i]) > 0) l[i] = b; one.set(k, l);
  }
  return [...one.values()].flat().sort((a, b) => Number(a.eventDateMs) - Number(b.eventDateMs) || (String(a.id) < String(b.id) ? -1 : 1));
}
/* one record as the app takes it: the small copy, its picks for the tracker, and a mark when checked inputs lie beside it */
export function readyRow(b, now) {
  const row = BBCompact.compact(b, null, now), inputs = b.fastInputs && b.fastInputs.verified === true; delete row.fastInputs; delete row.fastInputsRejected;
  if (Array.isArray(b.autoTrackedPicks) && b.autoTrackedPicks.length) row.autoTrackedPicks = b.autoTrackedPicks; if (inputs) row.readyInputs = Number(b.fastInputs.at) || 1; return row;
}
export function pack(rows, now) { return zlib.gzipSync([JSON.stringify({ v: 1, at: now, n: rows.length })].concat(rows.map((r) => JSON.stringify(r))).join("\n") + "\n", { level: 9 }); }
export function unpack(gz) { const l = zlib.gunzipSync(gz).toString("utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x)); return { head: l[0], rows: l.slice(1) }; }

export const engineUser = () => need("./evidence-job.js").engineUser();
/* every record of the background run for the days asked, without the deleted ones; seen keeps what was read before, so a repeated look reads only what changed */
export async function readSlate(store, user, now, days, seen = new Map()) {
  const base = "learn/" + user + "/", dead = await store.json(base + "tombstones.json"), old = await store.json(base + "retired.json"), list = (v) => (Array.isArray(v) ? v : v && Array.isArray(v.ids) ? v.ids : []);
  const gone = new Set(list(dead).concat(list(old)).map(String)), ids = new Map(), rows = [], bad = [];
  for (let i = 0; i < days; i++) for (const o of await store.list(base + "shadow-index/" + day(now + i * DAY) + "/", true)) { const id = decodeURIComponent(o.key.split("/").pop().replace(/\.json$/, "")); if (id !== "_backfill" && !gone.has(id)) ids.set(id, Math.max(ids.get(id) || 0, o.at)); }
  const all = [...ids.keys()]; let next = 0; await Promise.all(Array.from({ length: 10 }, async () => { while (next < all.length) { const id = all[next++], had = seen.get(id); if (had && had.at === ids.get(id)) { rows.push(had.row); continue; } try { const b = await store.json(base + "b/" + id); if (b) { rows.push(b); seen.set(id, { at: ids.get(id), row: b }); } } catch (e) { bad.push(String(e && e.message || e)); } } }));
  return { rows, bad };
}
const kb = (n) => Math.round(n / 1024) + " kB";
export async function once(store, write, user = engineUser(), seen) {
  const now = Date.now(); if (!user) throw new Error("no engine user in the page");
  const { rows, bad } = await readSlate(store, user, now, 4, seen), games = newest(rows, now), small = games.map((b) => readyRow(b, now)), gz = pack(small, now), base = "learn/" + user + "/ready/";
  const inputs = games.filter((b) => b.fastInputs && b.fastInputs.verified === true), perDay = {}; games.forEach((b) => { const d = day(Number(b.eventDateMs)); perDay[d] = (perDay[d] || 0) + 1; });
  /* a storage that answers with nothing is a fault, not an empty slate: the file that stands there stays */
  if (bad.length > rows.length * 0.2) throw new Error(bad.length + " records could not be read (" + bad[0] + ")");
  if (write) {
    /* a game that was predicted again has new inputs under the same name, so everything made since the last file is written once more */
    const had = await store.list(base + "in/"), keep = new Set(inputs.map((b) => base + "in/" + b.id + ".json.gz")), before = Number((await store.json(base + "in.json").catch(() => null) || {}).at) || 0;
    for (const b of inputs) if (!had.includes(base + "in/" + b.id + ".json.gz") || Number(b.fastInputs.at) > before - 6e5 || Number(b.capturedAtMs) > before - 6e5) await store.save(base + "in/" + b.id + ".json.gz", b.fastInputs);
    await store.raw(base + "all.json.gz", gz, "application/gzip"); await store.save(base + "in.json", { v: 1, at: now }); for (const k of had) if (!keep.has(k)) await store.remove(k);
  }
  console.log((write ? "Ready file written: " : "Ready file (not written): ") + games.length + " games (" + (Object.keys(perDay).sort().map((d) => d + " " + perDay[d]).join(", ") || "none") + "), " + small.reduce((n, r) => n + (r.autoTrackedPicks || []).length, 0) + " picks for the tracker, checked inputs of " + inputs.length + " games, " + kb(gz.length) + " packed (" + kb(small.reduce((n, r) => n + JSON.stringify(r).length, 0)) + " open).");
}
/* the question of a phone */
async function ask() {
  const base = need("./evidence-job.js").workerBase(), lock = await need("./worker-lock.js").workerLockToken(base), t0 = Date.now();
  const res = await fetch(base + "/learn-sync/v1/ready", { headers: Object.assign({ "X-Engine-User": engineUser() }, lock ? { "X-Engine-Proxy-Token": lock.token } : {}), signal: AbortSignal.timeout(60000) }); if (!res.ok) throw new Error("the server answered " + res.status + " when it was asked like a phone");
  const buf = Buffer.from(await res.arrayBuffer()), { head, rows } = unpack(buf), old = Math.round((Date.now() - head.at) / 6e4);
  console.log("Asked like a phone: " + rows.length + " games in " + (Date.now() - t0) + " ms (" + kb(buf.length) + "), made " + old + " minutes ago, tag " + (res.headers.get("X-Ready-Tag") ? "given" : "missing") + "."); if (old > 180) throw new Error("the file on the server is " + old + " minutes old");
}
async function main() {
  if (process.argv.includes("--ask")) return ask();
  const write = process.argv.includes("--write"), loop = Number((process.argv.find((a) => a.startsWith("--loop=")) || "").slice(7)) || 0, store = openStore(), seen = new Map(); if (!loop) return once(store, write);
  /* beside the predictor: what is finished reaches the app while the rest is still being predicted */
  for (;;) { await new Promise((r) => setTimeout(r, loop * 6e4)); await once(store, write, undefined, seen).catch((e) => console.log("::warning::Ready file: " + (e && e.message || e))); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main().catch((e) => { console.log("::error::Ready file: " + (e && e.message || e)); process.exitCode = 1; });
