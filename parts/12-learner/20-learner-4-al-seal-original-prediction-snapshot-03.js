/* PART of index.html. Inside installBBAutonomousLearner, piece 4 of 26. */
function bbALFrozenSnapshotMarket(batch, market) {
const snap = batch && batch.originalPredictionSnapshot;
if (!snap || !bbALSnapshotHashValid(snap) || !Array.isArray(snap.markets)) return null;
const id = String(market && market.id || "");
let _ix = bbALSnapIndexMemo.get(snap);
if (!_ix || _ix.mk !== snap.markets || _ix.n !== snap.markets.length) {
_ix = {
mk: snap.markets,
n: snap.markets.length,
byId: new Map,
byKey: new Map
};
snap.markets.forEach(x => {
const xid = String(x && x.id || "");
if (xid && !_ix.byId.has(xid)) _ix.byId.set(xid, x);
const xk = String(x && x.marketKey || "").toLowerCase();
if (!_ix.byKey.has(xk)) _ix.byKey.set(xk, []);
_ix.byKey.get(xk).push(x);
});
bbALSnapIndexMemo.set(snap, _ix);
}
let row = id ? _ix.byId.get(id) || null : null;
if (!row && !id) {
const mk = String(market && market.marketKey || "").toLowerCase();
const same = _ix.byKey.get(mk) || [];
if (same.length === 1) row = same[0];
}
return row || null;
}
function bbALSealOriginalPredictionSnapshot(batch, allowCreate) {
if (!batch || typeof batch !== "object") return;
if (batch.originalPredictionSnapshot) {
batch.originalPredictionIntegrity = bbALSnapshotHashValid(batch.originalPredictionSnapshot) ? "VERIFIED" : "HASH_MISMATCH";
bbALFreezeDeep(batch.originalPredictionSnapshot);
return;
}
if (allowCreate !== true) {
batch.originalPredictionIntegrity = batch.originalPredictionIntegrity || "LEGACY_NO_IMMUTABLE_SNAPSHOT";
return;
}
const num = v => (typeof v === "number" || typeof v === "string" && v.trim() !== "") && Number.isFinite(Number(v)) ? Number(v) : null, chance = v => { const x = num(v); return x != null && x >= 0 && x <= 1 ? x : null; };
const all = Array.isArray(batch.markets) ? batch.markets : [];
if (!all.length || all.some(m => !m || typeof m !== "object")) {
batch.originalPredictionIntegrity = "INVALID_MARKETS";
return;
}
const markets = all.map(m => ({
id: String(m.id || ""),
marketKey: String(m.marketKey || ""),
line: num(m.line),
projection: num(m.projection),
baseProjection: num(m.baseProjection),
forecastErrorProjection: num(m.forecastErrorProjection),
forecastErrorProjectionScope: String(m.forecastErrorProjectionScope || "UNKNOWN"),
marketSettlementScope: String(m.marketSettlementScope || ""),
otAllowanceUsed: num(m.otAllowanceUsed),
edge: num(m.edge),
rawEdge: num(m.rawEdge),
appliedCorrection: num(m.appliedCorrection),
pick: String(m.pick || "NO PLAY"),
decision: String(m.decision || "NO PLAY"),
side: m.side || null,
winProbability: chance(m.winProbability),
winProbabilityRaw: chance(m.winProbabilityRaw),
pushProbability: chance(m.pushProbability),
modelVersion: String(m.modelVersion || batch.modelVersion || ""),
pipelineCompatId: String(m.pipelineCompatId || ""),
configFingerprint: String(m.configFingerprint || ""),
features: bbALSafeClone(m.features || {}, 0, {
nodes: 0,
maxNodes: 900
})
}));
const snapshot = {
schemaVersion: 1,
captureStage: !(Number(batch.eventDateMs) > 0) || !Number.isFinite(Number(batch.capturedAtMs)) || !(Number(batch.capturedAtMs) > 0) ? "CAPTURE_TIME_UNVERIFIED" : Number(batch.capturedAtMs) < Number(batch.eventDateMs) ? "FINAL_PREGAME_FORECAST_BEFORE_SETTLEMENT" : "IN_PLAY_OR_POST_START_CAPTURE_NOT_PREGAME",
forecastTiming: !(Number(batch.eventDateMs) > 0) || !Number.isFinite(Number(batch.capturedAtMs)) || !(Number(batch.capturedAtMs) > 0) ? "UNVERIFIED" : Number(batch.capturedAtMs) < Number(batch.eventDateMs) ? "PREGAME" : "IN_PLAY_OR_POST_START",
batchId: String(batch.id),
eventId: batch.eventId || null,
eventKey: String(batch.eventKey || ""),
eventDateMs: Number(batch.eventDateMs) || null,
capturedAtMs: Number(batch.capturedAtMs) || null,
competitionId: batch.competitionId || null,
competitionName: batch.competitionName || null,
seasonId: typeof bbALBatchSeasonId === "function" ? bbALBatchSeasonId(batch) || null : batch.seasonId || null,
league: String(batch.league || ""),
teamAName: String(batch.teamAName || ""),
teamBName: String(batch.teamBName || ""),
teamAId: String(batch.teamAId || ""),
teamBId: String(batch.teamBId || ""),
roleA: String(batch.roleA || "unknown"),
modelVersion: String(batch.modelVersion || ""),
markets: markets
};
snapshot.snapshotHash = bbALHash(bbALCanonicalJson(snapshot));
batch.originalPredictionSnapshot = snapshot;
batch.originalPredictionIntegrity = "VERIFIED";
bbALFreezeDeep(snapshot);
}
