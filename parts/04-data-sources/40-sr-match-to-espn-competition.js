/* PART of index.html. */
const _srCache = new Map;
/* LOCKED INPUT srGet: owner order, do not change. */
async function srGet(path, maxAgeMs, untilMs) {
const hit = _srCache.get(path);
/* a copy may live until the end of the game, but never longer than an hour */
if (hit && Date.now() < (Number(hit.until) > 0 ? Math.min(Number(hit.until), hit.at + 36e5) : hit.at + (maxAgeMs || 12e4))) return hit.data;
const _srParse = j => {
const d = j && j.doc && j.doc[0];
if (!d || d.event === "exception") throw new Error("Sportradar: " + (d && d.data && d.data.message || "no data"));
if (d.data == null) throw new Error("Sportradar: no data"); /* a reason, never an empty fault */
return d.data;
};
const _srAttempt = async (url, timeoutMs) => {
const ctrl = typeof AbortController !== "undefined" ? new AbortController : null;
const t = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
try {
const r = await fetch(url, ctrl ? {
signal: ctrl.signal
} : {});
if (!r.ok) throw new Error("Sportradar HTTP " + r.status);
return _srParse(await r.json());
} finally {
if (t) clearTimeout(t);
}
};
try {
let data = null, lastErr = null;
for (let i = 0; i < 2 && data == null; i++) {
if (i) await new Promise(r => setTimeout(r, 800));
try { data = await _srAttempt(SR_GISMO_BASE + path, 15e3); } catch (e2) { lastErr = e2; }
}
if (data != null) {
_srCache.set(path, {
at: Date.now(),
data: data,
until: Number(untilMs) || 0
});
return data;
}
const _wb = typeof bbWorkerBase === "function" ? bbWorkerBase() : "";
if (!_wb) throw lastErr || new Error("Sportradar: no data");
for (let i = 0; i < 2 && data == null; i++) {
if (i) await new Promise(r => setTimeout(r, 800));
try { data = await _srAttempt(_wb.replace(/\/+$/, "") + "/?url=" + encodeURIComponent(SR_GISMO_BASE + path), 15e3); } catch (e2) { lastErr = e2; }
}
if (data == null) throw lastErr || new Error("Sportradar: no data");
_srCache.set(path, {
at: Date.now(),
data: data,
until: Number(untilMs) || 0
});
return data;
} finally {}
}
/* END LOCKED INPUT */
/* Design: the same Sportradar question asked at the same moment by two jobs (results and live games) is asked once; both wait for the one answer. */
const _srGetOnce = srGet, _srInFlight = new Map;
srGet = function (path, maxAgeMs, untilMs) {
const key = String(path);
const hit = _srInFlight.get(key);
if (hit) return hit;
const p = _srGetOnce(path, maxAgeMs, untilMs);
_srInFlight.set(key, p);
const clear = () => { if (_srInFlight.get(key) === p) _srInFlight.delete(key); };
p.then(clear, clear);
return p;
};
/* LOCKED INPUT srMatchToEspnCompetition: owner order, do not change. */
function srMatchToEspnCompetition(m, league) {
if (!m || !m.teams || !m.teams.home || !m.teams.away) return null;
const st = m.status || {}, sid = Number(st._id), sname = String(st.name || "");
const res = m.result || {}, per = m.periods || {};
const notPlayed = !!(m.postponed || m.cancelled || m.canceled || m.abandoned || m.walkover) || /postpon|cancel|abandon|delay/i.test(sname) /* an interrupted game goes on */;
const _srNum = v => v === null || v === undefined || v === "" || !bbStrictFinite(v) ? null : Number(v);
const _srQSum = k => {
let t = 0, n = 0;
Object.keys(per).forEach(pk => {
if (pk !== "ft" && per[pk] && _srNum(per[pk][k]) != null) {
t += Number(per[pk][k]);
n++;
}
});
return n ? t : null;
};
const _srScore = k => {
const r = _srNum(res[k]);
if (r != null) return r;
const f = per.ft ? _srNum(per.ft[k]) : null;
if (f != null) return f;
return _srQSum(k);
};
const _srHasScore = _srScore("home") != null && _srScore("away") != null;
const _srScoresWhole = _srHasScore && Number.isInteger(_srScore("home")) && Number.isInteger(_srScore("away")) && _srScore("home") >= 0 && _srScore("away") >= 0;
const ended = !notPlayed && _srScoresWhole && srIsCompletedMatchPayload(m);
const _srCancelled = !!(m.cancelled || m.canceled || m.abandoned || m.walkover) || /cancel|abandon/i.test(sname);
const _srTerminalWording = String(m.matchstatus || "") === "result" || /\b(after|ended|final|finished|closed|complete|completed)\b/i.test(sname);
const live = !ended && !notPlayed && !_srTerminalWording && (String(m.matchstatus || "") === "live" || /quarter|half|overtime|pause|break|period|interrupted/i.test(sname)) && sid !== 0;
const half = live && /halftime|half time|^pause$/i.test(sname) && !/1st half|2nd half/i.test(sname);
const period = Number(m.p) || 0;
let clock = "";
const ti = m.timeinfo || {}, plen = Number(m.periodlength) || 10, olen = Number(m.overtimelength) || 5;
const feedPeriods = Number(m.numberofperiods);
const configuredPeriods = feedPeriods === 2 || feedPeriods === 4 ? feedPeriods : getLeagueRegulationPeriods(league || m.league || m.leagueKey || "");
const nper = configuredPeriods === 2 || configuredPeriods === 4 ? configuredPeriods : 0;
const played = Number(ti.played);
if (live && (nper === 2 || nper === 4) && period > 0 && Number.isFinite(played) && ti.played != null) {
const endOfP = period <= nper ? period * plen * 60 : nper * plen * 60 + (period - nper) * olen * 60;
const rem = endOfP - played;
if (rem >= 0 && rem <= (period <= nper ? plen : olen) * 60) clock = Math.floor(rem / 60) + ":" + String(Math.floor(rem % 60)).padStart(2, "0");
}
if (live && !half && !clock && period > 0) {
const _srSecs = v => {
if (v === null || v === undefined || v === "") return NaN;
if (typeof v === "number") return Number.isFinite(v) ? v : NaN;
const t = String(v).trim();
if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
const mm = t.match(/^(\d+):([0-5]?\d)(?:\.\d+)?$/); /* 1:99 is no clock */
return mm ? Number(mm[1]) * 60 + Number(mm[2]) : NaN;
};
const regN = nper || 4;
const lenSecs = (period <= regN ? plen : olen) * 60;
let remSecs = NaN;
const remainingSecs = _srSecs(ti.remaining);
if (Number.isFinite(remainingSecs) && remainingSecs >= 0 && remainingSecs <= lenSecs) remSecs = remainingSecs; else {
const pl = _srSecs(ti.played);
if (Number.isFinite(pl) && pl >= 0) {
const endOfP2 = period <= regN ? period * plen * 60 : regN * plen * 60 + (period - regN) * olen * 60;
if (endOfP2 - pl >= 0 && endOfP2 - pl <= lenSecs) remSecs = endOfP2 - pl; else if (pl <= lenSecs) remSecs = lenSecs - pl;
}
}
if (Number.isFinite(remSecs)) clock = Math.floor(remSecs / 60) + ":" + String(Math.floor(remSecs % 60)).padStart(2, "0");
}
const ls = side => {
const out = [];
const _has = [ "p1", "p2", "p3", "p4" ].map(k => !!(per[k] && per[k][side] != null)), _last = _has.lastIndexOf(true);
if (_has.slice(0, _last + 1).includes(false)) return out;
if ([ "p1", "p2", "p3", "p4" ].some((k, i) => _has[i] && !(String(per[k][side]).trim() !== "" && Number.isInteger(Number(per[k][side])) && Number(per[k][side]) >= 0))) return out; /* points are whole numbers from 0 up */
[ "p1", "p2", "p3", "p4" ].forEach((k, i) => {
if (_has[i]) out.push({
value: Number(per[k][side])
});
});
const regSum = out.reduce((z, l) => z + l.value, 0);
const fin = _srScore(side);
Object.keys(per).filter(k => /^(ot|p[5-9])/.test(k) && k !== "ft").sort().forEach(k => {
const raw = _srNum(per[k][side]);
if (raw == null) return;
if (k === "ot" && Number.isInteger(fin) && regSum > 0) {
const gap = fin - regSum;
if (raw === fin && gap > 0) {
out.push({
value: gap
});
return;
}
if (raw === gap && gap > 0) {
out.push({
value: raw
});
return;
}
return;
}
out.push({
value: raw
});
});
return out;
};
const side = k => {
const t = m.teams[k];
return {
homeAway: k,
id: String(t.uid || t._id || ""),
score: _srScore(k) != null ? String(_srScore(k)) : null,
team: {
id: String(t.uid || t._id || ""),
displayName: t.mediumname || t.name || "",
shortDisplayName: t.name || ""
},
linescores: ls(k)
};
};
return {
id: String(m._id),
status: {
displayClock: half ? "HALF" : clock,
period: ended ? Math.max(period, nper) : period,
type: {
completed: ended,
state: ended ? "post" : live ? "in" : "pre",
name: notPlayed ? _srCancelled ? "STATUS_CANCELED" : "STATUS_POSTPONED" : ended ? "STATUS_FINAL" : half ? "STATUS_HALFTIME" : live ? "STATUS_IN_PROGRESS" : "STATUS_SCHEDULED",
description: notPlayed ? _srCancelled ? "Canceled" : "Postponed" : ended ? "Final" : half ? "Halftime" : live ? sname : "Scheduled",
shortDetail: sname
}
},
competitors: [ side("home"), side("away") ]
};
}
/* END LOCKED INPUT */
/* a finished game whose own page has the score but no quarters (seen on 27 December 2026 after an overtime): the match card has them. Only the same game with the same score counts */
const srHasPeriods = m => [ "p1", "p2" ].every(k => { const p = m && m.periods && m.periods[k]; return !!p && bbStrictFinite(p.home) && bbStrictFinite(p.away); });
async function srPeriodsFromCard(m, eventId) {
const id = String(m && m._id || ""), d = id && id === String(eventId) ? await srGet("stats_match_get/" + encodeURIComponent(id), 6e4).catch(() => null) : null;
const r = m.result || {}, x = d && d.result || {}, same = k => r[k] == null || Number(r[k]) === Number(x[k]);
return d && String(d._id) === id && srHasPeriods(d) && x.home != null && x.away != null && same("home") && same("away") ? Object.assign({}, m, { result: Object.assign({}, r, x), periods: d.periods }) : m;
}
/* LOCKED INPUT fetchSportradarCompetitionForEvent: owner order, do not change. */
async function fetchSportradarCompetitionForEvent(league, eventId) {
const d = await srGet("match_info/" + encodeURIComponent(String(eventId)), 1e4);
let m = d && (d.match || d);
try {
const st = String(m && m.matchstatus || ""), sid = Number(m && m.status && m.status._id), over = !!m && (st === "result" || sid === 100 || sid === 110 || sid === 120);
if (over && !srHasPeriods(m)) m = await srPeriodsFromCard(m, eventId);
const r = m && m.result || {};
if (over && (r.home == null || r.away == null || !srHasPeriods(m))) {
const seasons = [ m._seasonid ].concat((SR_LEAGUES[typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim()] || {}).sids || []).filter(Boolean);
for (const sid2 of [ ...new Set(seasons.map(String)) ]) {
let fx = null;
try {
fx = await srGet("stats_season_fixtures2/" + sid2 + "/1", 12e4);
} catch (_fx) {
fx = null;
}
const hit = fx && Array.isArray(fx.matches) ? fx.matches.find(x => String(x && x._id) === String(m._id || eventId)) : null;
if (hit && hit.result && hit.result.home != null && hit.result.away != null && [ "home", "away" ].every(k => r[k] == null || Number(r[k]) === Number(hit.result[k]))) {
return srMatchToEspnCompetition(Object.assign({}, m, {
result: hit.result,
periods: hit.periods || m.periods
}), league);
}
}
}
} catch (_fb) {}
return srMatchToEspnCompetition(m, league);
}
/* END LOCKED INPUT */
async function pollSportradarLiveForLeague(league, eventIds, signal, askId) {
let didChange = false;
const pool = bbRdLimiter(BB_RD_FETCH_POOL);
await Promise.all([ ...eventIds || [] ].map(eid => pool(async () => {
if (signal && signal.aborted) return;
const real = askId ? askId(String(eid)) : String(eid);
if (!/^\d+$/.test(real)) return;
let comp = null;
try {
comp = await fetchSportradarCompetitionForEvent(league, real);
} catch (_e) {
comp = null;
}
if (signal && signal.aborted) return;
if (!comp) return;
if (comp.status.type.completed) {
if (g_liveGameStatus.delete(String(eid))) didChange = true;
if (settlePendingPicksFromCompetition(eid, comp, true)) didChange = true;
return;
}
const _liveMeta = isEspnCompetitionLive(comp.status);
bbLiveRemember(eid, comp);
if (!_liveMeta.live) {
if (g_liveGameStatus.delete(String(eid))) didChange = true;
return;
}
const cs = comp.competitors, homeScore = bbLiveScoreOf(cs[0]), awayScore = bbLiveScoreOf(cs[1]);
const period = Number(comp.status.period || 0), clock = _liveMeta.half ? "HALF" : String(comp.status.displayClock || "");
const ex = g_liveGameStatus.get(String(eid));
if (homeScore !== null && awayScore !== null && (!ex || ex.period !== period || ex.clock !== clock || ex.homeScore !== homeScore || ex.awayScore !== awayScore)) {
g_liveGameStatus.set(String(eid), {
period: period,
clock: clock,
statusName: comp.status.type.name,
league: league,
capturedAt: Date.now(),
clockFrozen: false,
clockSource: "feed",
homeScore: homeScore,
awayScore: awayScore,
_expiredAt: ex && ex.period === period && ex.clock === clock ? ex._expiredAt ?? null : null
});
didChange = true;
}
if (_liveMeta.half || period >= 1) {
if (settlePendingPicksFromCompetition(eid, comp, false)) didChange = true;
}
})));
return didChange;
}
function isSportradarAutoFetchLeague(league) {
return bbResolveHistoryProvider(league).provider === "sportradar";
}
const __srRegPeriodsCache = new Map;
/* LOCKED INPUT srRegPeriodsForUtid: owner order, do not change. */
function srRegPeriodsForUtid(utid) {
const u = String(utid);
if (__srRegPeriodsCache.has(u)) return __srRegPeriodsCache.get(u);
let out = null;
try {
if (typeof SR_LEAGUES === "object" && typeof getLeagueRegulationPeriods === "function") {
const seen = new Set;
Object.keys(SR_LEAGUES).forEach(k => {
if ((SR_LEAGUES[k].ut || []).some(x => String(x) === u)) seen.add(getLeagueRegulationPeriods(k));
});
out = seen.size === 1 ? Array.from(seen)[0] : null;
}
} catch (_eRp) {
out = null;
}
if (out !== null) __srRegPeriodsCache.set(u, out);
return out;
}
/* END LOCKED INPUT */
