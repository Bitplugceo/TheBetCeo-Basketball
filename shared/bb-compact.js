/* === BB-COMPACT-V1 BEGIN === */
/* BB-COMPACT-V1 (owner order 21 Dec 2026: the app must stop crashing and stop using so much data).
   A finished learner record weighs about 50 KB and there are thousands of them. The full record stays in the vault; a
   phone keeps this small copy, with every value the page's maths reads and nothing else. Prices are not kept.
   A copy is marked compact:1 and never replaces the full record in the vault (the worker only takes new results from it). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(); else root.BBCompact = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var VERSION = 1, MIN_AGE_MS = 12 * 3600e3;
  var BATCH_DROP = { sourceSnapshots: 1, configSnapshot: 1, autoTrackedPicks: 1, modelInputs: 1, originalPredictionSnapshot: 1, markets: 1, omegaCtx: 1, reconstruction: 1, predictionIntegrity: 1, __ssUploadedSig: 1 };
  var FEATURE_KEEP = { omega: 1, isLock: 1, fullModel: 1, projectionOnly: 1, marginCheckMeta: 1, marginConsistencyBlocked: 1, marginConsistencyOverridden: 1, baseThreshold: 1,
    pace: 1, net: 1, ortg: 1, offensiveRating: 1, drtg: 1, defensiveRating: 1, featureValues: 1, noPlayReason: 1 };
  var MARKET_DROP = { features: 1, odds: 1, oppositeOdds: 1, expectedValuePerUnit: 1, betValueStatus: 1, priceSource: 1, priceFetchedAt: 1, priceEventId: 1, priceMarketKey: 1, priceLine: 1, priceIntegrityStatus: 1,
    priceFixtureVerified: 1, priceFixtureIdentity: 1, settleBlockReason: 1, settleBlockAt: 1, settleBlockCount: 1 };
  var FROZEN_KEEP = ["id", "marketKey", "line", "projection", "baseProjection", "forecastErrorProjection", "forecastErrorProjectionScope", "marketSettlementScope", "otAllowanceUsed", "edge", "rawEdge",
    "appliedCorrection", "pick", "decision", "side", "winProbability", "winProbabilityRaw", "pushProbability", "modelVersion", "pipelineCompatId", "configFingerprint"];
  function features(f) {
    if (!f || typeof f !== "object") return {};
    var out = {};
    Object.keys(f).forEach(function (k) { if (f[k] != null && f[k] !== "" && (FEATURE_KEEP[k] || /^bb(Ev|Adv|Buf|Br)/.test(k))) out[k] = f[k]; });
    var d = f.diagnostics;
    if (d && typeof d === "object") {
      var dk = {};
      ["pace", "pacePer48", "expectedPace", "recentPacePer48", "net", "netRating", "netA", "netB", "ortg", "offensiveRating", "ortgA", "teamAOrtg", "ortgB", "teamBOrtg", "drtg", "defensiveRating", "drtgA", "teamADrtg", "drtgB", "teamBDrtg", "advancedStats"].forEach(function (k) { if (d[k] != null) dk[k] = d[k]; });
      if (Object.keys(dk).length) out.diagnostics = dk;
    }
    return out;
  }
  function lean(o, drop) { var out = {}; Object.keys(o).forEach(function (k) { if (o[k] != null && o[k] !== "" && !drop[k]) out[k] = o[k]; }); return out; }
  /* finished for good: played at least 12 h ago and every market has a result or a closing note */
  function ready(b, nowMs) {
    if (!b || typeof b !== "object" || b.compact || !b.id || !Array.isArray(b.markets) || !b.markets.length) return false;
    var ev = Number(b.eventDateMs), now = Number(nowMs) || Date.now();
    if (!(ev > 0) || now - ev < MIN_AGE_MS) return false;
    return b.markets.every(function (m) { return m && (m.result || m.settlementNote); });
  }
  /* hash(obj) must be the page's own snapshot hash; without it the small snapshot is marked for hashing on arrival */
  function compact(b, hash, nowMs) {
    var out = lean(b, BATCH_DROP);
    out.compact = VERSION;
    out.markets = b.markets.map(function (m) { var x = lean(m, MARKET_DROP); if (!("line" in x)) x.line = null; x.features = features(m.features); return x; });
    /* saved stats are kept only while the game can still be predicted */
    if (out.fastInputs && !(Number(b.eventDateMs) > (Number(nowMs) || Date.now()))) delete out.fastInputs;
    var oc = b.omegaCtx;
    if (oc && typeof oc === "object") out.omegaCtx = oc;
    else {
      var vi = b.sourceSnapshots && b.sourceSnapshots.visibleModelInputs;
      if (Array.isArray(vi)) out.sourceSnapshots = { visibleModelInputs: vi.filter(function (x) { return x && x.id && x.value != null && x.value !== ""; }).map(function (x) { return { id: x.id, value: x.value }; }) };
    }
    var s = b.originalPredictionSnapshot;
    if (s && typeof s === "object" && Array.isArray(s.markets)) {
      var snap = {};
      Object.keys(s).forEach(function (k) { if (k !== "markets" && k !== "snapshotHash") snap[k] = s[k]; });
      snap.fullHash = String(s.snapshotHash || "");
      snap.markets = s.markets.map(function (m) { var x = {}; FROZEN_KEEP.forEach(function (k) { if (m[k] !== undefined) x[k] = m[k]; }); var f = features(m.features); ["configFingerprint", "bbALModelVersion", "bbP10RawProjection"].forEach(function (k) { if (m.features && m.features[k] != null) f[k] = m.features[k]; }); if (Object.keys(f).length) x.features = f; return x; });
      if (typeof hash === "function") snap.snapshotHash = hash(snap);
      out.originalPredictionSnapshot = snap;
    }
    return out;
  }
  /* what a phone may change in the stored full record: results a market did not have yet */
  var RESULT_FIELDS = ["result", "actualValue", "actualMargin", "actualValueRegulation", "overtimePlayed", "settledAt", "settlementNote", "settleSource", "settleSourceKey", "forecastErrorFinalVerified", "forecastErrorFinalSource", "scopeResolvedBy"];
  function mergeInto(full, small) {
    if (!full || !small || !Array.isArray(full.markets) || !Array.isArray(small.markets)) return 0;
    var by = {}, n = 0;
    small.markets.forEach(function (m) { if (m && m.id) by[String(m.id)] = m; });
    full.markets.forEach(function (m) {
      var x = m && by[String(m.id || "")];
      if (!x || m.result || !(x.result || x.settlementNote && !m.settlementNote)) return;
      RESULT_FIELDS.forEach(function (k) { if (x[k] != null) m[k] = x[k]; });
      n++;
    });
    return n;
  }
  return { VERSION: VERSION, MIN_AGE_MS: MIN_AGE_MS, ready: ready, compact: compact, mergeInto: mergeInto };
});
/* === BB-COMPACT-V1 END === */
