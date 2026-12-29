/* Design: Line history, second half (first half: worker/bb-line-history.js). Once a day the pieces the Worker saved are folded into one file per
   game day: first line, every move, last line before tip-off and final score of each game, both bookmakers under the same game id. The pieces are
   deleted only after the day files are stored. It talks to the storage directly, so it uses none of the Worker's daily requests.
   CF_TOKEN=... CF_ACC=... node tools/line-history-job.mjs            -> only shows what it would do
   CF_TOKEN=... CF_ACC=... node tools/line-history-job.mjs --write    -> stores the day files and deletes the folded pieces */
import zlib from "zlib"; import { fileURLToPath } from "url"; import path from "path";
import { LH_PREFIX, LH_MAIN, LH_CLOSED, LH_NO_PRICE, lhPackCloudbet } from "../worker/bb-line-history.js"; import { createRequire } from "module"; const T = createRequire(import.meta.url)("../shared/bb-teams.js");

const HOUR = 3600e3, DAY = 864e5, RAW = LH_PREFIX + "raw/", DAYS = LH_PREFIX + "days/";
export const OPEN_BEFORE_MS = 2 * HOUR, CLOSE_WITHIN_MS = 45 * 60e3;
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10), r2 = (x) => Math.round(x * 100) / 100;

/* the line where the bookmaker sees 50%, read between the two lines around it */
export function fairLine(rows) {
  /* LOCKED NOTE #1009: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const s = rows.filter((r) => r[1] !== null).sort((a, b) => a[0] - b[0]), even = s.find((r) => r[1] === 5000); if (even) return r2(even[0]); /* the line itself */
  for (let i = 1; i < s.length; i++) { const a = s[i - 1], b = s[i]; if (a[1] !== b[1] && (a[1] - 5000) * (b[1] - 5000) <= 0) return r2(a[0] + (b[0] - a[0]) * (a[1] - 5000) / (a[1] - b[1])); }
  return null;
}
/* one look at one market: [time, main line, its chance, fair line, state: 0 open, 1 closed, 2 shown without a price] */
export function look(at, rows) {
  /* LOCKED NOTE #2304: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (!Array.isArray(rows) || !rows.length) return [at, null, null, null, 1];
  const open = rows.filter((r) => !(r[2] & (LH_CLOSED | LH_NO_PRICE))), bare = rows.filter((r) => (r[2] & (LH_CLOSED | LH_NO_PRICE)) === LH_NO_PRICE), use = open.length ? open : bare.length ? bare : rows;
  const off = (r) => (r[1] === null ? 5000 : Math.abs(r[1] - 5000)), main = use.find((r) => r[2] & LH_MAIN) || use.reduce((a, b) => (off(b) < off(a) ? b : a));
  /* the two prices of the main line, over and under or home and away, in hundredths; null = he shows none */
  const paid = (v) => (open.length && Number(v) > 100 ? Number(v) : null);
  const two = [paid(main[3]), paid(main[4])];
  return [at, main[0], main[1], fairLine(use), open.length ? 0 : bare.length ? 2 : 1].concat(two[0] || two[1] ? two : []);
}
/* a price that came, went, or moved by 0.05 is a move too */
const repaid = (a, b) => a[4] === 0 && b[4] === 0 && [5, 6].some((i) => !a[i] !== !b[i] || a[i] && Math.abs(a[i] - b[i]) >= 5);
const moved = (a, b) => !a || repaid(a, b) || a[1] !== b[1] || a[4] !== b[4] || (a[3] !== null && b[3] !== null ? Math.abs(a[3] - b[3]) >= 0.25 : Math.abs(a[2] - b[2]) >= 100);

/* a bookmaker that lists the teams the other way round is turned to the game's own order */
const SWAP = { 227: "228", 228: "227", 69: "70", 70: "69" };
const turnRow = (key, r) => (key === "219" || key === "223" ? [key === "223" ? 0 - r[0] : r[0], r[1] === null ? null : 1e4 - r[1], r[2]].concat(r.length > 3 ? [r[4], r[3]] : []) : r);
export function turn(m) { const out = {}; for (const k of Object.keys(m)) out[SWAP[k] || k] = m[k].map((r) => turnRow(k, r)); return out; }
function turnBook(b) {
  const m = {};
  for (const k of Object.keys(b.m)) { const x = b.m[k], rows = (v) => v && [v[0], v[1].map((r) => turnRow(k, r))], side = k === "219" || k === "223";
    m[SWAP[k] || k] = { p: x.p, o: rows(x.o), c: rows(x.c), mv: side ? x.mv.map((v) => [v[0], k === "223" ? 0 - v[1] : v[1], v[2] === null ? null : 1e4 - v[2], v[3] === null ? null : 0 - v[3], v[4]].concat(v.length > 5 ? [v[6], v[5]] : [])) : x.mv }; }
  return Object.assign({}, b, { m, rev: 1 });
}

export function newStore() { return { days: new Map(), at: new Map(), alias: new Map(), changed: new Set() }; }
export function loadDay(st, day, file) {
  const games = (file && file.games) || {}; st.days.set(day, games);
  for (const id of Object.keys(games)) { st.at.set(id, day); const cb = games[id].cb; if (cb && cb.id && id !== "cb" + cb.id) st.alias.set("cb" + cb.id, id); }
}
function gameAt(st, id, start) {
  const day = dayOf(start), was = st.at.get(id);
  if (!st.days.has(day)) st.days.set(day, {});
  if (was && was !== day) { st.days.get(day)[id] = st.days.get(was)[id]; delete st.days.get(was)[id]; st.changed.add(was); }
  const games = st.days.get(day), g = games[id] || (games[id] = {});
  st.at.set(id, day); st.changed.add(day); return g;
}
const FULL = new Set(["219", "223", "225"]); /* the full game: its lines say how early and how late a game was seen */
function addLines(book, at, m) {
  if (at <= (book.seen || 0)) return false; /* a piece folded before */
  /* s: when the bookmaker looked at this game, in minutes, each as the difference to the one before; so a line that stands still is known to have been there */
  const min = Math.round(at / 60e3), sum = (book.s || (book.s = book.seen ? [Math.round(book.seen / 60e3)] : [])).reduce((x, y) => x + y, 0); book.s.push(min - sum);
  book.seen = at; book.n = (book.n || 0) + 1; book.m = book.m || {};
  for (const k of Object.keys(m)) {
    if (!Array.isArray(m[k]) || !m[k].length) continue;
    const x = book.m[k] || (book.m[k] = { o: null, c: null, mv: [] }), v = look(at, m[k]), bet = v[4] === 0;
    /* the first and the last list of lines: open ones, or lines without a price as long as the market was never open (p) */
    if (bet || (v[4] === 2 && !x.p)) { if (!x.o || (bet && !x.p)) x.o = [at, m[k]]; x.c = [at, m[k]]; if (bet) x.p = 1; }
    if (v[4] !== 1 && FULL.has(k)) { book.first = book.first || at; book.last = at; }
    if (moved(x.mv[x.mv.length - 1], v)) x.mv.push(v);
  }
  return true;
}
const FINAL = new Set([100, 110, 120]);
export function foldPiece(st, piece) {
  /* a piece that is older than what the game holds, or read a second time, changes nothing: not its name, not its day */
  /* LOCKED NOTE #824: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const old = (id, src) => { const day = st.at.get(id), g = day && st.days.get(day)[id]; return !!(g && g[src] && piece.at <= (g[src].seen || 0)); };
  let used = 0;
  for (const g of piece.g || []) {
    /* LOCKED NOTE #825: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!g || !(g.t > 0)) continue;
    if (piece.src === "sr") {
      const id = String(g.i), x = gameAt(st, id, g.t), final = !!g.r && (FINAL.has(g.s) || g.ms === "result");
      x.t = g.t; if (g.h[0]) { x.hn = g.h; x.an = g.a; } if (!x.h) { x.h = g.h[0]; x.a = g.a[0]; x.l = g.l; x.c = g.c; x.li = g.li; }
      for (const k of ["hi", "ai", "si", "w", "ng"]) if (g[k] != null) x[k] = g[k];
      /* LOCKED NOTE #889: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (final) x.r = { s: g.s, r: g.r, p: g.p, px: g.px, ot: g.ot, at: piece.at }; else { if (g.t > piece.at) delete x.r; /* planned again for later: it is no longer over */ if (!x.r) x.st = [g.s, g.ms || null, piece.at]; }
      used++; continue;
    }
    if (!(g.t > piece.at)) continue;
    if (piece.src === "sb") {
      if (old(String(g.i), "sb")) continue;
      const x = gameAt(st, String(g.i), g.t); x.t = g.t;
      for (const k of ["h", "a", "hi", "ai", "l", "li", "c", "v"]) if (g[k] != null && g[k] !== "") x[k] = g[k];
      if (addLines(x.sb || (x.sb = {}), piece.at, g.m)) used++;
    } else if (piece.src === "cb") {
      /* once joined, the game keeps the start time and names of its own list */
      const own = "cb" + g.i, id = st.alias.get(own) || own; if (old(id, "cb")) continue; const x = id === own ? gameAt(st, own, g.t) : gameAt(st, id, st.days.get(st.at.get(id))[id].t), b = x.cb || (x.cb = { id: g.i });
      if (id === own) { x.t = g.t; x.h = g.h; x.a = g.a; x.l = g.l; x.li = g.li; }
      if (addLines(b, piece.at, b.rev ? turn(g.m) : g.m)) used++;
    }
  }
  return used;
}

/* a Cloudbet game is stored under the game's Sportradar number as soon as that game is known: first by the number the hourly names job found (known), then by the engine's one
   name rule (shared/bb-teams.js), and then always both teams must fit, because every league of the world is in one list here */
export function joinCloudbet(st, known = {}) {
  let joined = 0, open = 0; const near = new Map(), WOMEN = /women|femen|femin|damen|ladies|wnba|\bw\b/i;
  const list = (day) => { if (!near.has(day)) near.set(day, Object.entries(st.days.get(day) || {}).filter(([id]) => !id.startsWith("cb")).map(([id, g]) => { const all = (n, own) => [...new Set([own, ...(n ? [n[1], n[0]] : [])].filter(Boolean))]; return { id, t: g.t, h: all(g.hn, g.h), a: all(g.an, g.a), ha: g.hn && g.hn[3], aa: g.an && g.an[3], w: WOMEN.test(g.l || "") }; })); return near.get(day); };
  for (const [day, games] of [...st.days]) for (const own of Object.keys(games)) {
    if (!own.startsWith("cb")) continue;
    const g = games[own], num = String((known[own.slice(2)] || [])[0] || ""), sure = num && st.at.has(num) ? num : "", pool = sure ? list(st.at.get(sure)).filter((x) => x.id === sure) : [dayOf(g.t - 3 * HOUR), day, dayOf(g.t + 3 * HOUR)].filter((d, k, a) => a.indexOf(d) === k).flatMap(list);
    const hit = T.findGame(pool, { t: g.t, h: g.h, a: g.a, w: WOMEN.test(g.li || g.l || "") }, { sameLeague: !!sure }); if (!hit) { open++; continue; }
    const id = hit.g.id, to = st.days.get(st.at.get(id))[id], book = hit.swapped ? turnBook(g.cb) : g.cb;
    /* LOCKED NOTE #818: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* LOCKED NOTE #865: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (to.cb && firstLook(book) > (to.cb.seen || 0)) to.cb = goOn(to.cb, book); else if (to.cb && (book.seen || 0) && firstLook(to.cb) > book.seen) to.cb = goOn(book, to.cb); /* the older half may come second */ else if (!to.cb) to.cb = book; else { const big = (to.cb.n || 0) < (book.n || 0) ? book : to.cb, small = big === book ? to.cb : book; /* the lines only the smaller record has are kept */ for (const k of Object.keys(small.m || {})) if (!(big.m = big.m || {})[k]) big.m[k] = small.m[k]; to.cb = big; }
    st.alias.set(own, id); st.changed.add(st.at.get(id)); st.changed.add(day); st.at.delete(own); delete games[own]; joined++;
  }
  return { joined, open };
}

/* a new Cloudbet number for the same game: the later record goes on where the earlier one ended */
const firstLook = (b) => ((b.s || [])[0] || 0) * 60e3;
function goOn(a, b) {
  const m = Object.assign({}, a.m), end = (a.s || []).reduce((x, y) => x + y, 0);
  /* LOCKED NOTE #1156: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  for (const k of Object.keys(b.m || {})) { const x = m[k], y = b.m[k]; m[k] = x ? { p: x.p || y.p, o: x.p || !y.p ? x.o || y.o : y.o, c: y.p || !x.p ? y.c || x.c : x.c, mv: x.mv.concat(y.mv.slice(y.mv.length && !moved(x.mv[x.mv.length - 1], y.mv[0]) ? 1 : 0)) /* the same line under the new number is no move */ } : y; }
  return Object.assign({}, a, b, { m, rev: b.rev, first: a.first || b.first, last: b.last || a.last, n: (a.n || 0) + (b.n || 0), s: (a.s || []).concat(b.s[0] - end, b.s.slice(1)) });
}

/* how much of a finished day is really covered */
export function coverage(games, now) {
  const over = Object.values(games).filter((g) => g.t < now - 3 * HOUR), all = over.filter((g) => g.sb || g.cb), pct = (n, of) => (of ? Math.round(1000 * n / of) / 10 : null);
  const book = (k) => { const b = all.filter((g) => g[k]), left = b.filter((g) => g[k].last).map((g) => (g.t - g[k].last) / 60e3).sort((x, y) => x - y);
    /* LOCKED NOTE #866: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    return { games: b.length, first: pct(b.filter((g) => g[k].first && g.t - g[k].first >= OPEN_BEFORE_MS).length, b.length), last: pct(b.filter((g) => g[k].last && g.t >= g[k].last && g.t - g[k].last <= CLOSE_WITHIN_MS).length, b.length), lastMin: left.length ? Math.round(left[left.length >> 1]) : null }; };
  /* LOCKED NOTE #868: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return { games: all.length, of: over.length, both: all.filter((g) => g.sb && g.cb).length, sb: book("sb"), cb: book("cb"), score: pct(over.filter((g) => g.r).length, over.length) /* of every finished game, with lines or not */ };
}

/* Which bookmaker moves its line first. For every game whose total moved 1.5 points or more the same way at both, the moment each one passed half of its own move is known only
   between two looks; it counts as first only when these two spans do not overlap. late: minutes Cloudbet was behind (+) or ahead (-), middle of all games */
export function whoFirst(days) {
  const out = { games: 0, moved: 0, sb: 0, cb: 0, open: 0, late: null }, lag = [];
  const path = (b) => { const mv = (((b.m || {})["225"] || {}).mv || []).filter((v) => v[1] !== null && v[4] !== 1); let at = 0; const looks = (b.s || []).map((d) => (at += d) * 60e3), line = (t) => { let l = null; for (const v of mv) if (v[0] <= t + 60e3) l = v[1]; return l; }; return looks.map((t) => [t, line(t)]).filter((x) => x[1] !== null); };
  for (const games of days) for (const g of Object.values(games)) {
    if (!g.sb || !g.cb) continue; const p = [path(g.sb), path(g.cb)]; if (p.some((x) => x.length < 3)) continue; out.games++;
    const from = Math.max(p[0][0][0], p[1][0][0]), to = Math.min(p[0][p[0].length - 1][0], p[1][p[1].length - 1][0]), both = p.map((x) => x.filter((v) => v[0] >= from - 30 * 60e3 && v[0] <= to + 30 * 60e3)); if (both.some((x) => x.length < 3)) continue;
    const by = both.map((x) => x[x.length - 1][1] - x[0][1]); if (by.some((d) => Math.abs(d) < 1.5) || by[0] * by[1] < 0) continue; out.moved++;
    const [s, c] = both.map((x, i) => { const k = x.findIndex((v) => (v[1] - x[0][1]) * Math.sign(by[i]) >= Math.abs(by[i]) / 2); return [x[k - 1][0], x[k][0]]; });
    if (s[1] < c[0]) out.sb++; else if (c[1] < s[0]) out.cb++; else out.open++;
    lag.push(((c[0] + c[1]) - (s[0] + s[1])) / 2 / 60e3);
  }
  lag.sort((x, y) => x - y); if (lag.length) out.late = Math.round(lag[lag.length >> 1]); return out;
}

/* when SportyBet last answered the Worker, read from the Worker's own copy: times and counts only */
export async function sportyHealth(read, now) {
  const get = async (k) => { try { return JSON.parse(await read(k)); } catch (_e) { return null; } }, ago = (t) => (Number(t) > 0 ? Math.round((now - t) / 60e3) + " min ago" : "never");
  const m = await get("bb-sb-snapshot/v1/meta.json") || {}, i = await get("bb-sb-snapshot/v1/index.json") || {}, log = m.log || [], ok = (x) => !x.limited && !x.error, share = (list) => list.filter(ok).length + " of " + list.length;
  /* whether a page or a long wait before a read changes how often SportyBet answers */
  const pages = [...new Set(log.map((x) => x.page))].sort().map((p) => "page " + p + " " + share(log.filter((x) => x.page === p))), wait = log.map((x, i) => [x, i ? (x.at - log[i - 1].at) / 60e3 : null]).filter((x) => x[1] !== null), after = (a, b) => share(wait.filter((x) => x[1] >= a && x[1] < b).map((x) => x[0]));
  return ["SportyBet list: asked " + ago(m.lastAt) + ", last answer " + ago(m.lastOkAt) + ", " + (m.dayCount || 0) + " reads on " + m.day + ", " + (i.n || 0) + " games on " + (i.pages || 0) + " pages; last error " + (m.lastErr || "none") + ", refused " + (m.limitedTotal || 0) + " times" + (Number(m.pausedUntil) > now ? ", paused for " + Math.round((m.pausedUntil - now) / 60e3) + " more min" : "") + "; answered " + share(log) + " of its last reads (" + pages.join(", ") + "; asked again after up to 15 min " + after(0, 15.5) + ", after up to 1 h " + after(15.5, 61) + ", later " + after(61, 1e9) + ").",
    "SportyBet reads: " + log.slice(-40).map((x) => new Date(x.at).toISOString().slice(5, 16) + " page " + x.page + " " + (x.error || x.limited ? "FAILED " + (x.error || "limit") : x.rows + " games")).join(" | ")];
}
/* Is a part of the recorder silent? Cloudbet is read every 15 minutes, the score lists only every two hours, so an hour without one is normal. */
export function silent(state, now) {
  const old = (src, hours) => { const at = Number(state && state[src] && state[src].okAt) || 0; return at && now - at <= hours * HOUR ? null : at ? Math.round((now - at) / 60e3) + " min ago" : "never"; }, cb = old("cb", 3), sr = old("sr", 5);
  return [cb && "Cloudbet's lines were last saved " + cb, sr && "a score list was last saved " + sr].filter(Boolean).join(", ") || null;
}
/* what the folded pieces held: a source that answers without lines has to be seen */
export function pieceCount() { return { sb: { pieces: 0, looks: 0, ids: new Set(), open: 0, bare: 0, shut: 0 }, cb: { pieces: 0, looks: 0, ids: new Set(), open: 0, bare: 0, shut: 0 }, sr: { pieces: 0, looks: 0, ids: new Set(), open: 0, bare: 0, shut: 0 } }; }
export function countPiece(all, piece) {
  const c = all[piece.src]; if (!c) return; c.pieces++;
  for (const g of piece.g || []) { if (!g) continue; c.looks++; c.ids.add(g.i); if (piece.src !== "sr" && g.m && g.m["225"] && g.m["225"].length) c[["open", "shut", "bare"][look(0, g.m["225"])[4]]]++; }
}

/* LOCKED NOTE #2330: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* only one job folds at a time: a mark that is younger than 45 minutes belongs to a job at work. It is read again after two seconds, so of two that start together one goes on */
export async function takeFoldLock(get, put, me, sleep = (ms) => new Promise((r) => setTimeout(r, ms))) {
  const b = await get().catch(() => null), age = Date.now() - Number(b && b.at);
  if (b && String(b.id) !== String(me) && age > -60e3 && age < 45 * 60e3) return false;
  await put({ id: String(me), at: Date.now() }); await sleep(2000);
  const again = await get().catch(() => null); return !!(again && String(again.id) === String(me));
}
let releaseFold = null;
async function main() { try { await fold(); } finally { if (releaseFold) await releaseFold(); } }
async function fold() {
  const T = String(process.env.CF_TOKEN || "").trim(), A = String(process.env.CF_ACC || "").trim(), WRITE = process.argv.includes("--write");
  if (!T || !A) { console.log("CF_TOKEN and CF_ACC are needed."); process.exit(1); }
  const base = (process.env.CF_API || "https://api.cloudflare.com/client/v4") + "/accounts/" + A + "/r2/buckets/" + (process.env.R2_BUCKET || "thebetceobrain") + "/objects";
  const call = async (url, opt) => {
    for (let i = 0; ; i++) {
      const r = await fetch(url, Object.assign({ signal: AbortSignal.timeout(60000) }, opt, { headers: Object.assign({ Authorization: "Bearer " + T }, opt && opt.headers) })).catch((e) => ({ ok: false, status: 0, why: String(e && e.message || e) }));
      if (r.ok || r.status === 404) return r;
      if (i >= 4 || (r.status && r.status !== 429 && r.status < 500)) throw new Error("storage answered " + (r.status || r.why));
      await new Promise((f) => setTimeout(f, 1500 * (i + 1)));
    }
  };
  const obj = (k) => base + "/" + encodeURIComponent(k);
  if (WRITE) {
    const me = String(process.env.GITHUB_RUN_ID || "own") + ":" + process.pid + ":" + Date.now(), mark = obj(LH_PREFIX + "busy.json"), get = async () => { const r = await call(mark); return r.ok ? r.json() : null; };
    if (!(await takeFoldLock(get, (v) => call(mark, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) }), me))) { console.log("::notice::Another job folds the lines right now; this run leaves it to that one."); return; }
    releaseFold = async () => { const b = await get().catch(() => null); if (b && String(b.id) === me) await call(mark, { method: "DELETE" }).catch(() => {}); };
  }
  const list = async (prefix) => { const out = []; let cur = null; for (;;) { const j = await (await call(base + "?per_page=1000&prefix=" + encodeURIComponent(prefix) + (cur ? "&cursor=" + encodeURIComponent(cur) : ""))).json(); (j.result || []).forEach((o) => { if (String(o.key).startsWith(prefix)) out.push(o.key); }); cur = j.result_info && j.result_info.cursor; if (!(j.result_info && j.result_info.is_truncated)) return out; if (!cur) throw new Error("the list of files broke off"); } };
  const stOf = async () => { const r = await call(obj(LH_PREFIX + "state.json")); return r.ok ? await r.json() : null; };

  const now = Date.now(), keyAt = (k) => Number((/-(\d+)\.json$/.exec(k) || [])[1]) || 0, state = await stOf();
  console.log("Recorder state:", JSON.stringify(state));
  const keys = (await list(RAW)).filter(keyAt).sort((a, b) => keyAt(a) - keyAt(b)), have = (await list(DAYS)).map((k) => (/(\d{4}-\d\d-\d\d)\.json\.gz$/.exec(k) || [])[1]).filter(Boolean);
  const kind = (s) => keys.filter((k) => k.startsWith(RAW + s + "-")).length;
  for (const line of await sportyHealth(async (k) => { const r = await call(obj(k)); return r.ok ? await r.text() : null; }, now)) console.log(line);
  console.log("Pieces waiting: " + keys.length + " (SportyBet " + kind("sb") + ", Cloudbet " + kind("cb") + ", scores " + kind("sr") + "); day files: " + have.length);
  const quiet = silent(state, now);
  if (!keys.length) { if (WRITE && quiet) throw Object.assign(new Error("The recorder is not working: " + quiet + "."), { own: true }); return; }
  const st = newStore(), from = dayOf(keyAt(keys[0]) - 4 * DAY);
  for (const day of have.filter((d) => d >= from)) { const r = await call(obj(DAYS + day + ".json.gz")); if (!r.ok) throw new Error("day file " + day + " could not be read"); loadDay(st, day, JSON.parse(zlib.gunzipSync(Buffer.from(await r.arrayBuffer())).toString("utf8"))); }
  const done = [], seen = pieceCount(); let bad = 0, rows = 0;
  for (let i = 0; i < keys.length; i += 8) {
    const got = await Promise.all(keys.slice(i, i + 8).map(async (k) => { const r = await call(obj(k)); return [k, r.ok ? await r.text() : null]; }));
    for (const [k, text] of got) { let p = null; try { p = JSON.parse(text); if (p.src === "cb" && p.raw) p = lhPackCloudbet(p.raw, p.at); } catch (_e) { p = null; } if (!p || p.v !== 1 || !Array.isArray(p.g)) { bad++; continue; } try { rows += foldPiece(st, p); countPiece(seen, p); done.push(k); } catch (e) { bad++; console.log("::warning::A piece could not be read: " + String((e && e.message) || e).slice(0, 120)); } }
  }
  const names = await call(obj("bb-names/v1/names.json")).then((r) => (r.ok ? r.json() : null)).catch(() => null), j = joinCloudbet(st, (names && names.games) || {});
  console.log("Folded " + done.length + " pieces (" + rows + " looks at a game), " + bad + " unreadable. Cloudbet games joined to their game: " + j.joined + ", not found: " + j.open + ".");
  for (const [src, name] of [["sb", "SportyBet"], ["cb", "Cloudbet"], ["sr", "Scores"]]) { const c = seen[src]; console.log(name + ": " + c.pieces + " pieces, " + c.ids.size + " games, " + c.looks + " looks" + (src === "sr" ? "" : "; full-game total open " + c.open + ", without a price " + c.bare + ", closed " + c.shut) + "."); }
  let bytes = 0; const changed = [...st.changed].sort();
  for (const day of changed) {
    const gz = zlib.gzipSync(JSON.stringify({ v: 1, day, at: now, games: st.days.get(day) }), { level: 9 }); bytes += gz.length;
    if (WRITE) await call(obj(DAYS + day + ".json.gz"), { method: "PUT", headers: { "Content-Type": "application/gzip" }, body: gz });
  }
  const cov = {}; let old = {}; { const r = await call(obj(LH_PREFIX + "coverage.json")); if (r.ok) { try { old = (await r.json()).days || {}; } catch (_e) { old = {}; } } }
  for (const [day, games] of st.days) if (day < dayOf(now) && Object.keys(games).length) cov[day] = coverage(games, now);
  for (const day of Object.keys(cov).sort()) { const c = cov[day]; if (c.games) console.log(day + ": " + c.games + " of " + c.of + " games with lines, final score " + c.score + "% | SportyBet " + c.sb.games + ": first line " + c.sb.first + "%, last line " + c.sb.last + "% (" + c.sb.lastMin + " min before the start) | Cloudbet " + c.cb.games + ": first line " + c.cb.first + "%, last line " + c.cb.last + "% (" + c.cb.lastMin + " min) | both " + c.both); }
/* LOCKED NOTE #2511: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const w = whoFirst([...st.days.values()]); console.log("Who moves the total first: " + w.moved + " of " + w.games + " games with both bookmakers moved 1.5 points or more; SportyBet first " + w.sb + ", Cloudbet first " + w.cb + ", too close to tell " + w.open + "; Cloudbet later by " + w.late + " minutes in the middle game.");
  console.log((WRITE ? "Stored " : "Would store ") + changed.length + " day files, " + (bytes / 1e6).toFixed(2) + " MB packed.");
  if (!WRITE) return;
  const all = Object.assign(old, cov), keep = Object.keys(all).sort().slice(-400), days = {}; keep.forEach((d) => { days[d] = all[d]; });
  await call(obj(LH_PREFIX + "coverage.json"), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ v: 1, at: now, days }) });
  for (let i = 0; i < done.length; i += 8) await Promise.all(done.slice(i, i + 8).map((k) => call(obj(k), { method: "DELETE" })));
  console.log("Deleted " + done.length + " folded pieces.");
  if (!seen.sb.looks) console.log("::warning::No SportyBet line was saved since the last run: SportyBet let no read through.");
  if (quiet) throw Object.assign(new Error("A part of the recorder is not working: " + quiet + "."), { own: true });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.log("::error::" + (e && e.own ? "" : "Line history: ") + (e && e.message || e)); process.exit(1); });
