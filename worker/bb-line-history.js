/* Design: Line history. Every line both bookmakers show and every final score is kept, so the learner can see a game's first line, each move, its
   last line before tip-off and its result. The Worker only saves one piece per read (no compare, no request to SportyBet of its own; Cloudbet's
   answer is saved unread); tools/line-history-job.mjs folds the pieces into one file per game day and deletes them. Nothing here is shown or used
   in a pick. */
import { BBS_MARKETS, bbsBlocked } from "./bb-snapshot.js"; import BBTeams from "../shared/bb-teams.js";

export const LH_PREFIX = "bb-lines/v1/";
export const LH_PRICES = true; /* false = keep line and win chance only, no price */
export const LH_MAIN = 1, LH_CLOSED = 2, LH_NO_PRICE = 4; /* no price: the bookmaker shows the line but takes no bet on it yet */
const HOUR = 3600e3;

const FIRST = { "4": 1, "1": 1, "12": 1, "1714": 1 }, SECOND = { "5": 1, "2": 1, "13": 1, "1715": 1 };
const lastNumber = (x) => { const m = /(\d+)$/.exec(String(x == null ? "" : x)); return m ? Number(m[1]) : null; };
const whole = (x) => x != null && String(x).trim() !== "" && Number.isInteger(Number(x)) && Number(x) >= 0;

/* One market as [line, chance of Over/Home in 1/10000, flags, price 1 x100, price 2 x100], with the bookmaker's own chance where it sends one, else
   the two prices with the margin taken out. */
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
  for (const t of tours) for (const e of (t && Array.isArray(t.events) ? t.events : [])) { if (!e || typeof e !== "object") continue;
    const c = (e.sport && e.sport.category) || {}, tour = c.tournament || {}, league = String(tour.name || t.name || ""), start = Number(e.estimateStartTime), id = lastNumber(e.eventId);
    if (!id || !(start > at) || Number(e.status) !== 0 || bbsBlocked(c.name, league)) continue;
    const m = lhMarkets(e.markets); if (!Object.keys(m).length) continue;
    g.push({ i: id, t: start, h: String(e.homeTeamName || ""), a: String(e.awayTeamName || ""), hi: lastNumber(e.homeTeamId), ai: lastNumber(e.awayTeamId), l: league, li: lastNumber(tour.id || t.id), c: String(c.name || ""), v: e.fixtureVenue && e.fixtureVenue.name ? String(e.fixtureVenue.name) : undefined, m });
  }
  return { v: 1, src: "sb", at, page, g };
}

/* Cloudbet's own answer to lhCloudbetPath, read by the daily job. Its main line is the open priced pair closest to 50/50, the same rule as the live reader; a line
   without a price is kept with its flag, because it is still the line Cloudbet shows. Its second half comes twice, with and without overtime. */
const CB_KEYS = { moneyline: "219", handicap: "223", totals: "225", total_period_first_half: "68", "2nd_half_total": "90", total_period_second_half: "90ot", team_totals: ["227", "228"], "1st_half_team_total": ["69", "70"], quarter_totals: "236." };
export function lhPackCloudbet(answer, at) {
  const g = [], part = (text, name) => { const m = new RegExp("(?:^|&)" + name + "=([^&]*)").exec(String(text || "")); return m ? m[1] : null; };
  for (const c of (answer && answer.competitions) || []) for (const e of ((c && c.events) || []).filter(Boolean)) {
    const full = (x) => String(BBTeams.fullName(x && x.name, x && x.key, x && x.abbreviation, c.key) || (x && x.name) || "").trim(), start = Date.parse(e.cutoffTime || e.startTime), h = full(e.home), a = full(e.away), m = {};
    if (!(e.id > 0) || !h || !a || !(start > at) || bbsBlocked("", c.name)) continue;
    for (const name of Object.keys(e.markets || {})) {
      const to = CB_KEYS[name.replace(/^basketball\./, "")]; if (!to) continue;
      for (const [sub, box] of Object.entries((e.markets[name] && e.markets[name].submarkets) || {})) {
        /* LOCKED NOTE #1394: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        const periods = [...String(sub).matchAll(/(?:^|&)period=([^&]*)/g)].map((x) => x[1].toLowerCase());
        if (periods.length) {
          const has = (p) => periods.includes(p), qtr = periods.some((p) => /^q\d$/.test(p));
          const wrong = Array.isArray(to)
            ? (name.endsWith("1st_half_team_total") ? !(has("1h") && !has("ft") && !has("2h") && !has("ot")) : !(has("ft") && !has("1h") && !has("2h") && !qtr))
            : to === "90" ? !(has("2h") && !has("ot") && !has("ft"))
            : to === "90ot" ? !(has("2h") && has("ot"))
            : to === "68" ? !(has("1h") && !has("ft") && !has("ot"))
            : to.startsWith("236") ? !periods.every((p) => /^q[1-4]$/.test(p))
            : !(has("ft") && !has("1h") && !has("2h") && !qtr);
          if (wrong) continue;
        }
        const pairs = new Map();
        for (const s of (box && box.selections) || []) {
          const team = part(s.params, "team") || part(sub, "team"), line = to === "219" ? "0" : part(s.params, to === "223" ? "handicap" : "total"), side = s.outcome === "over" || s.outcome === "home" ? 0 : s.outcome === "under" || s.outcome === "away" ? 1 : null;
          const key = Array.isArray(to) ? to[["home", "away"].indexOf(team)] : to === "236." ? to + (/^period=q([1-4])$/.exec(sub) || [])[1] : to, id = key + "|" + line;
          if (side === null || !key || /undefined$/.test(key) || line === null || line.trim() === "" || !Number.isFinite(Number(line))) continue;
          if (!pairs.has(id)) pairs.set(id, { key, line: Number(line), two: [] });
          const slot = pairs.get(id).two;
          if (!slot[side] || (slot[side].status !== "SELECTION_ENABLED" && s.status === "SELECTION_ENABLED")) slot[side] = s;
        }
        for (const x of pairs.values()) {
          const [o, u] = x.two; if (!o || !u) continue;
          const p = Number(o.price), q = Number(u.price), priced = p > 1 && q > 1, on = o.status === "SELECTION_ENABLED" && u.status === "SELECTION_ENABLED", sent = Number(o.probability), rows = m[x.key] || (m[x.key] = []);
          const row = [x.line, sent > 0 && sent < 1 ? Math.round(sent * 1e4) : priced ? Math.round(1e4 * q / (p + q)) : null, (priced ? (on ? 0 : LH_CLOSED) : LH_NO_PRICE)];
          if (LH_PRICES && priced) row.push(Math.round(p * 100), Math.round(q * 100));
          rows.push(row);
        }
      }
    }
    /* The main line is the open priced pair closest to 50/50, the same rule as the live reader;
       a market with no open priced pair has no main line, as in the live reader. */
    for (const k of Object.keys(m)) {
      /* a suspended line beside an open priced line of the same market is dropped, as the live reader drops it */
      if (m[k].some((r) => !(r[2] & (LH_CLOSED | LH_NO_PRICE)))) m[k] = m[k].filter((r) => !(r[2] & LH_CLOSED));
    }
    for (const rows of Object.values(m)) {
      let best = null;
      rows.forEach((r, i) => {
        if (r.length < 5 || (r[2] & (LH_CLOSED | LH_NO_PRICE))) return;
        const gap = Math.abs(100 / r[3] - 100 / r[4]);
        if (!best || gap < best.gap - 1e-9) best = { i, gap };
      });
      if (best) rows[best.i][2] |= LH_MAIN;
    }
    if (Object.keys(m).length) g.push({ i: Number(e.id), t: start, h, a, l: String(c.name || ""), li: String(c.key || ""), m });
  }
  return { v: 1, src: "cb", at, g };
}

/* Sportradar's list of every basketball game of one UTC day, with score and periods where the game has them */
export function lhPackScores(js, day, at) {
  const g = [], data = js && js.doc && js.doc[0] && js.doc[0].data, cats = (data && data.sport && data.sport.realcategories) || [];
  const team = (x) => { x = x || {}; return [String(x.name || ""), String(x.mediumname || ""), String(x.nickname || ""), String(x.abbr || "")]; };
  for (const c of cats) for (const t of ((c && c.tournaments) || []).filter(Boolean)) for (const m of (t.matches || []).filter(Boolean)) {
    if (!m || !m._id || !m.teams || bbsBlocked(c.name, t.name)) continue;
    const r = m.result || {}, p = m.periods || {}, per = [], px = {};
    /* LOCKED NOTE #1010: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    for (let i = 1; i <= 8; i++) { const x = p["p" + i]; if (!x || !whole(x.home) || !whole(x.away)) continue; const v = [Number(x.home), Number(x.away)]; if (per.length === i - 1) per.push(v); else px[i] = v; /* after a gap: kept with its own number */ }
    const st = m.status && typeof m.status === "object" ? Number(m.status._id) : null, played = whole(r.home) && whole(r.away);
    g.push({ i: Number(m._id), t: Number(m._dt && m._dt.uts) * 1000 || 0, h: team(m.teams.home), a: team(m.teams.away), hi: lastNumber(m.teams.home && m.teams.home.uid), ai: lastNumber(m.teams.away && m.teams.away.uid),
      l: String(t.name || ""), li: t._utid != null ? Number(t._utid) : null, si: t.seasonid != null ? Number(t.seasonid) : m._seasonid != null ? Number(m._seasonid) : null, c: String(c.name || ""), w: /women|womens|femenin|feminin|ladies|\bw\b/i.test(String(t.name || "")) ? 1 : undefined,
      ng: m.neutralground === true ? 1 : m.neutralground === false ? 0 : undefined, s: Number.isFinite(st) ? st : null, ms: m.matchstatus != null ? String(m.matchstatus) : undefined, r: played ? [Number(r.home), Number(r.away)] : undefined, p: per.length ? per : undefined, px: Object.keys(px).length ? px : undefined,
      ot: p.ot && whole(p.ot.home) && whole(p.ot.away) ? [Number(p.ot.home), Number(p.ot.away)] : undefined });
  }
  return { v: 1, src: "sr", at, day, g };
}

/* What a timer run may read. Cloudbet answers with every game that starts between two times and its lines, at most 7 markets in one read, so the
   games that start next are read often and the others seldom: [from hour, to hour, every minutes, minutes the slot ends early, markets]. The slots of
   the next games end just before :00, :15, :30 and :45, when games start, so the last line is a few minutes old at tip-off. */
const CB_MAIN = ["totals", "handicap", "moneyline", "team_totals", "total_period_first_half", "1st_half_team_total", "quarter_totals"], CB_HALF = ["2nd_half_total", "total_period_second_half"];
export const LH_READS = {
  "cb next": [0, 3, 15, 5, CB_MAIN], "cb next half": [0, 3, 30, 10, CB_HALF], "cb later": [3, 10, 45, 0, CB_MAIN], "cb night": [10, 20, 120, 0, CB_MAIN],
  "cb tomorrow": [20, 30, 120, 0, CB_MAIN], "cb days": [30, 78, 360, 0, CB_MAIN], "cb days half": [3, 78, 240, 0, CB_HALF], sr: [null, null, 120, 0, null],
};
export function lhCloudbetPath(task, now) {
  const [from, to, , , markets] = LH_READS[task], s = (h) => Math.floor((now + h * HOUR) / 1000);
  return "/events?sport=basketball&from=" + s(from) + "&to=" + s(to) + markets.map((m) => "&markets=basketball." + m).join("");
}
/* the task whose slot has gone by without a read; the two reads of the next games go first, then the one that is most overdue */
export function lhNext(last, now) {
  const slot = (t, k) => Math.floor((t + LH_READS[k][3] * 60e3) / (LH_READS[k][2] * 60e3)), due = Object.keys(LH_READS).filter((k) => slot(now, k) > slot(Number(last[k]) || 0, k));
  return due.find((k) => LH_READS[k][3]) || due.sort((a, b) => (now - (Number(last[b]) || 0)) / LH_READS[b][2] - (now - (Number(last[a]) || 0)) / LH_READS[a][2])[0] || null;
}

/* One timer run: at most one read, and the SportyBet page the snapshot has just read. */
export async function lhTick(env, deps, now) {
  const B = env && env.BRAIN_BUCKET; if (!B) return { ok: false, why: "no_store" };
  const json = { httpMetadata: { contentType: "application/json" } }, save = (src, at, text) => B.put(LH_PREFIX + "raw/" + src + "-" + at + ".json", text, json);
  const out = await lhRead(B, deps, now, save, json);
  if (deps.page) {
    const pack = lhPackSporty(deps.page.body, deps.page.page, deps.page.at); out.page = pack.g.length;
    if (pack.g.length) await save("sb", pack.at, JSON.stringify(pack)); else out.ok = false;
  }
  return out;
}
async function lhRead(B, deps, now, save, json) {
  const key = LH_PREFIX + "state.json";
  /* LOCKED NOTE #833: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* its own notes could not be read once: nothing is asked or written this time */
  let st = {}, text0 = null; try { const o = await B.get(key); text0 = o ? await o.text() : ""; } catch (_e) { return { ok: false, task: null, why: "notes_not_read" }; }
  try { st = JSON.parse(text0 || "{}"); } catch (_e) { st = {}; } if (!st || typeof st !== "object" || Array.isArray(st)) st = {}; if (!st.last || typeof st.last !== "object") st.last = {};
  const last = {}; for (const k of Object.keys(LH_READS)) last[k] = Number(st.last && st.last[k]) || 0;
  const task = lhNext(last, now); if (!task) return { ok: true, task: null, why: "not_due" };
  const src = task.split(" ")[0], today = new Date(now).toISOString().slice(0, 10), s = st[src] = Object.assign({}, st[src]);
  /* LOCKED NOTE #901: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (s.day !== today) Object.assign(s, { before: s.day ? [s.day, s.tries, s.oks] : undefined, day: today, tries: 0, oks: 0, err: undefined, errAt: undefined /* a fault of yesterday is none of today */ });
  /* written before the work: a run that is cut off shows as a try without a success, and is not repeated at once */
  last[task] = now; st.last = last; s.tries = (Number(s.tries) || 0) + 1; s.oks = Number(s.oks) || 0; await B.put(key, JSON.stringify(st), json);
  let n = null, why = null;
  try {
    if (src === "cb") {
      /* saved unread: taking a large answer apart here would use up the computing time of a free run. Only two words are looked for: games
         without a single line are a failure, a time without games is not. */
      const r = await deps.cloudbet(lhCloudbetPath(task, now)), text = String(r && r.text || "");
      if (text[0] !== "{" || r.error) why = String(r && r.error || "unexpected_answer");
      /* LOCKED NOTE #1155: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      else if (text.indexOf('"cutoffTime"') < 0) { if (text.indexOf('"competitions"') < 0 && text.trim() !== "{}") why = "unexpected_answer"; else n = 0; } /* an error in an answer that says all is well is no empty list */
      else if (text.indexOf('"outcome"') < 0) { if (CB_HALF === LH_READS[task][4]) n = 0; else why = "games_without_lines"; }
      else { n = text.length; await save("cb", now, '{"v":1,"src":"cb","at":' + now + ',"task":"' + task + '","raw":' + text + "}"); }
    } else {
      s.turn = ((Number(s.turn) || 0) + 1) % 4;
      const day = new Date(now - (s.turn === 0 ? 0 : s.turn === 3 ? 2 : 1) * 24 * HOUR).toISOString().slice(0, 10), js = await deps.scores(day);
      if (!js) why = "no_answer"; else { const pack = lhPackScores(js, day, now); n = pack.g.length; if (n) await save("sr", now, JSON.stringify(pack)); }
    }
  } catch (e) { n = null; why = String(e && e.message || e).slice(0, 120); }
  if (n) { s.okAt = now; s.n = n; }
  if (n !== null) s.oks++; else { s.err = why; s.errAt = now; }
  await B.put(key, JSON.stringify(st), json);
  return { ok: n !== null, task, n, why };
}
