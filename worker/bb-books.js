/* Design (owner's order of 30 Dec 2026): two more bookmakers are read, so a price does not hang on SportyBet alone: Bangbet first, Superbet for the games Bangbet shows little of.
   Both name a game by the number SportyBet uses, so no game is matched by its team names. Only this timer asks them: soonest games first, a few games in each run, and a bookmaker that
   refuses is left alone for longer and longer. Nothing here changes a line or a pick: the prices are kept for the shadow measurement. */

export const BBK_PREFIX = "bb-books/v1/";
const MIN = 60e3, HOUR = 36e5;
export const BBK = {
  bangbet: { list: "https://bet-api.bangbet.com/api/bet/match/list", event: "https://bet-api.bangbet.com/api/bet/match/odds", listEveryMs: 30 * MIN, perRun: 6, dailyCap: 1500 },
  superbet: { list: "https://production-superbet-offer-pl.freetls.fastly.net/v2/pl-PL/events/by-date", event: "https://production-superbet-offer-pl.freetls.fastly.net/v2/pl-PL/events/", listEveryMs: 60 * MIN, perRun: 1, dailyCap: 300 },
};
export const BBK_AHEAD_MS = 24 * HOUR, BBK_MAX_AGE_MS = 90 * MIN, BBK_MAX_BYTES = 1500000;
const PAUSE0 = 15 * MIN, PAUSE_MAX = 6 * HOUR;
/* a game is read again after: close to the start sooner */
export const bbkEvery = (toStart) => (toStart <= 1.5 * HOUR ? 25 * MIN : toStart <= 6 * HOUR ? 55 * MIN : 4 * HOUR);

const price = (v) => { const n = typeof v === "number" || typeof v === "string" && v.trim() ? Number(v) : NaN; return n > 1 && n < 1000 ? n : null; };
const line = (v) => { const n = v == null || String(v).trim() === "" ? NaN : Number(v); return Number.isFinite(n) ? n : null; };
/* a price is kept only as a whole market line with every side open: { "225|219.5": [over, under], "236:1|56.5": [over, under], "223|-9.5": [home, away], "292|218.5": [home+over, away+over, home+under, away+under] } */
function keep(out, key, sides, n) { const p = []; for (let i = 0; i < n; i++) p.push(price(sides[i])); if (p.every((x) => x !== null)) out[key] = p; }

/* Bangbet: the same market and outcome numbers as SportyBet */
const BB_SIDES = { 225: ["12", "13"], 68: ["12", "13"], 90: ["12", "13"], 227: ["12", "13"], 228: ["12", "13"], 69: ["12", "13"], 70: ["12", "13"], 236: ["12", "13"], 1193: ["12", "13"], 1195: ["12", "13"], 223: ["1714", "1715"], 292: ["973", "974", "975", "976"] };
export function bangbetPrices(body) {
  const out = {}, groups = body && body.data && Array.isArray(body.data.marketList) ? body.data.marketList : [];
  const each = (m) => {
    if (!m || typeof m !== "object") return;
    if (!Array.isArray(m.outcomes)) { for (const k of Object.keys(m)) if (Array.isArray(m[k])) m[k].forEach(each); return; }
    const ids = Object.prototype.hasOwnProperty.call(BB_SIDES, String(m.id)) ? BB_SIDES[String(m.id)] : null; if (!ids || m.active === false) return;
    const spec = String(m.specifiers || ""), q = (/quarternr=([1-4])(?:&|$)/.exec(spec) || [])[1], l = line((/(?:total|hcp)=(-?\d+(?:\.\d+)?)(?:&|$)/.exec(spec) || [])[1]);
    if (l === null || String(m.id) === "236" && !q) return;
    keep(out, m.id + (String(m.id) === "236" ? ":" + q : "") + "|" + l, ids.map((id) => { const o = m.outcomes.find((x) => x && String(x.id) === id); return o && o.active !== false ? o.odds : null; }), ids.length);
  };
  groups.forEach(each); return out;
}
export function bangbetGames(body, now) {
  const out = {}, groups = body && body.data && Array.isArray(body.data.data) ? body.data.data : null; if (!groups) return null;
  for (const g of groups) for (const m of g && Array.isArray(g.matchVoList) ? g.matchVoList : []) {
    const id = (/^sr:match:(\d{1,12})$/.exec(String(m && (m.betradarId || m.id) || "")) || [])[1], at = Number(m && m.scheduledTime);
    if (!id || !(at > now) || m.virtualTag || m.simTag || /simulated|\bsrl\b|virtual|e-?basketball|\b2k\d*\b/i.test(String(m.tournamentName || ""))) continue;
    out[id] = { at, h: String(m.homeTeamName || ""), a: String(m.awayTeamName || ""), l: String(m.tournamentName || "") };
  }
  return out;
}
/* Superbet: its own market numbers; the side stands in "code", and where that is empty in the Polish name: "powyżej" is over, "poniżej" is under */
const SU = { 753: "225", 748: "68", 233404: "90", 758: "227", 776: "228", 200804: "69", 200797: "70", 768: "223", 788: "236" };
export function superbetPrices(body) {
  const out = {}, e = body && Array.isArray(body.data) ? body.data[0] : null, lines = {};
  for (const o of e && Array.isArray(e.odds) ? e.odds : []) {
    const id = o && Object.prototype.hasOwnProperty.call(SU, String(o.marketId)) ? SU[String(o.marketId)] : null; if (!id || o.status !== "active") continue;
    const s = String(o.specialBetValue == null ? "" : o.specialBetValue), q = id === "236" ? /^([1-4])-(\d+(?:\.\d+)?)$/.exec(s) : null, l = line(id === "236" ? q && q[2] : s); if (l === null) continue;
    const code = String(o.code == null ? "" : o.code).trim(), name = String(o.name || "").toLowerCase(), side = id === "223" ? { 1: 0, 2: 1 }[code] : code ? { "+": 0, "-": 1 }[code] : /^powy/.test(name) ? 0 : /^poni/.test(name) ? 1 : undefined; if (side === undefined) continue;
    const key = id + (q ? ":" + q[1] : "") + "|" + l; (lines[key] = lines[key] || [])[side] = o.price;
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
  const text = await r.text(); if (text.length > BBK_MAX_BYTES) return { error: "too_large" };
  try { return { body: JSON.parse(text) }; } catch (_e) { return { error: "not_json", refused: /<html|<!doctype/i.test(text.slice(0, 200)) }; }
}
const POST = (o) => ({ method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(o) }), GET = { headers: { "Accept": "application/json" } };
const listOf = {
  bangbet: async (deps, now) => { const r = await ask(deps, BBK.bangbet.list, POST({ sportId: "sr:sport:2", pageNo: 1, pageSize: 300 })); return r.error ? r : { games: bangbetGames(r.body, now) }; },
  superbet: async (deps, now) => { const r = await ask(deps, BBK.superbet.list + "?offerState=prematch&sportId=4&startDate=" + encodeURIComponent(stamp(now)).replace(/%20/g, "+") + "&endDate=" + encodeURIComponent(stamp(now + BBK_AHEAD_MS)).replace(/%20/g, "+"), GET); return r.error ? r : { games: superbetGames(r.body, now) }; },
};
const readOf = {
  bangbet: async (deps, id) => { const r = await ask(deps, BBK.bangbet.event, POST({ sportId: "sr:sport:2", matchId: "sr:match:" + id, producer: 3 })); if (r.error) return r; const d = r.body && r.body.data; return d && String(d.betradarId || d.id) === "sr:match:" + id ? { p: bangbetPrices(r.body) } : { error: "other_game" }; },
  superbet: async (deps, id, g) => { const r = await ask(deps, BBK.superbet.event + g.id, GET); if (r.error) return r; const e = r.body && Array.isArray(r.body.data) ? r.body.data[0] : null; return e && String(e.betradarId) === id ? { p: superbetPrices(r.body) } : { error: "other_game" }; },
};
const boxes = (p) => new Set(Object.keys(p || {}).map((k) => k.split("|")[0]).filter((k) => !/^(1193|1195|292)$/.test(k))).size;
/* which games are asked now: not read lately, soonest first */
export function bbkNext(games, now, n, wanted) {
  return Object.keys(games || {}).filter((id) => { const g = games[id], left = g.at - now; return left > 0 && left <= BBK_AHEAD_MS && now - (Number(g.r) || 0) >= bbkEvery(left) - 30e3 && (!wanted || wanted(id, g)); })
    .sort((x, y) => games[x].at - games[y].at || (Number(games[x].r) || 0) - (Number(games[y].r) || 0)).slice(0, n);
}
async function round(env, deps, now, name, all) {
  const set = BBK[name], B = env.BRAIN_BUCKET, m = all[name] = all[name] && typeof all[name] === "object" ? all[name] : {}, day = new Date(now).toISOString().slice(0, 10);
  if (m.day !== day) { m.day = day; m.reads = 0; m.failed = 0; m.kept = 0; }
  if (Number(m.pausedUntil) > now) return; m.games = m.games && typeof m.games === "object" ? m.games : {};
  const bad = (r, what) => { m.failed++; m.err = what + " " + r.error; m.errAt = now; if (r.refused || (m.row = (Number(m.row) || 0) + 1) >= 3) { m.pauseMs = r.error === "http_403" || r.error === "http_451" ? PAUSE_MAX : Math.min(PAUSE_MAX, m.pauseMs ? m.pauseMs * 2 : PAUSE0); m.pausedUntil = now + m.pauseMs; m.row = 0; return true; } return false; };
  const good = () => { m.row = 0; m.pauseMs = 0; m.okAt = now; };
  if (now - (Number(m.listAt) || 0) >= set.listEveryMs - 30e3) {
    if (m.reads >= set.dailyCap) return; m.reads++; m.listAt = now;
    const r = await listOf[name](deps, now); if (!r.error && !r.games) r.error = "no_list";
    if (r.error) { m.listAt = 0; if (bad(r, "list")) return; }
    else { good(); const old = m.games; m.games = {}; for (const id of Object.keys(r.games)) m.games[id] = Object.assign(r.games[id], old[id] ? { r: old[id].r, n: old[id].n, k: old[id].k } : {});
      /* a game that is over is thrown away */
      const gone = Object.keys(old).filter((id) => !m.games[id] && old[id].r && old[id].at < now - 3 * HOUR); for (const id of Object.keys(old)) if (!m.games[id] && old[id].at >= now - 3 * HOUR && old[id].r) m.games[id] = old[id]; if (gone.length && B.delete) await B.delete(gone.map((id) => BBK_PREFIX + name + "/" + id + ".json")); }
  }
  /* Superbet is asked only for a game Bangbet does not list, shows little of, or has given no answer for in 90 minutes */
  const bang = all.bangbet && all.bangbet.games || {}, wanted = name === "superbet" ? (id, g) => { const b = bang[id]; return g.at - now <= 6 * HOUR && (!b || Number(all.bangbet.pausedUntil) > now || Number(b.r) > 0 && !(Number(b.n) >= 8 && now - Number(b.k) <= BBK_MAX_AGE_MS)); } : null;
  for (const id of bbkNext(m.games, now, set.perRun, wanted)) {
    if (m.reads >= set.dailyCap) return; m.reads++; const g = m.games[id]; g.r = now;
    const r = await readOf[name](deps, id, g); if (r.error === "other_game") { m.failed++; g.n = 0; continue; } /* the game was taken down: no refusal */
    if (r.error) { if (bad(r, "game")) return; continue; }
    good(); g.n = boxes(r.p); g.k = now; m.kept++;
    await B.put(BBK_PREFIX + name + "/" + id + ".json", JSON.stringify({ v: 1, book: name, id, at: now, start: g.at, home: g.h, away: g.a, league: g.l, p: r.p }), { httpMetadata: { contentType: "application/json" } });
  }
}
export async function bbkTick(env, deps, now) {
  const B = env && env.BRAIN_BUCKET; if (!B) return { ok: false, error: "no_store" }; now = now || Date.now();
  /* a memory that can not be read is no empty memory: this run asks nobody */
  let all = {}; { const o = await B.get(BBK_PREFIX + "meta.json"); if (o) { try { all = JSON.parse(await o.text()) || {}; } catch (_e) { all = {}; } } }
  for (const name of Object.keys(BBK)) { try { await round(env, deps, now, name, all); } catch (e) { const m = all[name] = all[name] || {}; m.err = String(e && e.message || e).slice(0, 120); m.errAt = now; } }
  all.at = now; await B.put(BBK_PREFIX + "meta.json", JSON.stringify(all), { httpMetadata: { contentType: "application/json" } });
  return { ok: true };
}
/* the kept prices of one game, never older than 90 minutes and never of a game that has started */
export async function bbkRead(env, id, now) {
  const n = (/^(?:sr:match:)?(\d{1,12})$/.exec(String(id || "")) || [])[1], out = []; if (!n || !env || !env.BRAIN_BUCKET) return out;
  for (const name of Object.keys(BBK)) { try { const o = await env.BRAIN_BUCKET.get(BBK_PREFIX + name + "/" + n + ".json"), k = o ? JSON.parse(await o.text()) : null; if (k && k.v === 1 && k.p && now - k.at >= -MIN && now - k.at <= BBK_MAX_AGE_MS && k.start > now) out.push(k); } catch (_e) { /* the next bookmaker counts */ } }
  return out;
}
/* what the hourly report writes down: times and counts, never a price */
export function bbkHealth(all, now) {
  return Object.keys(BBK).map((name) => { const m = all && all[name]; if (!m) return name + ": not asked yet";
    const g = Object.values(m.games || {}).filter((x) => x && x.at > now), ago = (t) => (Number(t) > 0 ? Math.round((now - t) / MIN) + " min ago" : "never"), soon = g.filter((x) => x.at - now <= 3 * HOUR), age = soon.filter((x) => x.k).map((x) => (now - x.k) / MIN).sort((a, b) => a - b);
    return name + ": last answer " + ago(m.okAt) + ", " + (m.reads || 0) + " reads today, " + (m.failed || 0) + " failed, " + g.length + " games listed; of the " + soon.length + " that start within 3 h " + age.length + " were read" + (age.length ? ", middle age " + Math.round(age[age.length >> 1]) + " min, oldest " + Math.round(age[age.length - 1]) + " min" : "") + ", 8 or more boxes in " + soon.filter((x) => x.n >= 8).length + (Number(m.pausedUntil) > now ? "; paused for " + Math.round((m.pausedUntil - now) / MIN) + " more min" : "") + (m.err ? "; last error " + m.err + " " + ago(m.errAt) : ""); });
}
