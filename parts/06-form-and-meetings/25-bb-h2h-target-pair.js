/* PART of index.html. */
function bbH2HCleanId(v) {
if (v == null || typeof v === "object") return "";
const t = String(v).trim();
const l = t.toLowerCase();
return !t || l === "null" || l === "undefined" || l === "nan" ? "" : t;
}
function bbH2HExactTeamPair(row, targetTeamAId, targetTeamBId) {
var a = bbH2HCleanId(targetTeamAId), b = bbH2HCleanId(targetTeamBId);
var x = bbH2HCleanId(row && (row.teamAId || row.homeId)), y = bbH2HCleanId(row && (row.teamBId || row.awayId));
if (!a || !b || a === b || !x || !y || x === y) return false;
return x === a && y === b || x === b && y === a;
}
function bbH2HTargetPair(contextRoot) {
var activeLeague = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(document.getElementById("leagueSelect")?.value || (typeof bbLast5LeagueKey === "function" ? bbLast5LeagueKey() : "")) : String(document.getElementById("leagueSelect")?.value || "").toLowerCase();
if ((activeLeague === "ncaa" || activeLeague === "ncaaw") && typeof bbLast5H2HTeamIds === "function") {
var ncaaIds = bbLast5H2HTeamIds();
if (ncaaIds && ncaaIds.A && ncaaIds.B) {
return {
teamAId: String(ncaaIds.A),
teamBId: String(ncaaIds.B),
verified: true,
namespace: ncaaIds.namespace || ""
};
}
}
var root = contextRoot || {}, fm = root.fixtureMeta || root.fixture || root.matchMeta || {};
var current = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : {};
var a = bbH2HCleanId(root.teamAId || root.A && root.A.teamId || fm.teamAId || fm.team1Id);
var b = bbH2HCleanId(root.teamBId || root.B && root.B.teamId || fm.teamBId || fm.team2Id);
if (!a && !current.homeAwayReversedWarning) a = bbH2HCleanId(current.homeId);
if (!b && !current.homeAwayReversedWarning) b = bbH2HCleanId(current.awayId);
if (!a || !b) {
a = bbH2HCleanId(selectedTeamIds.A);
b = bbH2HCleanId(selectedTeamIds.B);
}
return {
teamAId: a,
teamBId: b,
verified: !!(a && b && a !== b)
};
}
/* is this meeting there already? The same two teams with the same score, less than twelve hours apart, in the same competition or one that is not known */
function bbH2HSeenTwin(seen, fp) {
if (!fp || seen.has(fp)) return !!fp;
const a = String(fp).split("|"), rest = a.slice(2).join("|");
if (a.length !== 6) return false;
for (const s of seen) { const b = String(s).split("|"); if (b.length === 6 && b.slice(2).join("|") === rest && Math.abs(Number(a[1]) - Number(b[1])) < 720 && (a[0] === b[0] || a[0] === "?" || b[0] === "?")) return true; }
return false;
}
function bbH2HCanonicalGameFingerprint(g) {
if (!g || typeof g !== "object") return "";
var comp = bbH2HCleanId(bbH2HEventCompetitionId(g) || g.competitionId), ts = bbParseEventTimeMs(g.date != null ? g.date : g.ts != null ? g.ts : g.timestamp);
var a = bbH2HCleanId(g.teamAId), b = bbH2HCleanId(g.teamBId);
var sa = bbFirstScore(g.scoreA, g.aFT, g.aFull, g.myFT);
var sb = bbFirstScore(g.scoreB, g.bFT, g.bFull, g.oppFT);
if (!Number.isFinite(ts) || !a || !b || a === b || !Number.isFinite(sa) || !Number.isFinite(sb) || sa < 0 || sb < 0) return "";
var sides = [ {
id: a,
score: sa
}, {
id: b,
score: sb
} ].sort(function(x, y) {
return x.id.localeCompare(y.id);
});
return [ comp || "?", Math.floor(ts / 6e4), sides[0].id, sides[0].score, sides[1].id, sides[1].score ].join("|");
}
function bbH2HEventCompetitionId(ev) {
if (!ev || typeof ev !== "object") return "";
try {
const sofaInfo = typeof ssSofaCompetitionInfo === "function" ? ssSofaCompetitionInfo(ev) : null;
if (sofaInfo && sofaInfo.id) return String(sofaInfo.id);
} catch (_sofaIdentity) {}
const t = ev.tournament && typeof ev.tournament === "object" ? ev.tournament : null;
const u = ev.uniqueTournament && typeof ev.uniqueTournament === "object" ? ev.uniqueTournament : null;
const cands = [ t && t.uniqueTournament && t.uniqueTournament.id, t && t.id, u && u.id, ev.uniqueTournamentId, ev.tournamentId, ev.competitionId, ev.competitionID, ev.competition_id ];
for (let i = 0; i < cands.length; i++) {
const c = bbH2HCleanId(cands[i]);
if (c) return c;
}
const ut = bbH2HCleanId(ev.utid);
return ut ? "sportradar:ut:" + ut : "";
}
function bbH2HSelectedCompetitionIds(league, contextRoot, feedIds) {
try {
const cur = getCurrentCompetitionIdentity(league, contextRoot || null);
const id = bbH2HCleanId(cur && cur.competitionId);
if (id) return [ id ];
} catch (_eSel) {}
const out = [];
(Array.isArray(feedIds) ? feedIds : []).forEach(function(x) {
const c = bbH2HCleanId(x);
if (c && out.indexOf(c) < 0) out.push(c);
});
return out;
}
function bbH2HVerifyEventCompetition(actualId, selectedIds) {
const a = bbH2HCleanId(actualId);
const sel = (Array.isArray(selectedIds) ? selectedIds : [ selectedIds ]).map(bbH2HCleanId).filter(Boolean);
return {
competitionId: a,
verified: !!a && sel.length > 0 && sel.indexOf(a) >= 0
};
}
