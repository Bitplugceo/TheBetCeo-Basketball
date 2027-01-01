/* PART of index.html. */
function repairMisclassifiedNoPlayTrackedPicks(activeList, archivedList, opts) {
opts = opts || {};
const mutateLive = opts.mutateLive === true;
if (arguments.length < 2) {
try {
const st = typeof AppState !== "undefined" && AppState.tracker && AppState.tracker.state ? AppState.tracker.state : null;
activeList = st && Array.isArray(st.activePicks) ? st.activePicks : [];
archivedList = st && Array.isArray(st.archivedPicks) ? st.archivedPicks : [];
} catch (_e) {
activeList = Array.isArray(activeList) ? activeList : [];
archivedList = Array.isArray(archivedList) ? archivedList : [];
}
}
if (!mutateLive) {
activeList = (Array.isArray(activeList) ? activeList : []).map(function(p) {
return p && typeof p === "object" ? Object.assign({}, p) : p;
});
archivedList = (Array.isArray(archivedList) ? archivedList : []).map(function(p) {
return p && typeof p === "object" ? Object.assign({}, p) : p;
});
}
const marginMarkets = new Set([ "winner", "handicap" ]);
let repaired = 0;
const lists = [ activeList, archivedList ];
lists.forEach(list => {
if (!Array.isArray(list)) return;
list.forEach(p => {
if (!p || p.predictionText !== "NO PLAY") return;
/* A NO PLAY written by the 1 Jan 2027 regrade stands; this repair must not
   resurrect a pick the new rules stopped. */
if (p.regradeVersion && p.regradedPlayStatus === "NO PLAY") return;
const res = String(p.resultStatus || p.engineResultStatus || "").toLowerCase();
if (res === "win" || res === "loss" || res === "push") return;
if (p.settledAt) return;
const grade = bbNormalizeGradeLabel(p.confidenceGrade || p.confidence || "");
if (grade !== "A" && grade !== "B") return;
const edgeVal = Number(p.rawEdge ?? p.edge);
const lineVal = Number(p.rawLine ?? p.line);
const isMargin = marginMarkets.has(p.marketKey);
const isWinnerMkt = String(p.marketKey || "").toLowerCase() === "winner";
if (!bbStrictFinite(edgeVal)) return;
if (!isWinnerMkt && (!bbStrictFinite(lineVal) || !isMargin && lineVal <= 0)) return;
const fixedPick = isMargin ? getMarginPick(edgeVal, p.league, p.marketKey, true).pick : getPick(edgeVal, lineVal, p.league, p.marketKey, {
blowoutGap: p.gameBlowoutGap,
_edgeAlreadyScaled: true,
strictThreshold: true
});
if (!fixedPick || fixedPick === "NO PLAY") return;
p.predictionText = formatMarginPickForDisplay(fixedPick, p.marketKey, p.homeTeam || "Team A", p.awayTeam || "Team B", lineVal);
p.smartLineRepaired = true;
repaired++;
});
});
if (repaired > 0) {
engineDebug("Repaired mis-tagged NO PLAY tracked picks (smart-line tracker sync bug)", {
repaired: repaired
});
}
return repaired;
}
function bbStoredScoreImplausible(p) {
if (!p) return false;
const st = String(p.resultStatus || "pending").toLowerCase();
if (![ "win", "loss", "push", "no_play_settled" ].includes(st)) return false;
const raw = p.actualScore;
const txt = String(raw == null ? "" : raw).trim();
if (txt.toUpperCase() === "VOID") return false;
const bad = (a, b) => !Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b < 0 || a === 0 && b === 0;
const gs = p.gameScore && typeof p.gameScore === "object" ? p.gameScore : null;
/* one half that is no whole number of at least nothing makes the score impossible too */
  if (gs && [gs.a, gs.b].some((x) => x != null && (String(x).trim() === "" || !Number.isInteger(Number(x)) || Number(x) < 0))) return true;
  if (gs && gs.a != null && gs.b != null && bad(Number(gs.a), Number(gs.b))) return true;
const m = txt.match(/^(-?\d+(?:\.\d+)?)\s*[-–:]\s*(-?\d+(?:\.\d+)?)$/);
if (m) return !Number.isInteger(Number(m[1])) || !Number.isInteger(Number(m[2])) || bad(Number(m[1]), Number(m[2]));
if (/^-?\d+(\.\d+)?$/.test(txt)) {
const mk = String(p.marketKey || "").toLowerCase();
if ([ "ft", "team_a", "team_b", "h1", "h2", "h1_team_a", "h1_team_b", "hq", "lq", "q1", "q2", "q3", "q4", "q1_team_a", "q1_team_b" ].includes(mk)) return Number(txt) <= 0;
}
if (/ by 0$/i.test(txt) && gs && Number(gs.a) === 0 && Number(gs.b) === 0) return true;
return false;
}
