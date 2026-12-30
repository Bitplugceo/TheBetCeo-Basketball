/* PART of index.html. */
/* teamWon: only for Winner & Total, whose picked team must win too; own: the one entry this number belongs to, because two entries of a game can have another line or team */
function bbShadowSettle(eventId, marketKey, actual, teamWon, own) {
try {
const arr = JSON.parse(localStorage.getItem("BB_SHADOW_BLOCKED") || "[]");
arr.forEach(e => {
if (e.result && !bbInRecheck(e.settledAt) || String(e.eventId) !== String(eventId) || e.marketKey !== String(marketKey).toLowerCase() || !bbStrictFinite(actual)) return;
if (own && [ "side", "line", "pickTeam", "roleA" ].some(k => e[k] !== own[k])) return;
if (![ "OVER", "UNDER", "HOME", "AWAY" ].includes(e.side) && String(e.marketKey).toLowerCase() !== "w_ou" || !bbStrictFinite(actual) || !bbStrictFinite(e.line) && String(e.marketKey).toLowerCase() !== "winner") return;
const a = Number(actual), was = e.result ? { result: e.result, actual: e.actual } : null;
e.actual = a;
if (String(e.marketKey).toLowerCase() === "w_ou" && teamWon !== true) {
if (teamWon !== false) return;
e.result = "WOULD_LOSE";
} else if (e.side === "HOME" || e.side === "AWAY") {
e.result = a === 0 ? "PUSH" : e.side === "HOME" === a > 0 ? "WOULD_WIN" : "WOULD_LOSE";
} else {
e.result = a === Number(e.line) ? "PUSH" : e.side === "OVER" === a > Number(e.line) ? "WOULD_WIN" : "WOULD_LOSE";
}
if (was && was.result === e.result && was.actual === a) return;
if (was) e.correctedFrom = was; else e.settledAt = Date.now();
try {
if (typeof engineDebug === "function") engineDebug("Shadow-settled blocked pick: " + e.marketKey + " " + e.side + " " + e.line + " -> " + e.result + " (actual " + a + ")");
} catch (_d) {}
});
localStorage.setItem("BB_SHADOW_BLOCKED", JSON.stringify(arr));
} catch (_e) { if (typeof trackerDebug === "function") trackerDebug("swallowed: shadowSettle", { error: String(_e && _e.message || _e).slice(0, 200) }); }
}
function bbShadowSettleFromCompetition(eventId, competition, final) {
try {
if (!final || !eventId || !competition) return;
if (typeof bbEspnNotPlayed === "function" && bbEspnNotPlayed(competition.status)) return;
const arr = JSON.parse(localStorage.getItem("BB_SHADOW_BLOCKED") || "[]");
const open = arr.filter(e => (!e.result || bbInRecheck(e.settledAt)) && String(e.eventId) === String(eventId));
if (!open.length) return;
const comps = competition.competitors || [];
const homes = comps.filter(c => c && c.homeAway === "home"), aways = comps.filter(c => c && c.homeAway === "away");
if (homes.length !== 1 || aways.length !== 1) return;
const home = homes[0], away = aways[0];
const num = x => { const v = x && typeof x === "object" ? x.value != null ? x.value : x.displayValue : x; return bbStrictFinite(v) ? Number(v) : NaN; };
const sH = num(home.score), sA = num(away.score);
if (!Number.isInteger(sH) || !Number.isInteger(sA) || sH < 0 || sA < 0 || sH === sA) return;
const lsH = (home.linescores || []).map(num), lsA = (away.linescores || []).map(num);
const hasHalfData = lsH.length >= 4 && lsA.length >= 4 && lsH.slice(0, 4).every(Number.isFinite) && lsA.slice(0, 4).every(Number.isFinite);
const sum = (a, i, j) => a.slice(i, j).reduce((x, y) => x + y, 0);
open.forEach(e => {
const mk = e.marketKey;
if (mk === "w_ou") {
if (e.roleA !== "home" && e.roleA !== "away" || sH === sA) return;
const lead = (e.pickTeam === "B") === (e.roleA === "away") ? sH - sA : sA - sH;
bbShadowSettle(eventId, mk, sH + sA, lead > 0, e);
return;
}
const halves = getLeagueRegulationPeriods(e.league) === 2 && [ lsH[0], lsH[1], lsA[0], lsA[1] ].every(Number.isFinite);
const aHome = e.roleA === "home";
const aKnown = e.roleA === "home" || e.roleA === "away";
let actual = NaN;
if (mk === "ft") actual = sH + sA; else if (halves && mk === "h1") actual = lsH[0] + lsA[0]; else if (halves && mk === "h2") actual = lsH[1] + lsA[1]; else if (halves && aKnown && (mk === "h1_team_a" || mk === "h1_team_b")) actual = mk === "h1_team_a" === aHome ? lsH[0] : lsA[0]; else if (hasHalfData && mk === "h1") actual = sum(lsH, 0, 2) + sum(lsA, 0, 2); else if (aKnown && (mk === "team_a" || mk === "team_b")) actual = mk === "team_a" === aHome ? sH : sA; else if (aKnown && hasHalfData && (mk === "h1_team_a" || mk === "h1_team_b")) actual = mk === "h1_team_a" === aHome ? sum(lsH, 0, 2) : sum(lsA, 0, 2); else if (mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk)) actual = bbQxActualFromQuarters(mk, bbQxQuartersFromCompetition(competition)); else if (aKnown && (mk === "handicap" || mk === "winner")) {
const _lp = Number(e.line || 0);
actual = sH - sA + (e.side === "AWAY" ? -_lp : _lp);
} else if (hasHalfData && mk === "h2") actual = sum(lsH, 2, 4) + sum(lsA, 2, 4); else if (aKnown && lsH.length >= 4 && lsA.length >= 4 && Number.isFinite(lsH[0]) && Number.isFinite(lsA[0]) && /^q1_team_[ab]$/.test(mk)) actual = mk === "q1_team_a" === aHome ? lsH[0] : lsA[0];
if (Number.isFinite(actual)) bbShadowSettle(eventId, mk, actual, undefined, e);
});
} catch (_e) {}
}
window.bbShadowSettleFromCompetition = bbShadowSettleFromCompetition;
