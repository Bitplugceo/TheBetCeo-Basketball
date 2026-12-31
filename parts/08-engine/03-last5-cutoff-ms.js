/* PART of index.html. */
var BB_LAST5 = {
/* Design: H2H uses the newest five meetings since BB_H2H_FROM_ISO: the check, the projection and the screen count the same meetings. */
h2hWindow: BB_H2H_WINDOW,
h2hMinMeetings: 2,
h2hMinShare: .6
};
/* Design: Hard: a pick, in every market, stays only when nothing in the meetings or the last five games speaks against it (shared/one-rule.js). Normal: both are only shown. */
function bbH2HHides(c) {
return engineRule.hard() && !!c && String(c.h2hStatus || "").toUpperCase() === "FAIL";
}
/* the last five games on the pick's market, line and side: of both teams, or of the one team a team market is about */
function bbLast5FormCheck(mk, line, side) {
const S = bbLast5FormSeries(mk === "w_ou" ? "ft" : mk, engineRule.FORM), of = /team_([ab])/i.exec(mk), teams = {};
(of ? [ of[1].toUpperCase() ] : [ "A", "B" ]).forEach(function(t) {
teams[t] = bbLast5Valid(S[t]);
});
return engineRule.form(teams, line, side);
}
/* handicap and winner: the margins of the last five games, seen from the picked team; the winner is a handicap of 0 */
function bbLast5MarginFormCheck(team, line) {
const cut = bbLast5CutoffMs(), own = function(t, sign) {
return bbLast5RegulationRows(null, t, cut, engineRule.FORM, true).map(function(r) {
return sign * (r.own - r.opp);
});
};
return engineRule.form({
A: own("A", team === "A" ? 1 : -1),
B: own("B", team === "B" ? 1 : -1)
}, team === "A" ? -line : line, "OVER");
}
function bbLast5H2HRequiredHits(validMeetingCount) {
const n = Math.floor(Number(validMeetingCount));
if (!Number.isFinite(n) || n < BB_LAST5.h2hMinMeetings || n > BB_LAST5.h2hWindow) return NaN;
return engineRule.need(n);
}
function bbLast5Parse(txt) {
return String(txt == null ? "" : txt).split(/[,;\s]+/).filter(function(t) {
return t !== "";
}).slice(0, BB_LIVE_FORM_WINDOW).map(function(t) {
return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(t) ? Number(t) : NaN;
});
}
function bbLast5Value(v) {
const raw = v && typeof v === "object" ? v.value : v;
return bbStrictFinite(raw) ? Number(raw) : NaN;
}
function bbLast5Valid(a) {
if (!Array.isArray(a)) return [];
const seenIds = new Set;
return a.filter(function(v) {
const isRecord = v && typeof v === "object";
let id = "";
if (isRecord) {
if (v.fixtureId == null || !String(v.fixtureId).trim()) return false;
id = String(v.fixtureId);
}
const n = bbLast5Value(v);
if (!Number.isFinite(n) || n < 0) return false;
if (id) {
if (seenIds.has(id)) return false;
seenIds.add(id);
}
return true;
}).map(bbLast5Value);
}
function bbLast5Count(series, line, limit) {
var v = bbLast5Valid(series), n = v.length, w = v.slice(0, limit == null ? n : Math.max(0, Math.floor(Number(limit)) || 0)), over = 0, under = 0, push = 0;
if (!bbStrictFinite(line)) return { valid: n, used: 0, over: 0, under: 0, push: 0 };
w.forEach(function(x) {
if (x > line) over++; else if (x < line) under++; else push++;
});
return {
valid: n,
used: w.length,
over: over,
under: under,
push: push
};
}
function bbLast5CutoffMs() {
const hasState = typeof AppState !== "undefined";
const asOf = hasState ? AppState.context?.asOf : undefined, data = hasState ? AppState.context?.data || null : null;
const c = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(asOf, data) : NaN;
if (Number.isFinite(c)) return c;
let ctxAsOf = null;
try {
ctxAsOf = typeof resolvePredictionAsOf === "function" ? resolvePredictionAsOf(null, data) : null;
} catch (_eLast5Cut) {}
const noAsOf = (asOf == null || String(asOf) === "") && (ctxAsOf == null || String(ctxAsOf) === "");
return noAsOf ? Date.now() : NaN;
}
function bbLast5LeagueKey() {
const selected = String(document.getElementById("leagueSelect")?.value || "").trim();
if (selected) return selected;
return typeof AppState !== "undefined" ? String(AppState.context?.data?.league || AppState.context?.data?.leagueKey || "") : "";
}
