/* PART of index.html. */
var BB_QX = {
keys: [ "hq", "lq" ],
minLeagueGames: 30,
minPooledGames: 60,
minTeamsPool: 14,
minTeamGames: 5,
teamWindow: 5,
shrinkPrior: 8,
sims: 6e3,
volScale: .45,
thresholdFactor: .6,
thresholdFloor: 2,
singleQuarterSpread: 1.5,
lineMin: 20,
lineMax: 90
};
function bbQxIsKey(mk) {
mk = String(mk || "").toLowerCase();
return mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk);
}
function bbQxName(mk) {
var l = String(mk).toLowerCase();
return /^q[1-4]$/.test(l) ? l.toUpperCase() + " Total" : l === "hq" ? "Highest Quarter" : "Lowest Quarter";
}
function bbQxRec4(rec) {
if (!rec || !rec.hp || !rec.ap) return null;
var q = [], i, h, a, sh = 0, sa = 0;
for (i = 0; i < 4; i++) {
h = rec.hp[i];
a = rec.ap[i];
if (!bbStrictFinite(h) || !bbStrictFinite(a)) return null;
h = Number(h);
a = Number(a);
if (!bbStrictFinite(h) || !bbStrictFinite(a) || h < 0 || a < 0) return null;
q.push([ h, a ]);
sh += h;
sa += a;
}
if (!bbStrictFinite(rec.hr) || !bbStrictFinite(rec.ar)) return null;
var rh = Number(rec.hr), ra = Number(rec.ar);
if (!bbStrictFinite(rh) || !bbStrictFinite(ra) || rh < 0 || ra < 0) return null;
if (sh !== rh || sa !== ra) return null;
return q;
}
function bbQxGame(rec) {
var q = bbQxRec4(rec);
if (!q) return null;
var tot = q.map(function(x) {
return x[0] + x[1];
});
return {
rec: rec,
q: q,
tot: tot,
G: tot[0] + tot[1] + tot[2] + tot[3],
t: Number(rec.t) || 0
};
}
function bbQxCurrentCompetitionIdentity() {
try {
const root = typeof AppState !== "undefined" && AppState.context && AppState.context.data || null;
const league = root && (root.league || root.leagueKey) || String((document.getElementById("leagueSelect") || {}).value || "");
return typeof getCurrentCompetitionIdentity === "function" ? getCurrentCompetitionIdentity(league, root) : null;
} catch (_e) {
return null;
}
}
function bbQxSameComp(r, cur) {
if (!r) return false;
if (cur && typeof cur === "object") {
const id = cur.competitionId == null ? "" : String(cur.competitionId).trim();
const rid = r.competitionId ?? r.competitionID ?? r.competition_id ?? r.tournamentId ?? r.uniqueTournamentId ?? null;
const rt = bbCoerceSeasonType(r.sty ?? r.seasonType), ct = bbCoerceSeasonType(cur.seasonType);
const euroMatch = /^feed:incrowd-euro:([EU])$/.exec(id);
if (euroMatch) {
const code = euroMatch[1], season = String(r.feedSeasonCode || r.se || "").toUpperCase();
return (rid == null || String(rid).trim() === "") && String(r.src || "").toLowerCase() === "euroleague" && String(r.ns || "") === "euroleague|el_" + code && String(r.ut || "") === "el_" + code && r.feedScopeVerified === true && String(r.feedScopeProvider || "") === "incrowd-euro:" + code && String(r.feedCompetitionCode || "").toUpperCase() === code && String(r.feedScopeKey || "") === "incrowd-euro:" + code && new RegExp("^" + code + "\\d{4}$").test(season);
}
if (id === "kbl:domestic-regular") {
const category = String(r.sc || r.seasonCategory || "").toUpperCase();
return (rid == null || String(rid).trim() === "") && String(r.src || "").toLowerCase() === "kbl" && String(r.ns || "") === "kbl|korea_kbl" && String(r.ut || "") === "korea_kbl" && r.feedScopeVerified === true && String(r.feedScopeProvider || "") === "kbl-official-domestic-regular" && String(r.feedScopeKey || "") === "kbl:domestic-regular" && [ "R", "P", "PO", "PS" ].includes(category);
}
if (!id || rid == null || String(rid).trim() !== id) return false;
if (ct != null && rt != null && rt !== ct) return false;
return true;
}
if (cur == null) return false;
if (r.sty == null || r.sty === "") return false;
return Number(r.sty) === Number(cur);
}
