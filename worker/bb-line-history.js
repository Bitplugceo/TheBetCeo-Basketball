/* Design: Line history. Every line the three bookmakers show and every final score is kept, so the learner can see a game's first line, each move, its
   last line before tip-off and its result. The Worker only saves one piece per read (no compare, and no request to a bookmaker of its own: what the timer
   has just read is saved); tools/line-history-job.mjs folds the pieces into one file per game day and deletes them. Nothing here is shown or used in a pick. */
import { BBS_MARKETS, bbsBlocked } from "./bb-snapshot.js"; import { MARKETS, MORE } from "./books-sport.js"; import { sportyPrices } from "./books.js";
/* the markets without a box of their own (owner, 31 Dec 2026: backtest every market): without their prices of the day nobody could ever say what they bring. Those with two sides are kept like the others;
   those with more sides stand in x, by market and line, with the price of every side x100 in the order of books-sport.js */
const TWO = (id) => BBS_MARKETS.includes(id) || !!MORE[id] && id !== "1199" && MARKETS[id][0].length === 2, MANY = (id) => !!MORE[id] && !TWO(id), PART = (id) => MARKETS[id] && MARKETS[id][2] === "quarternr";
const many = (p) => { const x = {}; for (const k of Object.keys(p || {})) if (MANY(k.split(/[|:]/)[0])) x[k] = p[k].map((v) => Math.round(v * 100)); return Object.keys(x).length ? x : undefined; };

export const LH_PREFIX = "bb-lines/v1/";
export const LH_PRICES = true; /* false = keep line and win chance only, no price */
export const LH_MAIN = 1, LH_CLOSED = 2, LH_NO_PRICE = 4; /* no price: the bookmaker shows the line but takes no bet on it yet */
const HOUR = 3600e3;

const FIRST = { "4": 1, "1": 1, "12": 1, "1714": 1 }, SECOND = { "5": 1, "2": 1, "13": 1, "1715": 1 };
const lastNumber = (x) => { const m = /(\d+)$/.exec(String(x == null ? "" : x)); return m ? Number(m[1]) : null; };
const whole = (x) => x != null && String(x).trim() !== "" && Number.isInteger(Number(x)) && Number(x) >= 0;

/* One market as [line, chance of Over/Home in 1/10000, flags, price 1 x100, price 2 x100], with the bookmaker's own chance where it sends one, else
   the two prices with the margin taken out. */
const asList = (v) => Array.isArray(v) ? v : [];
export function lhRow(m) {
  let one = null, two = null;
  for (const o of asList(m.outcomes)) { if (!o) continue; if (FIRST[o.id]) one = o; else if (SECOND[o.id]) two = o; }
  if (!one || !two) return null;
  const spec = String(m.specifier || ""), at = spec.search(/total=|hcp=/), line = at < 0 ? 0 : parseFloat(spec.slice(spec.indexOf("=", at) + 1));
  if (!Number.isFinite(line) || (at < 0 && String(m.id) !== "219")) return null;
  const a = Number(one.odds), b = Number(two.odds), priced = a > 1 && b > 1, sent = Number(one.probability);
  const chance = one.probability != null && sent > 0 && sent < 1 ? sent : priced ? b / (a + b) : null;
  if (chance === null) return null;
  const closed = m.suspended === true || Number(m.status) !== 0 || !priced || Number(one.isActive) !== 1 || Number(two.isActive) !== 1;
  const row = [line, Math.round(chance * 1e4), (Number(m.favourite) === 1 ? LH_MAIN : 0) | (closed ? LH_CLOSED : 0)];
  if (LH_PRICES && priced) row.push(Math.round(a * 100), Math.round(b * 100));
  return row;
}

export function lhMarkets(markets) {
  const out = {};
  for (const m of asList(markets)) {
    if (!m || m.derived === true || !TWO(String(m.id))) continue;
    const row = lhRow(m); if (!row) continue;
    let key = String(m.id);
    if (PART(key)) { const q = /quarternr=([1-4])/.exec(String(m.specifier || "")); if (!q) continue; key += "." + q[1]; }
    (out[key] = out[key] || []).push(row);
  }
  return out;
}

export function lhPackSporty(body, page, at) {
  const d = body && body.data, tours = Array.isArray(d) ? d : (d && Array.isArray(d.tournaments) ? d.tournaments : []), g = [];
  for (const t of tours) for (const e of (t && Array.isArray(t.events) ? t.events : [])) { if (!e || typeof e !== "object") continue;
    const c = (e.sport && e.sport.category) || {}, tour = c.tournament || {}, league = String(tour.name || t.name || ""), start = Number(e.estimateStartTime), id = lastNumber(e.eventId);
    if (!id || !(start > at) || Number(e.status) !== 0 || bbsBlocked(c.name, league)) continue;
    const m = lhMarkets(e.markets), x = LH_PRICES ? many(sportyPrices(e.markets)) : undefined; if (!Object.keys(m).length) continue;
    g.push({ i: id, t: start, h: String(e.homeTeamName || ""), a: String(e.awayTeamName || ""), hi: lastNumber(e.homeTeamId), ai: lastNumber(e.awayTeamId), l: league, li: lastNumber(tour.id || t.id), c: String(c.name || ""), v: e.fixtureVenue && e.fixtureVenue.name ? String(e.fixtureVenue.name) : undefined, m, x });
  }
  return { v: 1, src: "sb", at, page, g };
}

/* What the timer has just read at Bangbet (bb) or Superbet (sp), as books.js keeps it: { "225|219.5": [over, under], "236:1|56.5": ... } and the closed lines in shut.
   list: [[kept answer, the game in its list], ...]. Neither marks a main line, so the job takes the one closest to even. */
export const LH_BOOKS = { bangbet: "bb", superbet: "sp" };
export function lhPackBook(book, list, at) {
  const g = [];
  for (const [k, x] of asList(list).filter(Array.isArray)) {
    if (!k || k.book !== book || !(k.start > k.at) || bbsBlocked("", k.league)) continue; const m = {};
    const row = (key, r) => { const [box, l] = key.split("|"), [id, q] = box.split(":"); if (!TWO(id) || PART(id) !== !!q) return; const name = q ? id + "." + q : id; (m[name] = m[name] || []).push([Number(l || 0)].concat(r)); };
    for (const key of Object.keys(k.p || {})) { const [p, q] = k.p[key]; if (k.p[key].length === 2) row(key, [Math.round(1e4 * q / (p + q)), 0].concat(LH_PRICES ? [Math.round(p * 100), Math.round(q * 100)] : [])); }
    for (const key of Object.keys(k.shut || {})) row(key, [null, LH_CLOSED]);
    if (Object.keys(m).length) g.push({ i: Number(k.id), t: k.start, h: k.home, a: k.away, hi: lastNumber(x && x.hi), ai: lastNumber(x && x.ai), l: k.league, li: lastNumber(x && x.t), m, x: LH_PRICES ? many(k.p) : undefined });
  }
  return { v: 1, src: LH_BOOKS[book], at, g };
}

/* Sportradar's list of every basketball game of one UTC day, with score and periods where the game has them */
export function lhPackScores(js, day, at) {
  const g = [], data = js && js.doc && js.doc[0] && js.doc[0].data, cats = asList(data && data.sport && data.sport.realcategories);
  const team = (x) => { x = x || {}; return [String(x.name || ""), String(x.mediumname || ""), String(x.nickname || ""), String(x.abbr || "")]; };
  for (const c of cats) for (const t of asList(c && c.tournaments).filter(Boolean)) for (const m of asList(t.matches).filter(Boolean)) {
    if (!m || !m._id || !m.teams || bbsBlocked(c.name, t.name)) continue;
    const r = m.result || {}, p = m.periods || {}, per = [], px = {};
    for (let i = 1; i <= 8; i++) { const x = p["p" + i]; if (!x || !whole(x.home) || !whole(x.away)) continue; const v = [Number(x.home), Number(x.away)]; if (per.length === i - 1) per.push(v); else px[i] = v; /* after a gap: kept with its own number */ }
    const st = m.status && typeof m.status === "object" ? Number(m.status._id) : null, played = whole(r.home) && whole(r.away);
    g.push({ i: Number(m._id), t: Number(m._dt && m._dt.uts) * 1000 || 0, h: team(m.teams.home), a: team(m.teams.away), hi: lastNumber(m.teams.home && m.teams.home.uid), ai: lastNumber(m.teams.away && m.teams.away.uid),
      l: String(t.name || ""), li: t._utid != null ? Number(t._utid) : null, si: t.seasonid != null ? Number(t.seasonid) : m._seasonid != null ? Number(m._seasonid) : null, c: String(c.name || ""), w: /women|femen|femin|damen|ladies|wnba|\bw\b/i.test(String(t.name || "")) ? 1 : undefined,
      ng: m.neutralground === true ? 1 : m.neutralground === false ? 0 : undefined, s: Number.isFinite(st) ? st : null, ms: m.matchstatus != null ? String(m.matchstatus) : undefined, r: played ? [Number(r.home), Number(r.away)] : undefined, p: per.length ? per : undefined, px: Object.keys(px).length ? px : undefined,
      ot: p.ot && whole(p.ot.home) && whole(p.ot.away) ? [Number(p.ot.home), Number(p.ot.away)] : undefined });
  }
  return { v: 1, src: "sr", at, day, g };
}

/* the score lists are read every two hours */
export const LH_SCORES_MS = 2 * HOUR;
const JSON_FILE = { httpMetadata: { contentType: "application/json" } };

/* One timer run: the SportyBet page the snapshot has just read is saved, and the score list when it is due. */
export async function lhTick(env, deps, now) {
  const B = env && env.BRAIN_BUCKET; if (!B) return { ok: false, why: "no_store" };
  const save = (src, at, text) => B.put(LH_PREFIX + "raw/" + src + "-" + at + ".json", text, JSON_FILE), out = await lhScores(B, deps, now, save);
  if (deps.page) {
    const pack = lhPackSporty(deps.page.body, deps.page.page, deps.page.at); out.page = pack.g.length;
    if (pack.g.length) await save("sb", pack.at, JSON.stringify(pack)); else out.ok = false;
  }
  return out;
}
/* what the timer has just read at the other two bookmakers: one piece for each of them */
export async function lhBooks(env, list, now) {
  const B = env && env.BRAIN_BUCKET, out = {}; if (!B || !list || !list.length) return out;
  for (const book of Object.keys(LH_BOOKS)) { const pack = lhPackBook(book, list, now); if (pack.g.length) { await B.put(LH_PREFIX + "raw/" + pack.src + "-" + now + ".json", JSON.stringify(pack), JSON_FILE); out[pack.src] = pack.g.length; } }
  return out;
}
async function lhScores(B, deps, now, save) {
  const key = LH_PREFIX + "state.json", task = "sr";
  /* its own notes could not be read once: nothing is asked or written this time */
  let st = {}, text0 = null; try { const o = await B.get(key); text0 = o ? await o.text() : ""; } catch (_e) { return { ok: false, task: null, why: "notes_not_read" }; }
  try { st = JSON.parse(text0 || "{}"); } catch (_e) { st = {}; } if (!st || typeof st !== "object" || Array.isArray(st)) st = {}; const at = Number(st.last && st.last.sr) || 0;
  if (Math.floor(now / LH_SCORES_MS) <= Math.floor(at / LH_SCORES_MS)) return { ok: true, task: null, why: "not_due" };
  const today = new Date(now).toISOString().slice(0, 10), s = Object.assign({}, st.sr); st = { last: { sr: now }, sr: s };
  if (s.day !== today) Object.assign(s, { before: s.day ? [s.day, s.tries, s.oks] : undefined, day: today, tries: 0, oks: 0, err: undefined, errAt: undefined /* a fault of yesterday is none of today */ });
  /* written before the work: a run that is cut off shows as a try without a success, and is not repeated at once */
  s.tries = (Number(s.tries) || 0) + 1; s.oks = Number(s.oks) || 0; await B.put(key, JSON.stringify(st), JSON_FILE);
  let n = null, why = null;
  try {
    s.turn = ((Number(s.turn) || 0) + 1) % 4;
    const day = new Date(now - (s.turn === 0 ? 0 : s.turn === 3 ? 2 : 1) * 24 * HOUR).toISOString().slice(0, 10), js = await deps.scores(day);
    const doc = js && Array.isArray(js.doc) && js.doc[0], sport = doc && doc.data && doc.data.sport;
    if (!js) why = "no_answer"; else if (!sport || !Array.isArray(sport.realcategories)) why = "unexpected_answer"; else { const pack = lhPackScores(js, day, now); n = pack.g.length; if (n) await save("sr", now, JSON.stringify(pack)); }
  } catch (e) { n = null; why = String(e && e.message || e).slice(0, 120); }
  if (n) { s.okAt = now; s.n = n; }
  if (n !== null) s.oks++; else { s.err = why; s.errAt = now; }
  await B.put(key, JSON.stringify(st), JSON_FILE);
  return { ok: n !== null, task, n, why };
}
