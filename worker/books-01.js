/* Split part 1 of 3 of worker/books.js (maximum-split pilot; behaviour unchanged). */
import { PREFIX, SPORT, MARKETS, FULL, FEW, SUPER, PER_RUN, BLOCKED, AHEAD_H, FAR_MIN } from "./books-sport.js";
/* Design (owner's orders of 30 Dec 2026): the lines come from three bookmakers alone: Bangbet, SportyBet and Superbet. Here Bangbet and Superbet are read; SportyBet's list is read elsewhere.
   All three name a game by the same number, so no game is matched by its team names. The timer reads the soonest games first, a few in each run; a game that is opened is read at that moment
   (booksNow). A bookmaker that refuses is left alone for longer and longer. Which line counts is decided in book-lines.js.
   The same file stands in all six engines; what differs between them is in books-sport.js. */
export const MIN = 60e3, HOUR = 36e5, LIST_MS = 72 * HOUR, SB = "https://production-superbet-offer-pl.freetls.fastly.net/v2/pl-PL/events/";
export const BOOKS = {
  bangbet: { list: "https://bet-api.bangbet.com/api/bet/match/list", event: "https://bet-api.bangbet.com/api/bet/match/odds", listEveryMs: 30 * MIN, perRun: PER_RUN, dailyCap: PER_RUN * 250 },
  ...(SUPER ? { superbet: { list: SB + "by-date", event: SB, listEveryMs: 60 * MIN, perRun: 1, dailyCap: 300 } } : {}),
};
export const BOOKS_PREFIX = PREFIX, AHEAD_MS = AHEAD_H * HOUR, MAX_AGE_MS = 90 * MIN, MAX_BYTES = 1500000;
export const PAUSE0 = 15 * MIN, PAUSE_MAX = 6 * HOUR, own = (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null);
/* a game is read again after: close to the start sooner */
export const readEvery = (toStart) => (toStart <= 1.5 * HOUR ? 25 * MIN : toStart <= 6 * HOUR ? 55 * MIN : FAR_MIN * MIN);

export const price = (v) => { const n = typeof v === "number" || typeof v === "string" && v.trim() ? Number(v) : NaN; return n > 1 && n < 1000 ? n : null; };
export const line = (v) => { const n = v == null || String(v).trim() === "" ? NaN : Number(v); return Number.isFinite(n) ? n : null; };
/* a price is kept only as a whole market line with every side open. The key is the market's number, the part of the game when it has one, and the line: { "225|219.5": [over, under], "236:1|56.5": [over, under],
   "223|-9.5": [home, away], "219|": [home, away] } */
export function keep(out, key, sides, n) { const p = []; for (let i = 0; i < n; i++) p.push(price(sides[i])); if (p.every((x) => x !== null)) out[key] = p; }

/* Bangbet: the same market and outcome numbers as SportyBet. MARKETS: { number: [outcome numbers, name of the line or null, name of the part or null, what else has to stand there: { name: value }] }. A market with
   two lines at once, a total and a handicap, has both names in a list, and its key has both: "1174|226.5,-4.5" */
export function bangbetPrices(body, shut = {}) {
  const out = {}, groups = body && body.data && Array.isArray(body.data.marketList) ? body.data.marketList : [];
  const each = (m) => {
    if (!m || typeof m !== "object") return;
    if (!Array.isArray(m.outcomes)) { for (const k of Object.keys(m)) if (Array.isArray(m[k])) m[k].forEach(each); return; }
    const M = own(MARKETS, String(m.id)); if (!M) return; const [ids, ln, part, set] = M, all = ln ? [].concat(ln) : [];
    const spec = {}; for (const x of String(m.specifiers || "").split(/[&|]/)) { const at = x.indexOf("="); if (at > 0) { const k = x.slice(0, at).trim().toLowerCase(), v = x.slice(at + 1).trim(), n = Number(v); spec[k] = v !== "" && Number.isFinite(n) ? String(n + 0 || 0) : v; } } /* canonical specifier values */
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
export const last = (v) => (/(\d+)$/.exec(String(v == null ? "" : v)) || [])[1] || "";
export const gameOf = (m, at) => ({ at, h: String(m.homeTeamName || ""), a: String(m.awayTeamName || ""), l: String(m.tournamentName || ""), c: last(m.categoryId), t: last(m.tournamentId), hi: last(m.homeTeamId), ai: last(m.awayTeamId) });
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

export const stamp = (ms) => new Date(ms).toISOString().slice(0, 16).replace("T", " ") + ":00";
export async function ask(deps, url, init) {
  let r; try { r = await deps.fetch(url, init); } catch (e) { return { error: "no_answer" }; }
  if (r.status !== 200) return { error: "http_" + r.status, refused: r.status === 403 || r.status === 429 || r.status === 451 };
  const text = await r.text(); if (text.length > MAX_BYTES) return { error: "too_large" };
  try { return { body: JSON.parse(text) }; } catch (_e) { return { error: "not_json", refused: /<html|<!doctype/i.test(text.slice(0, 200)) }; }
}
export const POST = (o) => ({ method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(o) }), GET = { headers: { "Accept": "application/json" } };
export const listOf = {
  bangbet: async (deps, now, page) => { const r = await ask(deps, BOOKS.bangbet.list, POST({ sportId: "sr:sport:" + SPORT, pageNo: page, pageSize: 300 })); return r.error ? r : { games: bangbetGames(r.body, now), more: Number(r.body.data && r.body.data.total) > page * 300 }; },
  superbet: async (deps, now) => { const r = await ask(deps, BOOKS.superbet.list + "?offerState=prematch&sportId=" + SUPER.sport + "&startDate=" + encodeURIComponent(stamp(now)).replace(/%20/g, "+") + "&endDate=" + encodeURIComponent(stamp(now + AHEAD_MS)).replace(/%20/g, "+"), GET); return r.error ? r : { games: superbetGames(r.body, now) }; },
};
export const readOf = {
  bangbet: async (deps, id) => { const r = await ask(deps, BOOKS.bangbet.event, POST({ sportId: "sr:sport:" + SPORT, matchId: "sr:match:" + id, producer: 3 })); if (r.error) return r; const d = r.body && r.body.data; if (!d || String(d.betradarId || d.id) !== "sr:match:" + id) return { error: "other_game" }; const shut = {}, p = bangbetPrices(r.body, shut); return { p, shut, g: gameOf(d, Number(d.scheduledTime)) }; },
  superbet: async (deps, id, g) => { const r = await ask(deps, BOOKS.superbet.event + g.id, GET); if (r.error) return r; const e = r.body && Array.isArray(r.body.data) ? r.body.data[0] : null; return e && String(e.betradarId) === id ? { p: superbetPrices(r.body) } : { error: "other_game" }; },
};
export const boxes = (p) => new Set(Object.keys(p || {}).map((k) => k.split("|")[0]).filter((k) => !FEW.includes(k))).size;
/* which games are asked now: not read lately, soonest first */
export function nextGames(games, now, n, wanted) {
  return Object.keys(games || {}).filter((id) => { const g = games[id], left = g.at - now; return left > 0 && left <= AHEAD_MS && now - (Number(g.r) || 0) >= readEvery(left) - 30e3 && (!wanted || wanted(id, g)); })
    .sort((x, y) => games[x].at - games[y].at || (Number(games[x].r) || 0) - (Number(games[y].r) || 0)).slice(0, n);
}
