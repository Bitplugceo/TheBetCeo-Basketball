/* Design: The ready predictions, one finished file for the app. The background run predicts today's and tomorrow's games, but the app never got them: the server had
   to read and shrink some hundred full records inside one request, which is far more work than one request may do there. So this packs them here, right after the
   predictions were made, and the server only hands the file out.
     learn/<user>/ready/all.json.gz       first line { v, at, n }, then one record per line: the newest of every game still to start, small, with its picks for the tracker
     learn/<user>/ready/in/<id>.json.gz   the checked inputs of one game; the app asks for them only when that game is opened
     learn/<user>/ready/step/<tag>.json.gz  only what changed since the file with that tag (first line { from, to, gone }), for every file of the last three hours, so a phone that
                                            holds one of them loads a few kB every ten minutes and not all games again; hist.json.gz: the check sums it is made from
     learn/<user>/ready/again.json        ids: the games to be predicted once more, because the line moved, a line came, a team has played since, a player was ruled out or something was not checked;
                                          tried: the games that gave nothing (no statistics, no line) a short time ago. The background run reads it before it plans.
   With --ask it asks the server for the file exactly as a phone does (two requests), so a file that lies ready but is not handed out is noticed.
   Only totals are printed: no team, no line and no pick.
     CF_TOKEN=... CF_ACC=... node tools/ready-job.mjs [--write] [--loop=<minutes>] [--status=<file of the background run>]
     BB_ENGINE_PIN=... node tools/ready-job.mjs --ask */
import { createRequire } from "module"; import { fileURLToPath } from "url"; import path from "path"; import fs from "fs"; import zlib from "zlib"; import crypto from "crypto"; import { openStore } from "./r2-store.mjs"; import { PLAY } from "./players-sport.mjs"; import { LH_PREFIX } from "../worker/bb-line-history.js"; import { newStore, loadDay, foldPiece } from "./line-history-job.mjs";
const need = createRequire(import.meta.url), BBCompact = need("../shared/bb-compact.js"), T = need("../shared/bb-teams.js"), HOUR = 36e5, DAY = 864e5, WOMEN = /women|femen|femin|damen|ladies|wnba|\bw\b/i, day = (ms) => new Date(ms).toISOString().slice(0, 10);

const plain = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
/* the newest record of every game still to start; one with a line goes before one without, and a real answer before one that only says something was not read */
export function newest(rows, now) {
  const one = new Map(), better = (a, b) => BBCompact.better(BBCompact.light(a), BBCompact.light(b));
  for (const b of rows) {
    if (!b || !b.id || !Array.isArray(b.markets) || !(Number(b.eventDateMs) > now)) continue;
    const k = plain(b.league) + "|" + [plain(b.homeTeam), plain(b.awayTeam)].sort().join("~"), l = one.get(k) || [], i = l.findIndex((x) => Math.abs(Number(x.eventDateMs) - Number(b.eventDateMs)) < 3 * 36e5);
    if (i < 0) l.push(b); else if (better(b, l[i]) > 0) l[i] = b; one.set(k, l);
  }
  return [...one.values()].flat().sort((a, b) => Number(a.eventDateMs) - Number(b.eventDateMs) || (String(a.id) < String(b.id) ? -1 : 1));
}
/* one record as the app takes it: the small copy, its picks for the tracker, and a mark when checked inputs lie beside it */
/* first: when a team of this game plays another game before it (lineBook). From the end of that game on the app shows this prediction no more: it was made without it. */
export function readyRow(b, now, first) {
  const row = BBCompact.compact(b, null, now), inputs = b.fastInputs && b.fastInputs.verified === true; delete row.fastInputs; delete row.fastInputsRejected;
  if (Array.isArray(b.autoTrackedPicks) && b.autoTrackedPicks.length) row.autoTrackedPicks = b.autoTrackedPicks; if (inputs) row.readyInputs = Number(b.fastInputs.at) || 1; if (first > 0) row.playsFirst = first; return row;
}
/* the inputs as the app takes them: a record holds them packed, the file of one game holds them open, because the storage packs that file as a whole */
export function openInputs(x) { if (!x || !x.gz) return x; return Object.assign(JSON.parse(zlib.gunzipSync(Buffer.from(x.gz, "base64")).toString("utf8")), { verified: x.verified === true, verifiedAt: x.verifiedAt }); }
export function pack(rows, now) { return zlib.gzipSync([JSON.stringify({ v: 1, at: now, n: rows.length })].concat(rows.map((r) => JSON.stringify(r))).join("\n") + "\n", { level: 9 }); }
export function unpack(gz) { const l = zlib.gunzipSync(gz).toString("utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x)); return { head: l[0], rows: l.slice(1) }; }

/* the storage gives every file its MD5 sum as its tag */
export const tagOf = (buf) => crypto.createHash("md5").update(buf).digest("hex");
/* hist: [{ tag, at, sums }], the files phones may still hold. Returns the way from each of them to the new one, and the list with the new one in it */
export function stepsOf(hist, small, gz, now) {
  const tag = tagOf(gz), lines = small.map((r) => JSON.stringify(r)), sums = Object.fromEntries(small.map((r, i) => [r.id, tagOf(lines[i]).slice(0, 12)])), steps = {}, keep = (Array.isArray(hist) ? hist : []).filter((v) => v && v.sums && typeof v.sums === "object" && !Array.isArray(v.sums) && v.tag !== tag && now >= v.at && now - v.at < 3 * HOUR);
  for (const v of keep) {
    const head = { v: 1, at: now, n: small.length, from: v.tag, to: tag, gone: Object.keys(v.sums).filter((id) => !(id in sums)) }, part = zlib.gzipSync([JSON.stringify(head)].concat(lines.filter((_l, i) => v.sums[small[i].id] !== sums[small[i].id])).join("\n") + "\n", { level: 9 });
    if (part.length < 0.7 * gz.length) steps[v.tag] = part;
  }
  return { steps, hist: keep.concat({ tag, at: now, sums }) };
}

export const engineUser = () => need("./evidence-job.js").engineUser();
/* every record of the background run for the days asked, without the deleted ones; seen keeps what was read before, so a repeated look reads only what changed */
export async function readSlate(store, user, now, days, seen = new Map()) {
  const base = "learn/" + user + "/", dead = await store.json(base + "tombstones.json"), old = await store.json(base + "retired.json"), list = (v) => (Array.isArray(v) ? v : v && Array.isArray(v.ids) ? v.ids : []);
  const gone = new Set(list(dead).concat(list(old)).map(String)), ids = new Map(), rows = [], bad = [];
  for (let i = 0; i < days; i++) for (const o of await store.list(base + "shadow-index/" + day(now + i * DAY) + "/", true)) { const id = decodeURIComponent(o.key.split("/").pop().replace(/\.json$/, "")); if (id !== "_backfill" && !gone.has(id)) ids.set(id, Math.max(ids.get(id) || 0, o.at)); }
  const all = [...ids.keys()]; let next = 0; await Promise.all(Array.from({ length: 10 }, async () => { while (next < all.length) { const id = all[next++], had = seen.get(id); if (had && had.at === ids.get(id)) { rows.push(had.row); continue; } try { const b = await store.json(base + "b/" + id); if (b) { rows.push(b); seen.set(id, { at: ids.get(id), row: b }); } else bad.push("a listed record is not there"); } catch (e) { bad.push(String(e && e.message || e)); } } }));
  return { rows, bad, listed: all };
}
/* ---- which games are to be predicted once more ---- */
/* the bookmaker's main line at one moment, from the recorder's day file; before its first look the first line it saw */
export function lineAt(book, market, at) {
  const mv = ((book && book.m && book.m[market]) || {}).mv || []; let v = null;
  for (const x of mv) { if (x[0] > at && v !== null) break; if (x[4] !== 1 || v === null) v = x[1]; if (x[0] > at) break; }
  return v;
}
/* how far the total or the handicap went since then, at the bookmaker that moved more */
export function movedSince(books, at) {
  let far = 0; for (const book of books) for (const k of ["225", "223"]) { const a = lineAt(book, k, at), b = lineAt(book, k, Infinity); if (a !== null && b !== null) far = Math.max(far, Math.abs(b - a)); }
  return far;
}
/* finds what the recorder knows about one record's game: by its number, and in each bookmaker's own list by the engine's one name rule (a game may stand there twice,
   so the lists are searched one by one) */
export function lineBook(files, play) {
  const missing = (g) => { const x = ((play && play.games) || []).find((p) => { const has = (l, t) => (l || []).map(String).includes(String(t)); return Math.abs(p.start * 1000 - g.t) < 3 * HOUR && g.hi && g.ai && (has(p.h, g.hi) && has(p.a, g.ai) || has(p.h, g.ai) && has(p.a, g.hi)); }); return (x && Number(x.since)) || 0; };
  const games = files.flatMap((f) => Object.entries((f && f.games) || {}).map(([id, g]) => Object.assign({ id }, g))), byId = new Map(games.map((g) => [g.id, g])), starts = new Map(), names = (n, own) => [...new Set([own, ...(n ? [n[1], n[0]] : [])].filter(Boolean))], lastEnd = new Map();
  for (const g of games) for (const t of [g.hi, g.ai]) if (t) starts.set(t, (starts.get(t) || []).concat(g.t));
  for (const g of games) if (g.r) for (const t of [g.hi, g.ai]) if (t) lastEnd.set(t, Math.max(lastEnd.get(t) || 0, g.t + 2.5 * HOUR));
  const lists = ["bb", "sb", "sp"].map((k) => games.filter((g) => g[k]).map((g) => ({ g, t: g.t, h: names(g.hn, g.h), a: names(g.an, g.a), ha: g.hn && g.hn[3], aa: g.an && g.an[3], w: WOMEN.test(g.l || "") })));
  return (b) => {
    const at = Number(b.eventDateMs), made = Number(b.capturedAtMs), eid = String(b.eventId || ""), num = (/^(?:sr:match:)?(\d+)$/.exec(eid) || [])[1], own = byId.get(eid) || (num && byId.get(num)), x = { t: at, h: b.homeTeam, a: b.awayTeam, w: WOMEN.test(b.league || "") };
    const found = new Set(lists.map((l) => T.findGame(l.filter((g) => Math.abs(g.t - at) < 3 * HOUR), x, {})).filter(Boolean).map((hit) => hit.g.g)); if (own && Math.abs(own.t - at) < 12 * HOUR) found.add(own);
    const books = [...found].flatMap((g) => [g.bb, g.sb, g.sp]).filter(Boolean); if (!books.length) return null;
    return { line: books.some((k) => lineAt(k, "225", Infinity) !== null || lineAt(k, "223", Infinity) !== null), moved: movedSince(books, made), played: [...found].flatMap((g) => [g.hi, g.ai]).some((t) => t && (lastEnd.get(t) || 0) > made), first: Math.min(...[...found].flatMap((g) => [g.hi, g.ai]).flatMap((t) => (t && starts.get(t)) || []).filter((t) => t + 2.5 * HOUR > made && t < at - 3 * HOUR)), missing: Math.max(0, ...[...found].map(missing)) };
  };
}
/* { record id: [reason, when that prediction was made] } */
export function againOf(rows, find, now) {
  const ids = {}, why = {}; let known = 0;
  for (const b of rows) { const x = BBCompact.light(b), seen = find(b); if (seen) known++; const r = BBCompact.again(x, now, seen); if (r) { ids[x.id] = [r, x.capturedAtMs]; why[r] = (why[r] || 0) + 1; } }
  return { ids, why, known };
}
/* the games the last run got nothing from: { its number: [when, what came out, start] } */
export function triedOf(had, status, now) {
  const st = status && (Array.isArray(status.games) ? status : Object.values(status).find((v) => v && Array.isArray(v.games))), out = {}; for (const [k, v] of Object.entries(had || {})) if (v[2] > now) out[k] = v;
  for (const g of (st && st.games) || []) { if (!g.cloudId) continue; if (/^(NO_STATS|PREDICTED_NOT_CAPTURED|KEPT_OLDER)$/.test(g.outcome)) { if (g.startMs > now) out[g.cloudId] = [Number(st.finishedAtMs) || now, g.outcome, g.startMs]; } else if (g.outcome === "CAPTURED") delete out[g.cloudId]; }
  return out;
}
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
async function writeAgain(store, base, rows, now, write, status, look) {
  const { find, pieces } = look, a = againOf(rows, find, now);
  const had = await store.json(base + "again.json").catch(() => null), tried = triedOf(had && had.tried, status, now);
  if (write) await store.save(base + "again.json", { ok: true, v: 1, at: now, ids: a.ids, tried });
  console.log("To be predicted once more: " + Object.keys(a.ids).length + " games " + JSON.stringify(a.why) + "; new pieces of the recorder: " + pieces + "; the recorder knows " + a.known + " of " + rows.length + "; tried without a result a short time ago: " + Object.keys(tried).length + ".");
}

const kb = (n) => Math.round(n / 1024) + " kB";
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
async function ask() {
  const base = need("./evidence-job.js").workerBase(), lock = await need("./worker-lock.js").workerLockToken(base), t0 = Date.now();
  const res = await fetch(base + "/learn-sync/v1/ready", { headers: Object.assign({ "X-Engine-User": engineUser() }, lock ? { "X-Engine-Proxy-Token": lock.token } : {}), signal: AbortSignal.timeout(60000) }); if (!res.ok) throw new Error("the server answered " + res.status + " when it was asked like a phone");
  const buf = Buffer.from(await res.arrayBuffer()), tag = res.headers.get("X-Ready-Tag") || "", { head, rows } = unpack(buf), old = Math.round((Date.now() - head.at) / 6e4);
  console.log("Asked like a phone: " + rows.length + " games in " + (Date.now() - t0) + " ms (" + kb(buf.length) + "), made " + old + " minutes ago, tag " + (!tag ? "missing" : tag === tagOf(buf) ? "right" : "not the sum of the file") + "."); if (tag !== tagOf(buf)) throw new Error("the server's tag is not the sum of the file, so phones would load all games every time"); if (old > 180) throw new Error("the file on the server is " + old + " minutes old");
}
async function main() {
  if (process.argv.includes("--ask")) return ask();
  const write = process.argv.includes("--write"), loop = Number((process.argv.find((a) => a.startsWith("--loop=")) || "").slice(7)) || 0, store = openStore(), seen = new Map(), at = (process.argv.find((a) => a.startsWith("--status=")) || "").slice(9); let status = null;
  if (at) try { status = JSON.parse(fs.readFileSync(at, "utf8")); } catch (e) { console.log("::notice::the background run left no status file (" + (e && e.code || e) + ")"); }
  if (!loop) return once(store, write, undefined, undefined, status);
  /* beside the predictor: what is finished reaches the app while the rest is still being predicted */
  for (;;) { await new Promise((r) => setTimeout(r, loop * 6e4)); await once(store, write, undefined, seen).catch((e) => console.log("::warning::Ready file: " + (e && e.message || e))); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main().catch((e) => { console.log("::error::Ready file: " + (e && e.message || e)); process.exitCode = 1; });
