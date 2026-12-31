/* PART of index.html. */
const BB_H2_MODEL_SAMPLE_SIZE = (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5);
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
