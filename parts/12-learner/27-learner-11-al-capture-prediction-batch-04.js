/* PART of index.html. Inside installBBAutonomousLearner, piece 11 of 26. */
};
const _captureShape = marketRows.map(m => [ m.marketKey, m.line, m.pick, m.edge, m.baseProjection ]).sort((a, b) => String(a[0]).localeCompare(String(b[0])));
const _captureFingerprint = bbALHash(bbALCanonicalJson({
eventKey: eventKey,
league: league,
modelVersion: captureModelVersion,
markets: _captureShape
}));
batch.captureFingerprint = _captureFingerprint;
batch.contentHash = bbALHash(bbALCanonicalJson({
eventKey: eventKey,
league: league,
capturedAtMs: capturedAtMs,
markets: _captureShape
}));
try {
if (window.bbOmega && window.bbOmega.onCapture) batch.omegaCtx = window.bbOmega.onCapture(batch, args);
} catch (_omE) {}
if (window.__bbShadowRun === true) {
batch.shadowSlate = true;
batch.shadowSlateRunId = String(window.__bbShadowSlateRunId || "");
}
/* Design: an answer that only says something was not read or not checked never takes the place of a real one */
if (_older && BBCompact.hasLine(_older) && !BBCompact.broken(_older) && (BBCompact.broken(batch) || !BBCompact.hasLine(batch))) {
window.__bbShadowKeptOlder = verifiedEventId;
g_bbAL.lastNotice = "The older prediction of this game stays: the new one could not be checked.";
return _older;
}
bbALSealOriginalPredictionSnapshot(batch, true);
if (!bbALAddBatch(batch)) {
g_bbAL.lastNotice = "Run not saved: the game has no date.";
return null;
}
g_bbAL.lastNotice = "Saved " + marketRows.length + " markets from " + (names.teamAName || "Team A") + " vs " + (names.teamBName || "Team B") + ", including NO PLAY decisions.";
bbALSaveMeta();
return batch;
} catch (e) {
g_bbAL.lastNotice = "Prediction capture warning: " + String(e && e.message || e);
try {
if (typeof engineDebug === "function") engineDebug("BBAL: prediction capture failed", {
error: String(e && e.message || e)
});
} catch (_e) {}
return null;
}
}
