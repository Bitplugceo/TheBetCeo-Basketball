/* PART of index.html. */
function maybeReadH2HEnabled(kind, snapshotOverride = null) {
return true;
}
function summarizeFetchMetaForDebug() {
const out = {};
[ "A", "B" ].forEach(side => {
const sideMeta = AppState.fetchMeta[side] || {};
out[side] = {};
[ "ft", "h1" ].forEach(bucket => {
out[side][bucket] = {
source: String(sideMeta?.[bucket]?.source || "manual")
};
});
});
return out;
}
function summarizeFixtureMetaForDebug(meta = {}) {
return {
league: String(meta?.league || ""),
eventId: String(meta?.eventId || ""),
eventDate: String(meta?.eventDate || ""),
homeTeam: String(meta?.homeTeam || ""),
awayTeam: String(meta?.awayTeam || "")
};
}
function summarizeParsedForDebug(parsed = {}) {
const summary = {};
Object.keys(parsed || {}).slice(0, 40).forEach(key => {
const value = parsed[key];
if (Array.isArray(value)) {
summary[key] = {
type: "array",
count: value.length,
sample: value.slice(0, 3)
};
} else if (value && typeof value === "object") {
summary[key] = {
type: "object",
keys: Object.keys(value).slice(0, 8)
};
} else {
summary[key] = value;
}
});
return summary;
}
function summarizeCalcForDebug(calc = {}) {
return {
ftProj: Number(calc?.ftProj),
h1Proj: Number(calc?.h1Proj),
projAFT: Number(calc?.projAFT),
projBFT: Number(calc?.projBFT),
ftEdge: Number(calc?.ftEdge),
h1Edge: Number(calc?.h1Edge),
aEdge: Number(calc?.aEdge),
bEdge: Number(calc?.bEdge),
ftSampleTier: String(calc?.ftSampleTier || ""),
h1SampleTier: String(calc?.h1SampleTier || ""),
ftProjectionOnly: !!calc?.ftProjectionOnly,
h1ProjectionOnly: !!calc?.h1ProjectionOnly,
ftHasH2H: !!calc?.ftHasH2H,
h1HasH2H: !!calc?.h1HasH2H,
defensiveFloorFlag: !!calc?.defensiveFloorFlag,
blowoutGap: Number(calc?.blowoutGap),
volatilityBlock: !!calc?.volatilityBlock,
aS: Number(calc?.aS),
bS: Number(calc?.bS),
aS1: Number(calc?.aS1),
bS1: Number(calc?.bS1),
aS2: Number(calc?.aS2),
bS2: Number(calc?.bS2)
};
}
function summarizePickDecisionForDebug(name, pick, line, edge, confidence, note, trap = false) {
return {
name: name,
pick: pick,
line: Number(line),
edge: Number(edge),
confidence: confidence == null || confidence === "" || String(confidence).toUpperCase() === "NAN" ? "no-play" : bbNormalizeGradeLabel(confidence),
note: note ? String(note) : "",
trap: !!trap
};
}
function getEngineFetchLabel(url) {
try {
const u = new URL(String(url), window.location.href);
const params = new URLSearchParams(u.search);
for (const k of [ ...params.keys() ]) if (/token|api[-_]?key|password|passwd|pin|auth|secret|credential|signature|^key$|^user/i.test(k)) params.set(k, "redacted");
return `${u.pathname}${params.toString() ? "?" + params.toString() : ""}`;
} catch (err) {
return String(url || "").replace(/([?&][^=&]*(?:token|key|pass|pin|auth|secret|credential|signature|user)[^=&]*=)[^&#]*/gi, "$1redacted").slice(0, 160);
}
}
function getTrackerStateDebugScore(state) {
return getTrackerStateLocalScore(state || {});
}
