/* PART of index.html. Inside installBBAutonomousLearner, piece 11 of 26. */
function bbALCapturePredictionBatch(args) {
if (window.__bbViewRun === true) return null; /* a table that is only shown again (bbShowPredicted) */
try {
args = args || {};
const finalPicks = Array.isArray(args.finalPicks) ? args.finalPicks : [];
const meta = args.fixtureMeta || (typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : {}) || {};
const league = String(args.league || window.__lastRunLeague || document.getElementById("leagueSelect")?.value || "unknown");
const names = bbALReadInputNames(meta);
const roleA = function() {
try {
const r = typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "";
if (r === "home" || r === "away") return r;
} catch (_e) {}
if (bbALNormalizeName(names.teamAName) && bbALNormalizeName(names.teamAName) === bbALNormalizeName(meta.homeTeam)) return "home";
if (bbALNormalizeName(names.teamAName) && bbALNormalizeName(names.teamAName) === bbALNormalizeName(meta.awayTeam)) return "away";
return "unknown";
}();
const capturedAtMs = Date.now();
const captureModelVersion = typeof getCurrentModelVersion === "function" ? String(getCurrentModelVersion() || "legacy") : String(ENGINE_MODEL_VERSION || "legacy");
const capturePipelineCompatId = typeof getCurrentPipelineCompatId === "function" ? String(getCurrentPipelineCompatId() || "") : "";
const eventDateMs = bbALDateMs(meta.eventDate || meta.startTimestamp || meta.eventTimestamp);
const rawEventId = String(meta.eventId || "");
const verifiedEventId = rawEventId && !/^manual-/i.test(rawEventId) ? rawEventId : "";
const eventKey = verifiedEventId || bbALNormalizeName(league) + "|" + bbALNormalizeName(names.teamAName) + "|" + bbALNormalizeName(names.teamBName) + "|" + (eventDateMs ? new Date(eventDateMs).toISOString().slice(0, 10) : new Date(capturedAtMs).toISOString().slice(0, 10));
const identityWarning = !!meta.homeAwayReversedWarning;
const finalLines = bbALSafeClone(args.finalLines || {}, 0, {
nodes: 0,
maxNodes: 1800
}) || {};
const _captureRound = v => {
const n = bbALNum(v);
return n == null ? null : Math.round(n * 1e4) / 1e4;
};
const _captureMarkets = finalPicks.filter(p => p && typeof p === "object").map(p => {
const rawKey = String(p.marketKey || "unknown").toLowerCase();
const marketKey = bbALLegacyMarketKey(rawKey);
const rawLine = p.displayLineUsed != null && p.displayLineUsed !== "" ? p.displayLineUsed : p.line != null ? p.line : finalLines[rawKey] != null ? finalLines[rawKey] : finalLines[marketKey];
return {
marketKey: marketKey,
line: _captureRound(rawLine),
pick: String(p.pick || p.displayPick || "NO PLAY").trim().toUpperCase(),
projection: _captureRound((marketKey === "winner" || marketKey === "handicap") && p.marginProjection != null ? p.marginProjection : p.proj != null ? p.proj : p.projection != null ? p.projection : p.expectedPoints),
edge: _captureRound(p.edge != null ? p.edge : p.rawEdge),
winProbability: _captureRound(p.winProbability),
pushProbability: _captureRound(p.pushProbability),
forecastErrorProjection: _captureRound(p.forecastErrorProjection),
forecastErrorProjectionScope: String(p.forecastErrorProjectionScope || p.simulationProjectionScope || "UNKNOWN"),
confidence: String(p.confidence || p.confidenceGrade || p.confidenceDisplay || "UNRATED"),
modelVersion: String(p.modelVersion || captureModelVersion),
configFingerprint: String(p.configFingerprint || "")
};
}).filter(m => !(m.line == null && (m.pick === "NO PLAY" || m.pick === "NAN") && m.projection == null)).sort((a, b) => String(a.marketKey).localeCompare(String(b.marketKey)) || bbALCanonicalJson(a).localeCompare(bbALCanonicalJson(b)));
const captureIdentity = bbALCanonicalJson({
competitionId: String(meta.competitionId || meta.tournamentId || ""),
event: String(verifiedEventId || eventKey),
eventDateMs: eventDateMs || null,
teamA: bbALNormalizeName(names.teamAName),
teamB: bbALNormalizeName(names.teamBName),
roleA: String(roleA),
league: bbALNormalizeName(league),
modelVersion: String(captureModelVersion),
markets: _captureMarkets
});
const _older = bbALShadowPrior(verifiedEventId, capturedAtMs);
const runId = _older ? String(_older.id) : "BBAL-" + bbALHash(captureIdentity) + "-" + bbALHash("BBAL-CAPTURE-V2|" + captureIdentity);
const _existingCapture = _older ? null : (Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).find(prior => prior && String(prior.id || "") === runId);
if (_existingCapture) {
g_bbAL.lastNotice = "Identical forecast capture retry ignored; the original event-market batch and sealed snapshot were preserved.";
return _existingCapture;
}
const diagnostics = bbALSafeClone(args.diagnostics || {}, 0, {
nodes: 0,
maxNodes: 2500
}) || {};
const marketRows = finalPicks.map((p, index) => {
if (!p || typeof p !== "object") return null;
const rawMarketKey = String(p.marketKey || "unknown").toLowerCase();
const mk = bbALLegacyMarketKey(rawMarketKey);
const lineRaw = p.displayLineUsed != null && p.displayLineUsed !== "" ? p.displayLineUsed : p.line != null ? p.line : finalLines[rawMarketKey] != null ? finalLines[rawMarketKey] : finalLines[mk];
const line = bbALNum(lineRaw);
const projection = bbALNum((mk === "winner" || mk === "handicap") && p.marginProjection != null ? p.marginProjection : p.proj != null ? p.proj : p.projection != null ? p.projection : p.expectedPoints);
const rawProjection = bbALNum(p.bbALRawProjection != null ? p.bbALRawProjection : projection);
const edge = bbALNum(p.edge != null ? p.edge : p.rawEdge);
const pick = String(p.pick || p.displayPick || "NO PLAY").trim() || "NO PLAY";
const side = bbALInferSide(Object.assign({}, p, {
marketKey: mk
}), names.teamAName, names.teamBName, roleA);
const baseThreshold = function() {
try {
if (bbALOriginalGetLeagueEdgePointThreshold) {
const v = bbALOriginalGetLeagueEdgePointThreshold(league, mk);
return bbALNum(v);
}
} catch (_e) {}
return bbALNum(p.baseThreshold != null ? p.baseThreshold : p.effectiveThreshold);
}();
const multiplier = 1; /* the threshold served to a pick is never multiplied (see getLeagueEdgePointThreshold below) */
const thresholdUsed = bbALNum(p.effectiveThreshold != null ? p.effectiveThreshold : p.baseThreshold);
const thresholdAddon = Number(p.bbEvThreshold) > 0 ? 0 : baseThreshold != null && thresholdUsed != null ? thresholdUsed - baseThreshold * multiplier : 0;
const reason = bbALReason(p);
