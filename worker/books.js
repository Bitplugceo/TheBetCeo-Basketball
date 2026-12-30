/* Design (owner's order of 30 Dec 2026): two more bookmakers are read, so a price does not hang on SportyBet alone: Bangbet first, Superbet for the games Bangbet shows little of.
   Both name a game by the number SportyBet uses, so no game is matched by its team names. Only the timer asks them: soonest games first, a few games in each run, and a bookmaker that
   refuses is left alone for longer and longer. Nothing here changes a line or a pick: the prices are kept for the shadow measurement.
   The same file stands in all six engines; what differs between them is in books-sport.js. */
import { PREFIX, SPORT, MARKETS, FULL, FEW, SUPER, PER_RUN, BLOCKED } from "./books-sport.js";
const MIN = 60e3, HOUR = 36e5, SB = "https://production-superbet-offer-pl.freetls.fastly.net/v2/pl-PL/events/";
export const BOOKS = {
  bangbet: { list: "https://bet-api.bangbet.com/api/bet/match/list", event: "https://bet-api.bangbet.com/api/bet/match/odds", listEveryMs: 30 * MIN, perRun: PER_RUN, dailyCap: PER_RUN * 250 },
  ...(SUPER ? { superbet: { list: SB + "by-date", event: SB, listEveryMs: 60 * MIN, perRun: 1, dailyCap: 300 } } : {}),
};
export const BOOKS_PREFIX = PREFIX, AHEAD_MS = 24 * HOUR, MAX_AGE_MS = 90 * MIN, MAX_BYTES = 1500000;
const PAUSE0 = 15 * MIN, PAUSE_MAX = 6 * HOUR, own = (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null);
/* a game is read again after: close to the start sooner */
export const readEvery = (toStart) => (toStart <= 1.5 * HOUR ? 25 * MIN : toStart <= 6 * HOUR ? 55 * MIN : 4 * HOUR);

const price = (v) => { const n = typeof v === "number" || typeof v === "string" && v.trim() ? Number(v) : NaN; return n > 1 && n < 1000 ? n : null; };
const line = (v) => { const n = v == null || String(v).trim() === "" ? NaN : Number(v); return Number.isFinite(n) ? n : null; };
/* a price is kept only as a whole market line with every side open. The key is the market's number, the part of the game when it has one, and the line: { "225|219.5": [over, under], "236:1|56.5": [over, under],
   "223|-9.5": [home, away], "219|": [home, away] } */
function keep(out, key, sides, n) { const p = []; for (let i = 0; i < n; i++) p.push(price(sides[i])); if (p.every((x) => x !== null)) out[key] = p; }

/* Bangbet: the same market and outcome numbers as SportyBet. MARKETS: { number: [outcome numbers, name of the line or null, name of the part or null] } */
export function bangbetPrices(body) {
  const out = {}, groups = body && body.data && Array.isArray(body.data.marketList) ? body.data.marketList : [];
  const each = (m) => {
    if (!m || typeof m !== "object") return;
    if (!Array.isArray(m.outcomes)) { for (const k of Object.keys(m)) if (Array.isArray(m[k])) m[k].forEach(each); return; }
    const M = own(MARKETS, String(m.id)); if (!M || m.active === false) return; const [ids, ln, part] = M;
    const spec = {}; for (const x of String(m.specifiers || "").split(/[&|]/)) { const at = x.indexOf("="); if (at > 0) spec[x.slice(0, at)] = x.slice(at + 1); }
    if (Object.keys(spec).some((k) => k !== ln && k !== part)) return; /* a line of something else */
    const l = ln ? line(spec[ln]) : "", q = part ? (/^[1-9]$/.exec(spec[part] || "") || [])[0] : ""; if (l === null || q === undefined) return;
    keep(out, m.id + (q ? ":" + q : "") + "|" + l, ids.map((id) => { const o = m.outcomes.find((x) => x && String(x.id) === id); return o && o.active !== false ? o.odds : null; }), ids.length);
  };
  groups.forEach(each); return out;
}
/* SportyBet's stored copy in the same shape */
export const sportyPrices = (markets) => bangbetPrices({ data: { marketList: (Array.isArray(markets) ? markets : []).filter((m) => m && m.suspended !== true && (m.status == null || String(m.status) === "0")).map((m) => ({ id: m.id, specifiers: m.specifier, outcomes: (Array.isArray(m.outcomes) ? m.outcomes : []).map((o) => (o ? { id: o.id, odds: o.odds, active: !(o.isActive === false || String(o.isActive) === "0") } : null)) })) } });
export function bangbetGames(body, now) {
  const out = {}, groups = body && body.data && Array.isArray(body.data.data) ? body.data.data : null; if (!groups) return null;
  for (const g of groups) for (const m of g && Array.isArray(g.matchVoList) ? g.matchVoList : []) {
    const id = (/^sr:match:(\d{1,12})$/.exec(String(m && (m.betradarId || m.id) || "")) || [])[1], at = Number(m && m.scheduledTime);
    if (!id || !(at > now) || m.virtualTag || m.simTag || BLOCKED.test(String(m.tournamentName || ""))) continue;
    out[id] = { at, h: String(m.homeTeamName || ""), a: String(m.awayTeamName || ""), l: String(m.tournamentName || "") };
  }
  return out;
}
/* Superbet: its own market numbers (SUPER.markets: { its number: [our number, where the part of the game stands: "" none, "first" as 2-55.5, "last" as -0.5-2] }); the side stands in "code", and where that is empty
   in the Polish name ("powyżej" is over, "poniżej" is under) or, for two teams, in the order they are listed in */
export function superbetPrices(body) {
  const out = {}, e = body && Array.isArray(body.data) ? body.data[0] : null, lines = {}; if (!SUPER) return out;
  for (const o of e && Array.isArray(e.odds) ? e.odds : []) {
    const S = o && own(SUPER.markets, String(o.marketId)); if (!S || o.status !== "active") continue; const [id, where] = S, [ids, ln] = MARKETS[id], s = String(o.specialBetValue == null ? "" : o.specialBetValue);
    let l = "", q = ""; if (where) { const m = (where === "first" ? /^([1-9])(?:-(-?\d+(?:\.\d+)?))?$/ : /^(-?\d+(?:\.\d+)?)-([1-9])$/).exec(s); if (!m) continue; q = where === "first" ? m[1] : m[2]; l = where === "first" ? m[2] : m[1]; } else l = s;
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
  bangbet: async (deps, id) => { const r = await ask(deps, BOOKS.bangbet.event, POST({ sportId: "sr:sport:" + SPORT, matchId: "sr:match:" + id, producer: 3 })); if (r.error) return r; const d = r.body && r.body.data; return d && String(d.betradarId || d.id) === "sr:match:" + id ? { p: bangbetPrices(r.body) } : { error: "other_game" }; },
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
      good(); for (const id of Object.keys(r.games)) { const g = r.games[id], had = m.games[id]; if (g.at - now <= AHEAD_MS + HOUR) m.games[id] = Object.assign(g, { s: now }, had ? { r: had.r, n: had.n, k: had.k } : {}); }
      if (r.more && page < 6) m.page = page + 1;
      else { m.page = 1; m.listAt = now; const old = Object.keys(m.games).filter((id) => m.games[id].at < now - 3 * HOUR || !(m.games[id].s >= m.roundAt) && m.games[id].at > now), gone = old.filter((id) => m.games[id].k); for (const id of old) delete m.games[id];
        /* a game that is over or was taken down is thrown away */
        if (gone.length && B.delete) await B.delete(gone.map((id) => PREFIX + name + "/" + id + ".json")); }
    }
  }
  /* Superbet is asked only for a game Bangbet does not list, shows little of, or has given no answer for in 90 minutes */
  const bang = all.bangbet && all.bangbet.games || {}, wanted = name === "superbet" ? (id, g) => { const b = bang[id]; return g.at - now <= 6 * HOUR && (!b || Number(all.bangbet.pausedUntil) > now || Number(b.r) > 0 && !(Number(b.n) >= FULL && now - Number(b.k) <= MAX_AGE_MS)); } : null;
  for (const id of nextGames(m.games, now, set.perRun, wanted)) {
    if (m.reads >= set.dailyCap) return; m.reads++; const g = m.games[id]; g.r = now;
    const r = await readOf[name](deps, id, g); if (r.error === "other_game") { m.failed++; g.n = 0; continue; } /* the game was taken down: no refusal */
    if (r.error) { if (bad(r, "game")) return; continue; }
    good(); g.n = boxes(r.p); g.k = now; m.kept++;
    await B.put(PREFIX + name + "/" + id + ".json", JSON.stringify({ v: 1, book: name, id, at: now, start: g.at, home: g.h, away: g.a, league: g.l, p: r.p }), { httpMetadata: { contentType: "application/json" } });
  }
}
export async function booksTick(env, deps, now) {
  const B = env && env.BRAIN_BUCKET; if (!B) return { ok: false, error: "no_store" }; now = now || Date.now();
  /* a memory that can not be read is no empty memory: this run asks nobody */
  let all = {}; { const o = await B.get(PREFIX + "meta.json"); if (o) { try { all = JSON.parse(await o.text()) || {}; } catch (_e) { all = {}; } } }
  for (const name of Object.keys(BOOKS)) { try { await round(env, deps, now, name, all); } catch (e) { const m = all[name] = all[name] || {}; m.err = String(e && e.message || e).slice(0, 120); m.errAt = now; } }
  all.at = now; await B.put(PREFIX + "meta.json", JSON.stringify(all), { httpMetadata: { contentType: "application/json" } });
  return { ok: true };
}
/* the timer's other work goes first: this reader waits until all of it is done, so it never keeps a line waiting. It takes the place of ctx: const last = booksLast(ctx); ctx = last.ctx; ... last.run(bucket, now) */
export function booksLast(ctx, ask = (u, o) => fetch(u, Object.assign({ signal: AbortSignal.timeout(12000) }, o))) {
  const first = []; return {
    ctx: { waitUntil: (p) => { const q = Promise.resolve(p).catch(() => null); first.push(q); ctx.waitUntil(q); } },
    run: (bucket, now) => ctx.waitUntil(Promise.all(first).then(() => booksTick({ BRAIN_BUCKET: bucket }, { fetch: ask }, now)).catch((e) => console.log("extra books", String(e && e.message || e)))),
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
