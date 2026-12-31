/* Design (owner's orders of 30 Dec 2026): the lines come from three bookmakers alone: Bangbet, SportyBet and Superbet. Here Bangbet and Superbet are read; SportyBet's list is read elsewhere.
   All three name a game by the same number, so no game is matched by its team names. The timer reads the soonest games first, a few in each run; a game that is opened is read at that moment
   (booksNow). A bookmaker that refuses is left alone for longer and longer. Which line counts is decided in book-lines.js.
   The same file stands in all six engines; what differs between them is in books-sport.js. */
import { PREFIX, SPORT, MARKETS, FULL, FEW, SUPER, PER_RUN, BLOCKED, AHEAD_H, FAR_MIN } from "./books-sport.js";
const MIN = 60e3, HOUR = 36e5, LIST_MS = 72 * HOUR, SB = "https://production-superbet-offer-pl.freetls.fastly.net/v2/pl-PL/events/";
export const BOOKS = {
  bangbet: { list: "https://bet-api.bangbet.com/api/bet/match/list", event: "https://bet-api.bangbet.com/api/bet/match/odds", listEveryMs: 30 * MIN, perRun: PER_RUN, dailyCap: PER_RUN * 250 },
  ...(SUPER ? { superbet: { list: SB + "by-date", event: SB, listEveryMs: 60 * MIN, perRun: 1, dailyCap: 300 } } : {}),
};
export const BOOKS_PREFIX = PREFIX, AHEAD_MS = AHEAD_H * HOUR, MAX_AGE_MS = 90 * MIN, MAX_BYTES = 1500000;
const PAUSE0 = 15 * MIN, PAUSE_MAX = 6 * HOUR, own = (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null);
/* a game is read again after: close to the start sooner */
export const readEvery = (toStart) => (toStart <= 1.5 * HOUR ? 25 * MIN : toStart <= 6 * HOUR ? 55 * MIN : FAR_MIN * MIN);

const price = (v) => { const n = typeof v === "number" || typeof v === "string" && v.trim() ? Number(v) : NaN; return n > 1 && n < 1000 ? n : null; };
const line = (v) => { const n = v == null || String(v).trim() === "" ? NaN : Number(v); return Number.isFinite(n) ? n : null; };
/* a price is kept only as a whole market line with every side open. The key is the market's number, the part of the game when it has one, and the line: { "225|219.5": [over, under], "236:1|56.5": [over, under],
   "223|-9.5": [home, away], "219|": [home, away] } */
function keep(out, key, sides, n) { const p = []; for (let i = 0; i < n; i++) p.push(price(sides[i])); if (p.every((x) => x !== null)) out[key] = p; }

/* Bangbet: the same market and outcome numbers as SportyBet. MARKETS: { number: [outcome numbers, name of the line or null, name of the part or null, what else has to stand there: { name: value }] }. A market with
   two lines at once, a total and a handicap, has both names in a list, and its key has both: "1174|226.5,-4.5" */
export function bangbetPrices(body, shut = {}) {
  const out = {}, groups = body && body.data && Array.isArray(body.data.marketList) ? body.data.marketList : [];
  const each = (m) => {
    if (!m || typeof m !== "object") return;
    if (!Array.isArray(m.outcomes)) { for (const k of Object.keys(m)) if (Array.isArray(m[k])) m[k].forEach(each); return; }
    const M = own(MARKETS, String(m.id)); if (!M) return; const [ids, ln, part, set] = M, all = ln ? [].concat(ln) : [];
    const spec = {}; for (const x of String(m.specifiers || "").split(/[&|]/)) { const at = x.indexOf("="); if (at > 0) spec[x.slice(0, at)] = x.slice(at + 1); }
    if (Object.keys(spec).some((k) => !all.includes(k) && k !== part && !(set && set[k] === spec[k])) || set && Object.keys(set).some((k) => spec[k] !== set[k])) return; /* a line of something else */
    const ls = all.map((k) => line(spec[k])), l = ls.includes(null) ? null : ls.join(","), q = part ? (/^[1-9]$/.exec(spec[part] || "") || [])[0] : ""; if (l === null || q === undefined) return;
    const key = m.id + (q ? ":" + q : "") + "|" + l, side = (id) => m.outcomes.find((x) => x && String(x.id) === id);
    if (m.active !== false) keep(out, key, ids.map((id) => { const o = side(id); return o && o.active !== false ? o.odds : null; }), ids.length);
    if (!out[key] && ids.every(side)) shut[key] = 1; /* closed for the moment: the line is known, a price is not */
  };
  groups.forEach(each); return out;
}
/* SportyBet's stored copy in the same shape */
export const sportyPrices = (markets) => bangbetPrices({ data: { marketList: (Array.isArray(markets) ? markets : []).filter((m) => m && m.suspended !== true && (m.status == null || String(m.status) === "0")).map((m) => ({ id: m.id, specifiers: m.specifier, outcomes: (Array.isArray(m.outcomes) ? m.outcomes : []).map((o) => (o ? { id: o.id, odds: o.odds != null ? o.odds : o.paid, active: !(o.isActive === false || String(o.isActive) === "0") } : null)) })) } });
/* one game: start, both teams, league, and the numbers of the country, the league and the teams */
const last = (v) => (/(\d+)$/.exec(String(v == null ? "" : v)) || [])[1] || "";
const gameOf = (m, at) => ({ at, h: String(m.homeTeamName || ""), a: String(m.awayTeamName || ""), l: String(m.tournamentName || ""), c: last(m.categoryId), t: last(m.tournamentId), hi: last(m.homeTeamId), ai: last(m.awayTeamId) });
export function bangbetGames(body, now) {
  const out = {}, groups = body && body.data && Array.isArray(body.data.data) ? body.data.data : null; if (!groups) return null;
  for (const g of groups) for (const m of g && Array.isArray(g.matchVoList) ? g.matchVoList : []) {
    const id = (/^sr:match:(\d{1,12})$/.exec(String(m && (m.betradarId || m.id) || "")) || [])[1], at = Number(m && m.scheduledTime);
    if (!id || !(at > now) || m.virtualTag || m.simTag || BLOCKED.test(String(m.tournamentName || ""))) continue;
    out[id] = gameOf(m, at);
  }
  return out;
}
/* Superbet: its own market numbers (SUPER.markets: { its number: [our number, where the part of the game stands: "" none, "first" as 2-55.5, "last" as -0.5-2, "name" as Home Team-51.5] }); the side stands in "code", and where that is empty
   in the Polish name ("powyżej" is over, "poniżej" is under) or, for two teams, in the order they are listed in */
export function superbetPrices(body) {
  const out = {}, e = body && Array.isArray(body.data) ? body.data[0] : null, lines = {}; if (!SUPER) return out;
  for (const o of e && Array.isArray(e.odds) ? e.odds : []) {
    const S = o && own(SUPER.markets, String(o.marketId)); if (!S || o.status !== "active") continue; const [id, where] = S, [ids, ln] = MARKETS[id], s = String(o.specialBetValue == null ? "" : o.specialBetValue);
    let l = "", q = ""; if (where === "name") l = (/-(\d+(?:\.\d+)?)$/.exec(s) || [])[1]; else if (where) { const m = (where === "first" ? /^([1-9])(?:-(-?\d+(?:\.\d+)?))?$/ : /^(-?\d+(?:\.\d+)?)-([1-9])$/).exec(s); if (!m) continue; q = where === "first" ? m[1] : m[2]; l = where === "first" ? m[2] : m[1]; } else l = s;
    if (ln) { l = line(l); if (l === null) continue; } else if (l) continue; else l = "";
    const code = String(o.code == null ? "" : o.code).trim(), name = String(o.name || "").toLowerCase(), teams = ids[0] !== "12"; let side;
    if (teams) { side = code ? { 1: 0, 2: 1 }[code] : undefined; if (!code && ln) { const m = /\((-?\d+(?:\.\d+)?)\)\s*$/.exec(name), first = String(e.matchName || "").toLowerCase().split("·")[0]; side = m && first && name.startsWith(first + " (") && Number(m[1]) === l ? 0 : m && Number(m[1]) === -l && !name.startsWith(first + " (") ? 1 : undefined; } }
    else side = code ? { "+": 0, "-": 1 }[code] : /^powy/.test(name) ? 0 : /^poni/.test(name) ? 1 : undefined;
    if (side === undefined) continue; const key = id + (q ? ":" + q : "") + "|" + l; (lines[key] = lines[key] || [])[side] = o.price;
  }
  for (const k of Object.keys(lines)) keep(out, k, lines[k], 2);
  return out;
}
export function superbetGames(body, now) {
  if (!body || !Array.isArray(body.data)) return null; const out = {};
  for (const e of body.data) { const id = String(e && e.betradarId || ""), at = Date.parse(String(e && e.matchDate || "").replace(" ", "T") + "Z"); if (/^\d{1,12}$/.test(id) && at > now && Number(e.eventId) > 0) { const n = String(e.matchName || "").split("·"); out[id] = { at, id: Number(e.eventId), h: n[0] || "", a: n[1] || "", l: "" }; } }
  return out;
}

const stamp = (ms) => new Date(ms).toISOString().slice(0, 16).replace("T", " ") + ":00";
async function ask(deps, url, init) {
  let r; try { r = await deps.fetch(url, init); } catch (e) { return { error: "no_answer" }; }
  if (r.status !== 200) return { error: "http_" + r.status, refused: r.status === 403 || r.status === 429 || r.status === 451 };
  const text = await r.text(); if (text.length > MAX_BYTES) return { error: "too_large" };
  try { return { body: JSON.parse(text) }; } catch (_e) { return { error: "not_json", refused: /<html|<!doctype/i.test(text.slice(0, 200)) }; }
}
const POST = (o) => ({ method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(o) }), GET = { headers: { "Accept": "application/json" } };
const listOf = {
  bangbet: async (deps, now, page) => { const r = await ask(deps, BOOKS.bangbet.list, POST({ sportId: "sr:sport:" + SPORT, pageNo: page, pageSize: 300 })); return r.error ? r : { games: bangbetGames(r.body, now), more: Number(r.body.data && r.body.data.total) > page * 300 }; },
  superbet: async (deps, now) => { const r = await ask(deps, BOOKS.superbet.list + "?offerState=prematch&sportId=" + SUPER.sport + "&startDate=" + encodeURIComponent(stamp(now)).replace(/%20/g, "+") + "&endDate=" + encodeURIComponent(stamp(now + AHEAD_MS)).replace(/%20/g, "+"), GET); return r.error ? r : { games: superbetGames(r.body, now) }; },
};
const readOf = {
  bangbet: async (deps, id) => { const r = await ask(deps, BOOKS.bangbet.event, POST({ sportId: "sr:sport:" + SPORT, matchId: "sr:match:" + id, producer: 3 })); if (r.error) return r; const d = r.body && r.body.data; if (!d || String(d.betradarId || d.id) !== "sr:match:" + id) return { error: "other_game" }; const shut = {}, p = bangbetPrices(r.body, shut); return { p, shut, g: gameOf(d, Number(d.scheduledTime)) }; },
  superbet: async (deps, id, g) => { const r = await ask(deps, BOOKS.superbet.event + g.id, GET); if (r.error) return r; const e = r.body && Array.isArray(r.body.data) ? r.body.data[0] : null; return e && String(e.betradarId) === id ? { p: superbetPrices(r.body) } : { error: "other_game" }; },
};
const boxes = (p) => new Set(Object.keys(p || {}).map((k) => k.split("|")[0]).filter((k) => !FEW.includes(k))).size;
/* which games are asked now: not read lately, soonest first */
export function nextGames(games, now, n, wanted) {
  return Object.keys(games || {}).filter((id) => { const g = games[id], left = g.at - now; return left > 0 && left <= AHEAD_MS && now - (Number(g.r) || 0) >= readEvery(left) - 30e3 && (!wanted || wanted(id, g)); })
    .sort((x, y) => games[x].at - games[y].at || (Number(games[x].r) || 0) - (Number(games[y].r) || 0)).slice(0, n);
}
async function round(env, deps, now, name, all) {
  const set = BOOKS[name], B = env.BRAIN_BUCKET, m = all[name] = all[name] && typeof all[name] === "object" ? all[name] : {}, day = new Date(now).toISOString().slice(0, 10);
  if (m.day !== day) { m.day = day; m.reads = 0; m.failed = 0; m.kept = 0; }
  if (Number(m.pausedUntil) > now) return; m.games = m.games && typeof m.games === "object" ? m.games : {};
  const bad = (r, what) => { m.failed++; m.err = what + " " + r.error; m.errAt = now; if (r.refused || (m.row = (Number(m.row) || 0) + 1) >= 3) { m.pauseMs = r.error === "http_403" || r.error === "http_451" ? PAUSE_MAX : Math.min(PAUSE_MAX, m.pauseMs ? m.pauseMs * 2 : PAUSE0); m.pausedUntil = now + m.pauseMs; m.row = 0; return true; } return false; };
  const good = () => { m.row = 0; m.pauseMs = 0; m.okAt = now; };
  if (now - (Number(m.listAt) || 0) >= set.listEveryMs - 30e3) {
    /* a long list comes in pages, one in each run; the games of the last page read end the round */
    if (m.reads >= set.dailyCap) return; m.reads++; const page = Number(m.page) > 1 ? m.page : 1; if (page === 1) m.roundAt = now;
    const r = await listOf[name](deps, now, page); if (!r.error && !r.games) r.error = "no_list";
    if (r.error) { if (bad(r, "list")) return; }
    else {
      good(); for (const id of Object.keys(r.games)) { const g = r.games[id], had = m.games[id]; if (g.at - now <= LIST_MS) m.games[id] = Object.assign(g, { s: now }, had ? { r: had.r, n: had.n, k: had.k } : {}); }
      if (r.more && page < 6) m.page = page + 1;
      else { m.page = 1; m.listAt = now; const old = Object.keys(m.games).filter((id) => m.games[id].at < now - 3 * HOUR || !(m.games[id].s >= m.roundAt) && m.games[id].at > now), gone = old.filter((id) => m.games[id].k); for (const id of old) delete m.games[id];
        /* a game that is over or was taken down is thrown away */
        if (gone.length && B.delete) await B.delete(gone.map((id) => PREFIX + name + "/" + id + ".json")); }
    }
  }
  /* Superbet is asked only for a game Bangbet does not list, shows little of, or has given no answer for in 90 minutes, and in the leagues of SUPER.always */
  const bang = all.bangbet && all.bangbet.games || {}, wanted = name === "superbet" ? (id, g) => { const b = bang[id]; return g.at - now <= 6 * HOUR && (!b || (SUPER.always || []).includes(b.t) || Number(all.bangbet.pausedUntil) > now || Number(b.r) > 0 && !(Number(b.n) >= FULL && now - Number(b.k) <= MAX_AGE_MS)); } : null;
  for (const id of nextGames(m.games, now, set.perRun, wanted)) {
    if (m.reads >= set.dailyCap) return; m.reads++; const g = m.games[id]; g.r = now;
    const r = await readOf[name](deps, id, g); if (r.error === "other_game") { m.failed++; g.n = 0; continue; } /* the game was taken down: no refusal */
    if (r.error) { if (bad(r, "game")) return; continue; }
    good(); g.n = boxes(r.p); g.k = now; m.kept++;
    const kept = await store(B, name, id, g, r, now); if (deps.kept) deps.kept(kept, g);
  }
}
/* one answer is put away. A box that is not in it any more keeps its last line for 90 minutes, without a price: the bookmaker has closed it for the moment */
const KEY = (name, id) => PREFIX + name + "/" + id + ".json", boxOf = (key) => key.split("|")[0], JSON_TYPE = { httpMetadata: { contentType: "application/json" } };
async function store(B, name, id, g, r, now) {
  let was = null; try { const o = await B.get(KEY(name, id)); was = o ? JSON.parse(await o.text()) : null; } catch (_e) { was = null; }
  const open = new Set(Object.keys(r.p).map(boxOf)), shut = {}; for (const k of Object.keys(r.shut || {})) if (!open.has(boxOf(k))) shut[k] = now;
  const said = new Set(Object.keys(shut).map(boxOf)), older = (k, at) => { if (at > 0 && now - at <= MAX_AGE_MS && !open.has(boxOf(k)) && !said.has(boxOf(k))) shut[k] = at; };
  if (was && was.v === 1) { for (const k of Object.keys(was.p || {})) older(k, was.at); for (const k of Object.keys(was.shut || {})) older(k, was.shut[k]); }
  const kept = { v: 1, book: name, id, at: now, start: g.at, home: g.h, away: g.a, league: g.l, p: r.p, ...(Object.keys(shut).length ? { shut } : {}) };
  await B.put(KEY(name, id), JSON.stringify(kept), JSON_TYPE); return kept;
}
/* the list of games as the timer last wrote it, held for half a minute */
let MEM = null; const running = new Map();
export async function booksMeta(env, now = Date.now()) {
  if (MEM && MEM.B === env.BRAIN_BUCKET && now - MEM.at >= 0 && now - MEM.at < 30e3) return MEM.all;
  let all = {}; try { const o = await env.BRAIN_BUCKET.get(PREFIX + "meta.json"); all = o ? JSON.parse(await o.text()) || {} : {}; } catch (_e) { all = {}; }
  MEM = { B: env.BRAIN_BUCKET, at: now, all }; return all;
}
/* Design: a game that is opened gets the lines of this moment. A copy younger than maxAge is good enough; else Bangbet is asked, and Superbet too when Bangbet shows little of the game.
   A bookmaker that refuses here is left alone by everybody for a quarter of an hour. When nobody answers, the copies of the last 90 minutes count. */
export async function booksNow(env, deps, rawId, now = Date.now(), maxAge = MIN) {
  const id = (/^(?:sr:match:)?(\d{1,12})$/.exec(String(rawId || "")) || [])[1]; if (!id || !env || !env.BRAIN_BUCKET) return [];
  const kept = await booksRead(env, id, now), all = await booksMeta(env, now), have = (n) => kept.find((k) => k.book === n);
  let stop = {}; try { const o = await env.BRAIN_BUCKET.get(PREFIX + "stop.json"); stop = o ? JSON.parse(await o.text()) || {} : {}; } catch (_e) { stop = {}; }
  const one = (name) => {
    const g = all[name] && all[name].games && all[name].games[id], old = have(name); if (old && now - old.at < maxAge || now < Number(stop[name]) || now < Number(all[name] && all[name].pausedUntil) || g && g.at <= now) return null;
    if (name === "superbet" && !g) return null; /* it is asked by a number of its own, which only its list knows */
    const k = name + id; if (!running.has(k)) running.set(k, (async () => {
      const r = await readOf[name](deps, id, g || {}); if (r.refused) { stop[name] = now + PAUSE0; await env.BRAIN_BUCKET.put(PREFIX + "stop.json", JSON.stringify(stop), JSON_TYPE); }
      const game = r.g && r.g.at > 0 ? r.g : g; return r.error || !game || !(game.at > now) ? null : store(env.BRAIN_BUCKET, name, id, game, r, now);
    })().catch(() => null).finally(() => running.delete(k)));
    return running.get(k);
  };
  const put = (k) => { if (!k) return; const i = kept.findIndex((x) => x.book === k.book); if (i < 0) kept.push(k); else kept[i] = k; };
  put(await one("bangbet")); const b = have("bangbet"), bg = all.bangbet && all.bangbet.games && all.bangbet.games[id]; if (BOOKS.superbet && !(b && boxes(b.p) >= FULL && !(bg && (SUPER.always || []).includes(bg.t)))) put(await one("superbet"));
  return kept;
}
export async function booksTick(env, deps, now) {
  const B = env && env.BRAIN_BUCKET; if (!B) return { ok: false, error: "no_store" }; now = now || Date.now();
  /* a memory that can not be read is no empty memory: this run asks nobody */
  let all = {}; { const o = await B.get(PREFIX + "meta.json"); if (o) { try { all = JSON.parse(await o.text()) || {}; } catch (_e) { all = {}; } } }
  { const o = await B.get(PREFIX + "stop.json").catch(() => null); let stop = {}; try { stop = o ? JSON.parse(await o.text()) || {} : {}; } catch (_e) { stop = {}; } for (const name of Object.keys(BOOKS)) if (Number(stop[name]) > now && all[name]) all[name].pausedUntil = Math.max(Number(all[name].pausedUntil) || 0, Number(stop[name])); }
  for (const name of Object.keys(BOOKS)) { try { await round(env, deps, now, name, all); } catch (e) { const m = all[name] = all[name] || {}; m.err = String(e && e.message || e).slice(0, 120); m.errAt = now; } }
  all.at = now; await B.put(PREFIX + "meta.json", JSON.stringify(all), { httpMetadata: { contentType: "application/json" } });
  return { ok: true };
}
/* the timer's other work goes first: this reader waits until all of it is done, so it never keeps a line waiting. It takes the place of ctx: const last = booksLast(ctx); ctx = last.ctx; ... last.run(bucket, now) */
export function booksLast(ctx, ask = (u, o) => fetch(u, Object.assign({ signal: AbortSignal.timeout(12000) }, o))) {
  const first = []; return {
    ctx: { waitUntil: (p) => { const q = Promise.resolve(p).catch(() => null); first.push(q); ctx.waitUntil(q); } },
    /* seen: what is done with the answers of this run ([[kept answer, the game in its list], ...]): the line recorder puts them away */
    run: (bucket, now, seen) => ctx.waitUntil(Promise.all(first).then(async () => { const got = []; await booksTick({ BRAIN_BUCKET: bucket }, { fetch: ask, kept: (k, g) => got.push([k, g]) }, now); if (seen && got.length) await seen(got); }).catch((e) => console.log("bookmakers", String(e && e.message || e)))),
  };
}
/* the kept prices of one game, never older than 90 minutes and never of a game that has started */
export async function booksRead(env, id, now) {
  const n = (/^(?:sr:match:)?(\d{1,12})$/.exec(String(id || "")) || [])[1], out = []; if (!n || !env || !env.BRAIN_BUCKET) return out;
  for (const name of Object.keys(BOOKS)) { try { const o = await env.BRAIN_BUCKET.get(PREFIX + name + "/" + n + ".json"), k = o ? JSON.parse(await o.text()) : null; if (k && k.v === 1 && k.p && now - k.at >= -MIN && now - k.at <= MAX_AGE_MS && k.start > now) out.push(k); } catch (_e) { /* the next bookmaker counts */ } }
  return out;
}
/* what the hourly report writes down: times and counts, never a price */
export function booksHealth(all, now) {
  return Object.keys(BOOKS).map((name) => { const m = all && all[name]; if (!m) return name + ": not asked yet";
    const g = Object.values(m.games || {}).filter((x) => x && x.at > now), ago = (t) => (Number(t) > 0 ? Math.round((now - t) / MIN) + " min ago" : "never"), soon = g.filter((x) => x.at - now <= 3 * HOUR), age = soon.filter((x) => x.k).map((x) => (now - x.k) / MIN).sort((a, b) => a - b);
    return name + ": last answer " + ago(m.okAt) + ", " + (m.reads || 0) + " reads today, " + (m.failed || 0) + " failed, " + g.length + " games listed; of the " + soon.length + " that start within 3 h " + age.length + " were read" + (age.length ? ", middle age " + Math.round(age[age.length >> 1]) + " min, oldest " + Math.round(age[age.length - 1]) + " min" : "") + ", " + FULL + " or more boxes in " + soon.filter((x) => x.n >= FULL).length + (Number(m.pausedUntil) > now ? "; paused for " + Math.round((m.pausedUntil - now) / MIN) + " more min" : "") + (m.err ? "; last error " + m.err + " " + ago(m.errAt) : ""); });
}
/* Design (owner's order of 30 Dec 2026): a prediction that has no price of its own gets, for the shadow measurement only, the price of another bookmaker at exactly the same market, line and side,
   with that bookmaker's name and the age of the price. It changes no line and no pick, and no page shows it. Nothing found is said with the reason, never filled in.
   asks: { id: the game, at: when it was predicted, market, part (quarter, period, set), line: as the bookmaker writes it (a handicap from the home side), side: its place in MARKETS, home, away: names when known, put } */
const SAVED_MS = 30 * MIN, words = (t) => new Set(String(t || "").normalize("NFKD").toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").filter((w) => w.length > 2)), meet = (a, b) => { const x = words(a), y = words(b); return [...x].some((w) => y.has(w)); };
/* the two teams stand the other way round at this bookmaker */
export const crossed = (k, q) => !!(q.home && q.away) && meet(q.home, k.away) && meet(q.away, k.home) && !(meet(q.home, k.home) && meet(q.away, k.away));
export function shadowPrice(kept, q, now) {
  const none = (reason) => ({ v: 1, status: "PRICE_MISSING", reason }), line = q.line === null || q.line === undefined || q.line === "" ? NaN : Number(q.line), set = MARKETS[q.market]; if (!set || !(q.side >= 0 && q.side < set[0].length)) return none("MARKET_NOT_LISTED");
  if (set[1] && !Number.isFinite(line)) return none("NO_LINE"); if (!Array.isArray(kept) || !kept.length) return none("NO_OTHER_BOOK");
  const key = q.market + (q.part ? ":" + q.part : "") + "|" + (set[1] ? line + 0 || 0 : ""), good = (x) => typeof x === "number" && x > 1 && x < 1000; let why = "LINE_NOT_LISTED";
  for (const k of kept) {
    if (!(now - k.at <= MAX_AGE_MS)) { why = "TOO_OLD"; continue; } if (crossed(k, q)) { why = "TEAM_ORDER_UNKNOWN"; continue; }
    const row = Object.prototype.hasOwnProperty.call(k.p, key) ? k.p[key] : null; if (!Array.isArray(row) || !good(row[q.side])) continue;
    return { v: 1, status: "PRICED", reason: null, book: k.book, market: key, line: set[1] ? line + 0 || 0 : null, price: row[q.side], oppositePrice: row.length === 2 && good(row[1 - q.side]) ? row[1 - q.side] : null, quoteAt: k.at, ageMs: Math.max(0, now - k.at) };
  }
  return none(why);
}
export async function shadowPrices(bucket, asks, now = Date.now()) {
  try {
    /* a prediction that is saved long after it was made would get a price of another moment: it gets none */
    const late = (q) => !(q.at > 0) || Math.abs(now - q.at) > SAVED_MS, ids = [...new Set((asks || []).filter((q) => !late(q)).map((q) => String(q.id)))].slice(0, 60), kept = new Map();
    for (let i = 0; i < ids.length; i += 10) await Promise.all(ids.slice(i, i + 10).map(async (id) => { kept.set(id, await booksRead({ BRAIN_BUCKET: bucket }, id, now)); }));
    for (const q of asks || []) q.put(late(q) ? { v: 1, status: "PRICE_MISSING", reason: "SAVED_LATE" } : kept.has(String(q.id)) ? shadowPrice(kept.get(String(q.id)), q, now) : { v: 1, status: "PRICE_MISSING", reason: "NOT_LOOKED" });
  } catch (_e) { /* saving the prediction comes first */ }
}
/* for the log: how many predictions had a price of their own, how many one of another bookmaker, and why the rest had none. Counts only. rows: { paid, shadowPrice } */
export function shadowTell(rows) {
  const L = (rows || []).filter((x) => x && (Number(x.paid) > 1 || x.shadowPrice)), own = L.filter((x) => Number(x.paid) > 1).length, by = {}, why = {}, ages = []; for (const x of L) { if (Number(x.paid) > 1) continue; const s = x.shadowPrice; if (s.status === "PRICED") { by[s.book] = (by[s.book] || 0) + 1; ages.push(s.ageMs / MIN); } else why[s.reason] = (why[s.reason] || 0) + 1; }
  const n = ages.length, list = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + " " + v).join(", ") || "none"; ages.sort((a, b) => a - b);
  return "Prices (shadow): of " + L.length + " predictions " + own + " had their own bookmaker's price, " + n + " got one of another bookmaker at exactly the same line (" + list(by) + (n ? "; middle age " + Math.round(ages[n >> 1]) + " min, oldest " + Math.round(ages[n - 1]) + " min" : "") + "), " + (L.length - own - n) + " have none (" + list(why) + ").";
}
