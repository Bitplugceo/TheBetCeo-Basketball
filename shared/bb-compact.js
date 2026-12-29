/* === BB-COMPACT-V1 BEGIN === */
/* Design: A phone keeps a small copy of each learner record; the full record stays on the worker. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(); else root.BBCompact = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var VERSION = 1, MIN_AGE_MS = 12 * 3600e3;
  var BATCH_DROP = { sourceSnapshots: 1, configSnapshot: 1, autoTrackedPicks: 1, modelInputs: 1, originalPredictionSnapshot: 1, markets: 1, omegaCtx: 1, reconstruction: 1, predictionIntegrity: 1, __ssUploadedSig: 1 };
  var FEATURE_KEEP = { omega: 1, isLock: 1, fullModel: 1, projectionOnly: 1, marginCheckMeta: 1, marginConsistencyBlocked: 1, marginConsistencyOverridden: 1, baseThreshold: 1,
    pace: 1, net: 1, ortg: 1, offensiveRating: 1, drtg: 1, defensiveRating: 1, featureValues: 1, noPlayReason: 1, restDaysA: 1, restDaysB: 1, startFinishA: 1, startFinishB: 1 };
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
  function ready(b, nowMs) {
    if (!b || typeof b !== "object" || b.compact || !b.id || !Array.isArray(b.markets) || !b.markets.length) return false;
    var ev = Number(b.eventDateMs), now = Number(nowMs) || Date.now();
    if (!(ev > 0) || now - ev < MIN_AGE_MS) return false;
    return b.markets.every(function (m) { return m && (m.result || m.settlementNote); });
  }
  function compact(b, hash, nowMs) {
    var out = lean(b, BATCH_DROP);
    out.compact = VERSION;
    out.markets = b.markets.map(function (m) { var x = lean(m, MARKET_DROP); if (!("line" in x)) x.line = null; x.features = features(m.features); return x; });
    /* Design: a small copy only says that saved inputs exist; the app asks for them when that game is opened, so a phone never loads them for hundreds of games */
    if (out.fastInputs) { if (out.fastInputs.verified === true && Number(b.eventDateMs) > (Number(nowMs) || Date.now())) out.readyInputs = Number(out.fastInputs.at) || 1; delete out.fastInputs; }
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
  /* Design: a NO PLAY that says nothing about the game, only that something was not read, not stored or not checked. Such an answer never takes the place of a real one,
     and the background run predicts the game again. */
  var FAULT = /store read-back|competition identity unverified|season identity unverified|verified L10 (state|evidence|record)|H2H_PROVIDER_INCOMPLETE|provider response was incomplete|lines? (was|were|is|are) not loaded|not read\b|could not be (read|loaded)|(fetch|request) failed|timed out|duplicate game IDs|SEASON_IDENTITY_UNKNOWN|full statistics unavailable/i;
  function technical(reason) { return FAULT.test(String(reason || "")); }
  function pickOf(m) { var p = String(m && m.pick || "").trim(); return /^(NO PLAY|—|-|NaN)?$/i.test(p) ? "" : p; }
  /* Design: records made before the owner's order of 22 Dec 2026 (no buffer) can hold a line up to three steps beside the bookmaker's main line. The record is never rewritten, and
     the learner judges it at its main line anyway; wherever the app shows or uses such a market, it is read as what it was on the main line: line, edge, chance, grade, or NO PLAY. */
  function offMain(m) { var f = m && m.features; return !!f && Number(f.bbBufSteps) > 0 && f.bbBufMidLine != null && isFinite(Number(f.bbBufMidLine)); }
  function phi(z) { var t = 1 / (1 + 0.2316419 * Math.abs(z)), q = Math.exp(-z * z / 2) / 2.5066282746 * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - q : q; }
  function phiAt(p) { var a = -8, b = 8; for (var i = 0; i < 60; i++) { var c = (a + b) / 2; if (phi(c) < p) a = c; else b = c; } return (a + b) / 2; }
  /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* everything that follows from the chance: the grade under each of its names and the chance of losing */
  function followsChance(o) {
    ["confidenceGrade", "finalConfidenceGrade", "confidenceDisplay", "grade"].forEach(function (k) { if (k in o) o[k] = o.confidence; });
    var p = o.pushProbability === 0 && o.winProbability != null ? o.winProbability : null;
    if ("lossProbability" in o) o.lossProbability = p === null ? null : Math.round((1 - p) * 1e4) / 1e4;
    if ("decisiveWinProbability" in o) o.decisiveWinProbability = p;
  }
  function onMain(m) {
    if (!offMain(m)) return m;
    var f = Object.assign({}, m.features), line = Number(f.bbBufMidLine), edge = f.bbBufMidEdge == null ? null : Number(f.bbBufMidEdge), was = Math.abs(Number(m.edge)), out = Object.assign({}, m), text = String(m.pick || ""), side = /OVER/i.test(text) ? "OVER" : "UNDER";
    var play = !!pickOf(m) && !!pickOf({ pick: f.bbBufMidPick }), p = m.winProbability == null ? NaN : Number(m.winProbability);
    ["bbBufMidLine", "bbBufMidEdge", "bbBufMidPick", "bbEvHonest", "bbEvOldWin"].forEach(function (k) { delete f[k]; }); f.bbBufSteps = 0;
    out.features = f; out.line = line; out.edge = edge; if (m.rawEdge != null && edge !== null) out.rawEdge = Number(m.rawEdge) + edge - Number(m.edge); delete out.sportyBook;
    if (!play) {
      f.isLock = false; out.pick = "NO PLAY"; out.decision = "NO PLAY"; out.winProbability = null; out.confidence = "UNRATED"; out.pushProbability = null; followsChance(out);
      if (pickOf(m)) out.reason = "edge " + (edge > 0 ? "+" : "") + (edge === null ? "?" : edge.toFixed(2)) + " pts below required at " + line;
      return out;
    }
    /* the spread of the game is the same at both lines: the chance falls with the points given back */
    if (p > 0 && p < 1 && edge !== null && was > 0) p = phi(phiAt(p) * Math.abs(edge) / was);
    /* LOCKED NOTE #1033: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    out.pick = side + " " + line; out.decision = "PLAY"; out.winProbability = isFinite(p) ? Math.round(p * 1e4) / 1e4 : null; out.pushProbability = Number(line) % 1 ? 0 : null; /* on a whole line it is not known here */ out.confidence = !isFinite(p) ? "UNRATED" : p >= 0.65 ? "A" : p >= 0.58 ? "B" : "C"; followsChance(out);
    return out;
  }
  function broken(b) { var ms = b && Array.isArray(b.markets) ? b.markets : []; return !ms.some(pickOf) && ms.some(function (m) { return technical(m && (m.reason || m.noPlayReason)); }); }
  function hasLine(b) { return (b && Array.isArray(b.markets) ? b.markets : []).some(function (m) { return !!m && m.line != null && m.line !== "" && isFinite(Number(m.line)); }); }
  /* one record in the few words the rule below needs */
  function light(b) {
    return { id: String(b.id || ""), eventId: String(b.eventId || ""), league: String(b.league || ""), homeTeam: String(b.homeTeam || ""), awayTeam: String(b.awayTeam || ""),
      eventDateMs: Number(b.eventDateMs) || 0, capturedAtMs: Number(b.capturedAtMs) || 0, rule: String(b.rule || ""), hasLine: hasLine(b), broken: broken(b), offMain: (b.markets || []).some(offMain) };
  }
  /* which of two records of one game counts: one with a line before one without, a real answer before one that only says something was not read, then the newer one */
  function better(a, b) { function worth(x) { return (x.hasLine ? 2 : 0) + (x.broken ? 0 : 1); } return worth(a) - worth(b) || a.capturedAtMs - b.capturedAtMs; }
  /* LOCKED NOTE #239: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* Design: the moment of the last fix that changes predictions. Every game still to start whose prediction is older is predicted once more, by the owner's order. After another
     such fix this time is set to the moment of that fix. RULE: the rule of shared/one-rule.js in Hard; a prediction made under another one is due too. */
  var rules = { FIXED_AT_MS: Date.UTC(2026, 11, 27, 22, 50), RULE: "meetings-form-1" };
  /* Design: when the background run predicts a game again that has a stored prediction. One made before the last fix: at once. An answer that only says something was not read or not checked: two hours later.
     One with a pick beside the bookmaker's main line: at once. One without a line: as soon as a line is there, else three hours later. A real one: when the bookmaker has moved its line by half a point (at the earliest after an hour), when it is three hours old, or when one of the
     teams has played since; at once when a player was ruled out or came back since (the list may be 20 minutes old when a prediction reads it, so one made just after counts too). Returns the reason, or "" when the stored one
     stands. x is a light record; seen = { line: a line is there now, moved: how far it moved since x was made, played: a team has played since, missing: when the absences last changed its numbers }, null = not known. */
  function again(x, nowMs, seen) {
    var H = 3600e3, now = Number(nowMs) || Date.now(), age = (now - (Number(x && x.capturedAtMs) || 0)) / H, left = (Number(x && x.eventDateMs) - now) / H;
    if (!(left > 0)) return "";
    if ((Number(x.capturedAtMs) || 0) < rules.FIXED_AT_MS && now >= rules.FIXED_AT_MS || x.rule !== rules.RULE) return "engine fixed";
    if (x.broken) return age >= 2 ? "not checked" : "";
    if (x.hasLine === false) return age >= (seen && seen.line ? 0.75 : 3) ? "no line" : "";
    if (x.offMain) return "main line";
    if (!seen) return age >= 3 ? "time is up" : "";
    /* LOCKED NOTE #259: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (Number(seen.missing) > Number(x.capturedAtMs) - 20 * 6e4) return "players out";
    /* a team that has played since: at once, its last ten games are other ones now */
/* LOCKED NOTE #2459: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    return seen.played ? "new result" : age >= 1 && Number(seen.moved) >= 0.5 ? "line moved" : age >= 3 ? "time is up" : "";
  }
  return Object.assign(rules, { VERSION: VERSION, MIN_AGE_MS: MIN_AGE_MS, ready: ready, compact: compact, mergeInto: mergeInto, technical: technical, pickOf: pickOf, offMain: offMain, onMain: onMain, broken: broken, hasLine: hasLine, light: light, better: better, again: again });
});
/* === BB-COMPACT-V1 END === */
