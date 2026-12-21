/* Design: Line history. Every line both bookmakers show and every final score is kept, so the learner can see a game's first line, each move, its
   last line before tip-off and its result. The Worker only saves one small piece per read (no compare, no request to SportyBet of its own);
   tools/line-history-job.mjs folds the pieces into one file per game day and deletes them. Nothing here is shown or used in a pick. */
import { BBS_MARKETS, bbsBlocked } from "./bb-snapshot.js";

export const LH_PREFIX = "bb-lines/v1/";
export const LH_PRICES = true; /* false = keep line and win chance only, no price */
export const LH_MAIN = 1, LH_CLOSED = 2;
const HOUR = 3600e3;

const FIRST = { "4": 1, "1": 1, "12": 1, "1714": 1 }, SECOND = { "5": 1, "2": 1, "13": 1, "1715": 1 };
const lastNumber = (x) => { const m = /(\d+)$/.exec(String(x == null ? "" : x)); return m ? Number(m[1]) : null; };
const whole = (x) => x != null && String(x).trim() !== "" && Number.isInteger(Number(x)) && Number(x) >= 0;

/* One market as [line, chance of Over/Home in 1/10000, flags, price 1 x100, price 2 x100]. SportyBet sends its own chance; for Cloudbet it is the
   two prices with the margin taken out. */
export function lhRow(m) {
  let one = null, two = null;
  for (const o of m.outcomes || []) { if (FIRST[o.id]) one = o; else if (SECOND[o.id]) two = o; }
  if (!one || !two) return null;
  const spec = String(m.specifier || ""), at = spec.search(/total=|hcp=/), line = at < 0 ? 0 : parseFloat(spec.slice(spec.indexOf("=", at) + 1));
  if (!Number.isFinite(line) || (at < 0 && String(m.id) !== "219")) return null;
  const a = Number(one.odds), b = Number(two.odds), priced = a > 1 && b > 1, sent = Number(one.probability);
  const chance = one.probability != null && sent > 0 && sent < 1 ? sent : priced ? b / (a + b) : null;
  if (chance === null) return null;
  const closed = m.suspended === true || Number(m.status) !== 0 || !priced || Number(one.isActive) !== 1 || Number(two.isActive) !== 1;
  const row = [line, Math.round(chance * 1e4), (Number(m.favourite) === 1 || m.cbMain === true ? LH_MAIN : 0) | (closed ? LH_CLOSED : 0)];
  if (LH_PRICES && priced) row.push(Math.round(a * 100), Math.round(b * 100));
  return row;
}

export function lhMarkets(markets) {
  const out = {};
  for (const m of markets || []) {
    if (!m || m.derived === true || !BBS_MARKETS.includes(String(m.id))) continue;
    const row = lhRow(m); if (!row) continue;
    let key = String(m.id);
    if (key === "236") { const q = /quarternr=([1-4])/.exec(String(m.specifier || "")); if (!q) continue; key += "." + q[1]; }
    (out[key] = out[key] || []).push(row);
  }
  return out;
}

export function lhPackSporty(body, page, at) {
  const d = body && body.data, tours = Array.isArray(d) ? d : (d && Array.isArray(d.tournaments) ? d.tournaments : []), g = [];
  for (const t of tours) for (const e of t.events || []) {
    const c = (e.sport && e.sport.category) || {}, tour = c.tournament || {}, league = String(tour.name || t.name || ""), start = Number(e.estimateStartTime), id = lastNumber(e.eventId);
    if (!id || !(start > at) || Number(e.status) !== 0 || bbsBlocked(c.name, league)) continue;
    const m = lhMarkets(e.markets); if (!Object.keys(m).length) continue;
    g.push({ i: id, t: start, h: String(e.homeTeamName || ""), a: String(e.awayTeamName || ""), hi: lastNumber(e.homeTeamId), ai: lastNumber(e.awayTeamId), l: league, li: lastNumber(tour.id || t.id), c: String(c.name || ""), v: e.fixtureVenue && e.fixtureVenue.name ? String(e.fixtureVenue.name) : undefined, m });
  }
  return { v: 1, src: "sb", at, page, g };
}

export function lhPackCloudbet(tournaments, at) {
  const g = [];
  for (const t of tournaments || []) for (const e of t.events || []) {
    const start = Number(e.estimateStartTime), id = lastNumber(e.eventId);
    if (!id || !(start > at) || bbsBlocked(t.category && t.category.name, t.name)) continue;
    const m = lhMarkets(e.markets); if (!Object.keys(m).length) continue;
    g.push({ i: id, t: start, h: String(e.homeTeamName || ""), a: String(e.awayTeamName || ""), l: String(t.name || ""), li: String(t.id || ""), m });
  }
  return { v: 1, src: "cb", at, g };
}

/* Sportradar's list of every basketball game of one UTC day, with score and periods where the game has them */
export function lhPackScores(js, day, at) {
  const g = [], data = js && js.doc && js.doc[0] && js.doc[0].data, cats = (data && data.sport && data.sport.realcategories) || [];
  const team = (x) => { x = x || {}; return [String(x.name || ""), String(x.mediumname || ""), String(x.nickname || ""), String(x.abbr || "")]; };
  for (const c of cats) for (const t of c.tournaments || []) for (const m of t.matches || []) {
    if (!m || !m._id || !m.teams || bbsBlocked(c.name, t.name)) continue;
    const r = m.result || {}, p = m.periods || {}, per = [];
    for (let i = 1; i <= 8; i++) { const x = p["p" + i]; if (!x || !whole(x.home) || !whole(x.away)) break; per.push([Number(x.home), Number(x.away)]); }
    const st = m.status && typeof m.status === "object" ? Number(m.status._id) : null, played = whole(r.home) && whole(r.away);
    g.push({ i: Number(m._id), t: Number(m._dt && m._dt.uts) * 1000 || 0, h: team(m.teams.home), a: team(m.teams.away), hi: lastNumber(m.teams.home && m.teams.home.uid), ai: lastNumber(m.teams.away && m.teams.away.uid),
      l: String(t.name || ""), li: t._utid != null ? Number(t._utid) : null, si: t.seasonid != null ? Number(t.seasonid) : m._seasonid != null ? Number(m._seasonid) : null, c: String(c.name || ""), w: /women|womens|femenin|feminin|ladies|\bw\b/i.test(String(t.name || "")) ? 1 : undefined,
      ng: m.neutralground === true ? 1 : m.neutralground === false ? 0 : undefined, s: Number.isFinite(st) ? st : null, ms: m.matchstatus != null ? String(m.matchstatus) : undefined, r: played ? [Number(r.home), Number(r.away)] : undefined, p: per.length ? per : undefined,
      ot: p.ot && whole(p.ot.home) && whole(p.ot.away) ? [Number(p.ot.home), Number(p.ot.away)] : undefined });
  }
  return { v: 1, src: "sr", at, day, g };
}

/* What a free timer run may read, and how often. Cloudbet is read one day at a time: four days at once is where Cloudflare's computing limit cut
   runs off. The day of the games that start next comes every second free run, so its last line is never old; early in the UTC day that can still be
   the day before, for late games in America. */
export function lhTasks(now) {
  const day = (ms) => new Date(ms).toISOString().slice(0, 10), next = day(now + 2 * HOUR), t = {};
  for (let i = 0; i < 3; i++) { const d = day(now + i * 24 * HOUR); t["cb " + d] = i === 0 || d === next ? 14 * 60e3 : i * 2 * HOUR - 60e3; }
  if (new Date(now).getUTCHours() < 8) t["cb " + day(now - 24 * HOUR)] = 14 * 60e3;
  t.sr = 2 * HOUR - 60e3;
  return t;
}

/* One timer run: the SportyBet page the snapshot has just read, else the one read that is most overdue. */
export async function lhTick(env, deps, now) {
  const B = env && env.BRAIN_BUCKET; if (!B) return { ok: false, why: "no_store" };
  const json = { httpMetadata: { contentType: "application/json" } };
  const save = (pack) => B.put(LH_PREFIX + "raw/" + pack.src + "-" + pack.at + ".json", JSON.stringify(pack), json);
  if (deps.page) {
    const pack = lhPackSporty(deps.page.body, deps.page.page, deps.page.at);
    if (!pack.g.length) return { ok: false, src: "sb", why: "no_games" };
    await save(pack); return { ok: true, src: "sb", n: pack.g.length };
  }
  const key = LH_PREFIX + "state.json";
  let st = {}; try { const o = await B.get(key); st = o ? JSON.parse(await o.text()) || {} : {}; } catch (_e) { st = {}; }
  const tasks = lhTasks(now), last = {}; for (const k of Object.keys(tasks)) last[k] = Number(st.last && st.last[k]) || 0;
  const due = (k) => (now - last[k]) / tasks[k], task = Object.keys(tasks).filter((k) => due(k) >= 1).sort((a, b) => due(b) - due(a))[0];
  if (!task) return { ok: true, src: null, why: "not_due" };
  const [src, cbDay] = task.split(" "), today = new Date(now).toISOString().slice(0, 10), s = st[src] = Object.assign({}, st[src]);
  if (s.day !== today) Object.assign(s, { before: s.day ? [s.day, s.tries, s.oks] : undefined, day: today, tries: 0, oks: 0 });
  /* written before the work: a run that is cut off shows as a try without a success, and is not repeated at once */
  last[task] = now; st.last = last; s.tries++; await B.put(key, JSON.stringify(st), json);
  let pack = null, why = null;
  try {
    if (src === "cb") {
      const r = await deps.cloudbet(cbDay);
      if (!r || !Array.isArray(r.tournaments)) why = String(r && r.error || "no_answer"); else pack = lhPackCloudbet(r.tournaments, now - Math.max(0, Number(r.ageMs) || 0));
    } else {
      s.turn = ((Number(s.turn) || 0) + 1) % 4;
      const day = new Date(now - (s.turn === 0 ? 0 : s.turn === 3 ? 2 : 1) * 24 * HOUR).toISOString().slice(0, 10), js = await deps.scores(day);
      if (!js) why = "no_answer"; else pack = lhPackScores(js, day, now);
    }
  } catch (e) { why = String(e && e.message || e).slice(0, 120); }
  if (pack && pack.g.length) { await save(pack); s.okAt = now; s.n = pack.g.length; }
  if (pack) s.oks++; else { s.err = why; s.errAt = now; } /* a day without games is an answer too */
  await B.put(key, JSON.stringify(st), json);
  return { ok: !!pack, src, n: pack ? pack.g.length : 0, why };
}
