/* Split part 2 of 2 of tools/ready-job.mjs (maximum-split pilot; behaviour unchanged). */
import { LH_PREFIX } from "../worker/bb-line-history.js";
import { newStore, loadDay, foldPiece } from "./line-history-job.mjs";
import { PLAY } from "./players-sport.mjs";
import { openStore } from "./r2-store.mjs";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { DAY, HOUR, againOf, day, engineUser, lineBook, need, newest, openInputs, pack, readSlate, readyRow, stepsOf, tagOf, triedOf, unpack } from "./ready-job-01.mjs";
/* the recorder's day files, and on top of them the pieces the hourly job has not folded yet: they are only read here, never stored or deleted, so a look every ten minutes sees the line of now
   (owner's order of 30 December 2026). A piece that can not be read is left out; the hourly job tells it. */
export async function linesNow(store, now) {
  const days = [-1, 0, 1, 2].map((d) => day(now + d * DAY)), files = await Promise.all(days.map((d) => store.json(LH_PREFIX + "days/" + d + ".json.gz").catch(() => null)));
  if (!store.list || !store.get) return { files: files.filter(Boolean), pieces: 0 };
  const at = (k) => Number((/-(\d+)\.json$/.exec(k) || [])[1]) || 0, st = newStore(); files.forEach((f, i) => { if (f) loadDay(st, days[i], f); });
  const keys = (await store.list(LH_PREFIX + "raw/").catch(() => [])).filter(at).sort((a, b) => at(a) - at(b)); let n = 0;
  for (let i = 0; i < keys.length; i += 6) for (const text of await Promise.all(keys.slice(i, i + 6).map((k) => store.get(k).then((b) => (b ? b.toString("utf8") : null), () => null)))) try { const p = JSON.parse(text); if (p && p.v === 1 && Array.isArray(p.g)) { foldPiece(st, p); n++; } } catch (_e) { /* left out */ }
  return { files: [...st.days.values()].map((games) => ({ games })), pieces: n };
}
export async function writeAgain(store, base, rows, now, write, status, look) {
  const { find, pieces } = look, a = againOf(rows, find, now);
  const had = await store.json(base + "again.json").catch(() => null), tried = triedOf(had && had.tried, status, now);
  if (write) await store.save(base + "again.json", { ok: true, v: 1, at: now, ids: a.ids, tried });
  console.log("To be predicted once more: " + Object.keys(a.ids).length + " games " + JSON.stringify(a.why) + "; new pieces of the recorder: " + pieces + "; the recorder knows " + a.known + " of " + rows.length + "; tried without a result a short time ago: " + Object.keys(tried).length + ".");
}

export const kb = (n) => Math.round(n / 1024) + " kB";
export async function once(store, write, user = engineUser(), seen, status) {
  const now = Date.now(); if (!user) throw new Error("no engine user in the page");
  const { rows, bad, listed } = await readSlate(store, user, now, 4, seen), base = "learn/" + user + "/ready/", have = new Set(rows.map((b) => String(b.id))), lost = new Set(bad.length ? listed.filter((id) => !have.has(String(id))) : []);
  /* a listed record the storage does not give: its row of the last file stays */
  const kept = lost.size ? (await (store.get ? store.get(base + "all.json.gz") : Promise.resolve(null)).then((b) => b ? unpack(b).rows : [], () => [])).filter((r) => lost.has(String(r.id)) && Number(r.eventDateMs) > now - DAY) : [];
  /* a fault in the recorder's files never holds up the ready file: it is told after that one is written */
  let pieces = 0, find = () => null, fault = null; try { const l = await linesNow(store, now); pieces = l.pieces; find = lineBook(l.files, await store.json(PLAY).catch(() => null)); } catch (e) { fault = e; }
  const firstOf = (b) => { const f = Number((find(b) || {}).first); return Number.isFinite(f) ? f : 0; };
  const games = newest(rows, now), small = games.map((b) => readyRow(b, now, firstOf(b))).concat(kept), gz = pack(small, now);
  const inputs = games.filter((b) => b.fastInputs && b.fastInputs.verified === true), perDay = {}; let step = []; games.forEach((b) => { const d = day(Number(b.eventDateMs)); perDay[d] = (perDay[d] || 0) + 1; });
  /* a storage that answers with nothing is a fault, not an empty slate: the file that stands there stays */
  if (!rows.length) { const h = await store.json(base + "hist.json.gz").catch(() => null), last = Array.isArray(h) && h[h.length - 1]; if (last && now - last.at < 3 * HOUR && Object.keys(last.sums).length) throw new Error("the storage lists no prediction, and the file written a short time ago holds " + Object.keys(last.sums).length); }
  if (bad.length > rows.length * 0.2) throw new Error(bad.length + " records could not be read (" + bad[0] + ")");
  if (write) {
    /* a game that was predicted again has new inputs under the same name, so everything made since the last file is written once more */
    const had = await store.list(base + "in/"), keep = new Set(inputs.map((b) => base + "in/" + b.id + ".json.gz")), before = Number((await store.json(base + "in.json").catch(() => null) || {}).at) || 0;
    for (const b of inputs) if (!had.includes(base + "in/" + b.id + ".json.gz") || Number(b.fastInputs.at) > before - 6e5 || Number(b.capturedAtMs) > before - 6e5) await store.save(base + "in/" + b.id + ".json.gz", openInputs(b.fastInputs));
    await store.raw(base + "all.json.gz", gz, "application/gzip"); await store.save(base + "in.json", { v: 1, at: now }); for (const k of had) if (!keep.has(k)) await store.remove(k);
    /* the complete file first, then the ways to it: a phone never gets a way to a file that is not there yet */
    const way = stepsOf(await store.json(base + "hist.json.gz").catch(() => null), small, gz, now), name = (t) => base + "step/" + t + ".json.gz", names = Object.keys(way.steps).map(name), old = await store.list(base + "step/"); step = Object.values(way.steps).map((x) => x.length);
    await Promise.all(Object.entries(way.steps).map(([t, part]) => store.raw(name(t), part, "application/gzip"))); await Promise.all(old.filter((k) => !names.includes(k)).map((k) => store.remove(k))); await store.save(base + "hist.json.gz", way.hist);
  }
  console.log((write ? "Ready file written: " : "Ready file (not written): ") + games.length + " games (" + (Object.keys(perDay).sort().map((d) => d + " " + perDay[d]).join(", ") || "none") + "), " + small.reduce((n, r) => n + (r.autoTrackedPicks || []).length, 0) + " picks for the tracker, checked inputs of " + inputs.length + " games, " + kb(gz.length) + " packed (" + kb(small.reduce((n, r) => n + JSON.stringify(r).length, 0)) + " open)." + (step.length ? " For phones that hold one of the last " + step.length + " files: " + kb(Math.min(...step)) + " to " + kb(Math.max(...step)) + "." : ""));
  if (fault) throw fault; await writeAgain(store, base, games, now, write, status, { find, pieces });
}
/* the question of a phone */
export async function ask() {
  const base = need("./evidence-job.js").workerBase(), lock = await need("./worker-lock.js").workerLockToken(base), t0 = Date.now();
  const res = await fetch(base + "/learn-sync/v1/ready", { headers: Object.assign({ "X-Engine-User": engineUser() }, lock ? { "X-Engine-Proxy-Token": lock.token } : {}), signal: AbortSignal.timeout(60000) }); if (!res.ok) throw new Error("the server answered " + res.status + " when it was asked like a phone");
  const buf = Buffer.from(await res.arrayBuffer()), tag = res.headers.get("X-Ready-Tag") || "", { head, rows } = unpack(buf), old = Math.round((Date.now() - head.at) / 6e4);
  console.log("Asked like a phone: " + rows.length + " games in " + (Date.now() - t0) + " ms (" + kb(buf.length) + "), made " + old + " minutes ago, tag " + (!tag ? "missing" : tag === tagOf(buf) ? "right" : "not the sum of the file") + "."); if (tag !== tagOf(buf)) throw new Error("the server's tag is not the sum of the file, so phones would load all games every time"); if (old > 180) throw new Error("the file on the server is " + old + " minutes old");
}
export async function main() {
  if (process.argv.includes("--ask")) return ask();
  const write = process.argv.includes("--write"), loop = Number((process.argv.find((a) => a.startsWith("--loop=")) || "").slice(7)) || 0, store = openStore(), seen = new Map(), at = (process.argv.find((a) => a.startsWith("--status=")) || "").slice(9); let status = null;
  if (at) try { status = JSON.parse(fs.readFileSync(at, "utf8")); } catch (e) { console.log("::notice::the background run left no status file (" + (e && e.code || e) + ")"); }
  if (!loop) return once(store, write, undefined, undefined, status);
  /* beside the predictor: what is finished reaches the app while the rest is still being predicted */
  for (;;) { await new Promise((r) => setTimeout(r, loop * 6e4)); await once(store, write, undefined, seen).catch((e) => console.log("::warning::Ready file: " + (e && e.message || e))); }
}
if (process.argv[1] && [fileURLToPath(import.meta.url), fileURLToPath(import.meta.url).replace(/-02(\.mjs)$/, "$1")].includes(path.resolve(process.argv[1]))) await main().catch((e) => { console.log("::error::Ready file: " + (e && e.message || e)); process.exitCode = 1; });
