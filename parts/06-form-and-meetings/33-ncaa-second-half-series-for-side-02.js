/* PART of index.html. */
function bbH2InputsHaveText() {
if (typeof document === "undefined") return false;
for (var i = 0; i < arguments.length; i++) {
var el = document.getElementById(arguments[i]);
if (el && String(el.value || "").trim()) return true;
}
return false;
}
function bbH2Take(limit) {
const most = (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5);
return Math.min(most, Number.isSafeInteger(limit) && limit > 0 ? limit : most);
}
function bbNCAASecondHalfSeriesForSide(side, contextData, cutoffMs, limit = BB_H2_MODEL_SAMPLE_SIZE) {
const root = contextData || (typeof AppState !== "undefined" ? AppState.context && AppState.context.data : null) || {};
const sideData = root && root[side] || {};
const overall = sideData.overall || {};
const teamId = String(sideData.teamId || "").trim();
const fixture = root.fixtureMeta || root.fixture || root.matchMeta || root.eventMeta || {};
const competitionId = String(sideData.teamCompetitionId || fixture.competitionId || root.competitionId || "").trim();
const seasonId = String(fixture.seasonId || root.seasonId || overall.activeSeasonId || "").trim();
const candidates = [ overall.h2GameRows5, overall.h2GameRows, overall.h2RecentGameRows5 ];
const rows = candidates.find(a => Array.isArray(a) && a.length) || [];
if (!teamId || !competitionId || !seasonId || !Number.isFinite(cutoffMs)) return [];
const seen = new Set, out = [];
rows.forEach(row => {
if (!row || row.completed !== true || String(row.teamId || "") !== teamId) return;
if (row.regulationScoreVerified !== true && row.periodsVerified !== true) return;
if (String(row.competitionId || "") !== competitionId || String(row.seasonId || "") !== seasonId) return;
if (String(row.provider || "").toLowerCase() !== "espn") return;
const id = String(row.eventId || row.id || "").trim();
if (!id || seen.has(id)) return;
const time = bbParseEventTimeMs(row.date || row.startDate || row.timestamp || row.timeMs);
if (!Number.isFinite(time) || time >= cutoffMs) return;
const h1 = Number(row.h1), oh1 = Number(row.oh1), ft = Number(row.regulationScore ?? row.myFT), oppFt = Number(row.opponentRegulationScore ?? row.oppFT);
let scored = Number(row.h2), allowed = Number(row.oh2);
if ((row.h2 == null || row.h2 === "") && Number.isSafeInteger(ft) && Number.isSafeInteger(h1)) scored = ft - h1;
if ((row.oh2 == null || row.oh2 === "") && Number.isSafeInteger(oppFt) && Number.isSafeInteger(oh1)) allowed = oppFt - oh1;
if (!Number.isSafeInteger(scored) || scored < 0 || !Number.isSafeInteger(allowed) || allowed < 0) return;
if (Number.isSafeInteger(ft) && Number.isSafeInteger(h1) && scored + h1 !== ft) return;
if (Number.isSafeInteger(oppFt) && Number.isSafeInteger(oh1) && allowed + oh1 !== oppFt) return;
seen.add(id);
out.push({
id: id,
time: time,
scored: scored,
allowed: allowed,
modelScored: scored,
modelAllowed: allowed,
isHome: row.isHome === true,
provider: String(row.provider || ""),
competitionId: String(row.competitionId || ""),
seasonId: String(row.seasonId || ""),
teamId: String(row.teamId || ""),
opponentId: String(row.opponentId || ""),
completed: true,
regulationScoreVerified: true,
opponentAdjusted: false
});
});
out.sort((a, b) => b.time - a.time);
return out.slice(0, bbH2Take(limit));
}
/* one rule for the games of the second half, used by the boxes and by the calculation */
function bbH2RowFits(r, teamId, compId, seasonId, league) {
if (!r || r.completed !== true || r.regulationScoreVerified !== true || !teamId || String(r.teamId || "") !== teamId) return false;
if (!Number.isSafeInteger(r.h2) || !Number.isSafeInteger(r.oh2) || r.h2 < 0 || r.oh2 < 0) return false;
let comp = String(r.competitionId || "").trim();
if (!comp) try {
comp = String((typeof bbPaceAuditCompetitionIdentity === "function" && bbPaceAuditCompetitionIdentity(r, league)) || "").trim();
} catch (_rc) {}
if (comp !== compId) return false;
const rs = String(r.seasonId || "").trim().toUpperCase(), fs = String(seasonId || "").trim().toUpperCase();
if (!rs || !fs || rs === fs) return true;
const a = /^([A-Z]+)(\d{4})$/.exec(rs), b = /^([A-Z]+)(\d{4})$/.exec(fs);
return !!(a && b && a[1] === b[1] && Math.abs(Number(a[2]) - Number(b[2])) === 1);
}
