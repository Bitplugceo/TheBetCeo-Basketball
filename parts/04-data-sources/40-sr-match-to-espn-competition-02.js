/* PART of index.html. */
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
