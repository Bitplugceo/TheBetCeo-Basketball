/* PART of index.html. */
function kblApplyDetailScoreStatus(norm, detail) {
if (!norm || !detail) return norm;
const g = detail.game || {};
const tr = detail.teamrecords || detail.teamRecords || {};
const homeTr = tr.home || {};
const awayTr = tr.away || {};
const total = side => kblScore(side.score);
if (norm.home.score == null) norm.home.score = total(homeTr);
if (norm.away.score == null) norm.away.score = total(awayTr);
const sideQs = trSide => {
const out = {};
[ "1", "2", "3", "4" ].forEach(k => {
const v = trSide["scoreq" + k];
const n = kblScore(v);
if (n !== null) out["q" + k] = n;
});
let _otGap = false; /* an overtime after one that is missing is not known either */
(Array.isArray(trSide.scoreeq) ? trSide.scoreeq : []).forEach((v, i) => {
const n = v == null || String(v).trim() === "" ? NaN : Number(v);
if (kblScore(v) === null) _otGap = true; else if (!_otGap) out["ot" + (i + 1)] = n;
});
return Object.keys(out).length ? out : null;
};
const _hq = sideQs(homeTr), _aq = sideQs(awayTr);
if (_hq) norm.home.quarters = { ...norm.home.quarters, ..._hq };
if (_aq) norm.away.quarters = { ...norm.away.quarters, ..._aq };
const _full = q => !!q && [ 1, 2, 3, 4 ].every(k => Number.isFinite(q["q" + k])), _over = kblTruthy(g.isEnded ?? norm.isEnded);
if (norm.home.score == null && _hq && (_over ? _full(norm.home.quarters) : Number.isFinite(_hq.q1))) norm.home.score = Object.values(norm.home.quarters).reduce((a, b) => a + b, 0);
if (norm.away.score == null && _aq && (_over ? _full(norm.away.quarters) : Number.isFinite(_aq.q1))) norm.away.score = Object.values(norm.away.quarters).reduce((a, b) => a + b, 0);
if (g.isStarted != null) norm.isStarted = kblTruthy(g.isStarted);
if (g.isEnded != null) norm.isEnded = kblTruthy(g.isEnded);
if (bbH2HHasInvalidSettlementStatus(g) || norm.status === "cancelled") norm.status = "cancelled"; else norm.status = norm.isEnded ? "result" : norm.isStarted ? "playing" : "confirmed";
norm.liveClock = detail.__bbLiveClock || norm.liveClock || null;
return norm;
}
function kblGameToEspnCompetition(g) {
if (!g) return null;
const home = g.home || {};
const away = g.away || {};
const _hsRaw = home.score, _asRaw = away.score;
const _hsN = _hsRaw == null || typeof _hsRaw === "boolean" || String(_hsRaw).trim() === "" || !Number.isFinite(Number(_hsRaw)) || Number(_hsRaw) < 0 ? NaN : Number(_hsRaw);
const _asN = _asRaw == null || typeof _asRaw === "boolean" || String(_asRaw).trim() === "" || !Number.isFinite(Number(_asRaw)) || Number(_asRaw) < 0 ? NaN : Number(_asRaw);
const played = (kblGameIsPlayed(g) || String(g.status || "").toLowerCase() === "result") && Number.isFinite(_hsN) && Number.isFinite(_asN);
const live = !played && (kblGameIsLive(g) || String(g.status || "").toLowerCase() === "playing");
const over = !played && !live && kblTruthy(g.isEnded) && !bbH2HHasInvalidSettlementStatus(g);
const _lc = live && g.liveClock ? g.liveClock : null;
const _lcText = _lc && bbStrictFinite(_lc.m) && bbStrictFinite(_lc.s) && Number(_lc.m) >= 0 && Number(_lc.s) >= 0 && Number(_lc.s) < 60 ? Math.floor(_lc.m) + ":" + String(Math.floor(_lc.s)).padStart(2, "0") : "";
const quarter = live ? bbLiveQuarter(home, away) : 0;
const clock = live ? bbLiveFeedClock(_lcText, quarter) : _lcText;
const homeLs = euroleagueQuartersToLinescores(home).slice(0, quarter || 9);
const awayLs = euroleagueQuartersToLinescores(away).slice(0, quarter || 9);
return {
id: String(g.id || g.gmkey || ""),
status: {
displayClock: clock,
period: played ? 4 : quarter,
type: {
completed: !!played,
state: played || over ? "post" : live ? "in" : "pre",
name: played ? "STATUS_FINAL" : over ? "STATUS_END_NO_SCORE" : live ? "STATUS_IN_PROGRESS" : "STATUS_SCHEDULED",
description: played ? "Final" : over ? "Ended, score not available yet" : live ? "In Progress" : "Scheduled",
shortDetail: played ? "FINAL" : over ? "Ended, no score yet" : live ? clock : "Sched"
}
},
competitors: [ {
homeAway: "home",
id: String(home.code || ""),
score: Number.isFinite(_hsN) ? String(_hsN) : "",
team: {
id: String(home.code || ""),
displayName: home.name || "Home",
shortDisplayName: home.name || ""
},
linescores: homeLs
}, {
homeAway: "away",
id: String(away.code || ""),
score: Number.isFinite(_asN) ? String(_asN) : "",
team: {
id: String(away.code || ""),
displayName: away.name || "Away",
shortDisplayName: away.name || ""
},
linescores: awayLs
} ]
};
}
