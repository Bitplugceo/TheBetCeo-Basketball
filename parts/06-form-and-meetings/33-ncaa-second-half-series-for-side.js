/* PART of index.html. */
const BB_H2_MODEL_SAMPLE_SIZE = (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10);
const BB_H2_DISPLAY_SAMPLE_SIZE = BB_H2_MODEL_SAMPLE_SIZE;
function bbH2ModelRows(rows) {
return Array.isArray(rows) ? rows.slice(0, BB_H2_MODEL_SAMPLE_SIZE) : [];
}
function bbH2ProjectionValues(rows, adjustedKey, rawKey) {
return bbH2ModelRows(rows).map(function(r) {
var one = function(v) { return bbStrictFinite(v) ? Number(v) : NaN; };
var adjusted = one(r && r[adjustedKey]);
var raw = one(r && r[rawKey]);
return Number.isFinite(adjusted) && adjusted >= 0 ? adjusted : raw;
}).filter(function(v) {
return Number.isFinite(v) && v >= 0;
});
}
function bbH2RawValues(rows, rawKey) {
return bbH2ModelRows(rows).map(function(r) {
return Number(r && r[rawKey]);
}).filter(function(v) {
return Number.isSafeInteger(v) && v >= 0;
});
}
function bbH2DisplayValues(values) {
return Array.isArray(values) ? values.slice(0, BB_H2_DISPLAY_SAMPLE_SIZE) : [];
}
function bbH2PersistModelHistory(root, side, rows) {
if (!root || typeof root !== "object" || !side) return 0;
if (!root[side] || typeof root[side] !== "object") root[side] = {};
if (!root[side].overall || typeof root[side].overall !== "object") root[side].overall = {};
var selected = bbH2ModelRows(rows).filter(r => r && typeof r === "object");
root[side].overall.h2RecentGameRows5 = selected.map(function(r) {
return {
eventId: String(r.id || r.eventId || ""),
id: String(r.id || r.eventId || ""),
timeMs: Number(r.time),
date: Number.isFinite(Number(r.time)) ? new Date(Number(r.time)).toISOString() : null,
isHome: r.isHome === true,
teamId: String(r.teamId || root[side].teamId || ""),
opponentId: String(r.opponentId || ""),
competitionId: String(r.competitionId || root[side].teamCompetitionId || ""),
seasonId: String(r.seasonId || root.fixtureMeta?.seasonId || root.seasonId || ""),
provider: String(r.provider || ""),
completed: r.completed === true,
regulationScoreVerified: r.regulationScoreVerified === true,
periodsVerified: r.periodsVerified === true,
scored: Number(r.scored),
allowed: Number(r.allowed),
modelScored: Number.isFinite(Number(r.modelScored)) ? Number(r.modelScored) : Number(r.scored),
modelAllowed: Number.isFinite(Number(r.modelAllowed)) ? Number(r.modelAllowed) : Number(r.allowed),
opponentAdjusted: r.opponentAdjusted === true
};
});
root[side].overall.h2RawScored5 = bbH2RawValues(selected, "scored");
root[side].overall.h2RawAllowed5 = bbH2RawValues(selected, "allowed");
root[side].overall.h2ModelScored5 = bbH2ProjectionValues(selected, "modelScored", "scored");
root[side].overall.h2ModelAllowed5 = bbH2ProjectionValues(selected, "modelAllowed", "allowed");
root[side].overall.h2ModelSampleCount = selected.length;
return selected.length;
}
function bbReadH2InputSeries(id) {
var el = typeof document !== "undefined" ? document.getElementById(id) : null;
if (!el || !String(el.value || "").trim()) return [];
var raw = String(el.value).split(",").map(function(x) {
return x.trim();
});
if (raw.length > BB_H2_DISPLAY_SAMPLE_SIZE || raw.some(function(x) {
return !x || !/^\d+$/.test(x) || !Number.isSafeInteger(Number(x)) || Number(x) < 0;
})) return [];
return raw.map(Number);
}
function bbWriteH2InputSeries(id, values) {
var el = typeof document !== "undefined" ? document.getElementById(id) : null;
if (!el) return false;
var rows = bbH2DisplayValues(values);
if (!rows.length) {
el.value = "";
return false;
}
var nums = rows.map(Number);
if (nums.some(function(x) {
return !Number.isSafeInteger(x) || x < 0;
})) {
el.value = "";
return false;
}
el.value = nums.join(",");
return true;
}
function bbClearSecondHalfInputSeries() {
if (typeof document === "undefined") return;
[ "a2HScored", "a2HAllowed", "b2HScored", "b2HAllowed" ].forEach(id => {
const el = document.getElementById(id);
if (el) el.value = "";
});
}
function bbH2InputsHaveText() {
if (typeof document === "undefined") return false;
for (var i = 0; i < arguments.length; i++) {
var el = document.getElementById(arguments[i]);
if (el && String(el.value || "").trim()) return true;
}
return false;
}
function bbH2Take(limit) {
const most = (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10);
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
function bbRecentSecondHalfSeries(teamKey, league, cutoffMs, limit = BB_H2_MODEL_SAMPLE_SIZE, contextData, forSide = "") {
const root = contextData || typeof AppState !== "undefined" && AppState.context && AppState.context.data || {};
const side = forSide || [ "A", "B" ].find(s => String(root[s]?.teamId || "") === String(teamKey)) || [ "A", "B" ].find(s => String(root[s]?.overall?.teamId || "") === String(teamKey));
if (!side || !Number.isFinite(cutoffMs)) return [];
const fixture = root.fixtureMeta || root.fixture || root.matchMeta || root.eventMeta || {}, overall = root[side]?.overall || {};
const competitionId = String(root[side]?.teamCompetitionId || fixture.competitionId || root.competitionId || "").trim() || bbP3ResolveCompetitionId(root, side);
const seasonId = String(fixture.seasonId || root.seasonId || overall.activeSeasonId || "").trim();
if (!competitionId) return [];
const rows = Array.isArray(overall.h2GameRows5) && overall.h2GameRows5.length ? overall.h2GameRows5 : overall.overallGameRows5 || [];
const take = bbH2Take(limit), seen = new Set, out = [];
rows.forEach(r => {
if (!bbH2RowFits(r, String(teamKey), competitionId, seasonId, league)) return;
const id = String(r.eventId || "").trim(), time = bbParseEventTimeMs(r.date || r.timeMs);
if (!id || seen.has(id) || !Number.isFinite(time) || time >= cutoffMs) return;
seen.add(id);
out.push({
id: id,
time: time,
scored: r.h2,
allowed: r.oh2,
modelScored: r.h2,
modelAllowed: r.oh2,
isHome: r.isHome === true,
provider: r.provider,
competitionId: competitionId,
seasonId: seasonId,
teamId: String(r.teamId),
opponentId: String(r.opponentId || ""),
completed: true,
regulationScoreVerified: true,
opponentAdjusted: false
});
});
out.sort((a, b) => b.time - a.time);
return out.slice(0, take);
}
