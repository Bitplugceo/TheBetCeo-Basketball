/* PART of index.html. */
(function bbEvidencePromotionInstall() {
"use strict";
/* Design: This is the only place a proven setting changes a live pick. */
var KEY = "BB_EVIDENCE_PROMOTIONS_V1", KILL = "BB_EVIDENCE_PROMOTIONS_OFF", PULL_EVERY_MS = 10 * 60 * 1000;
var MAX_ABS_CORRECTION = 12;
var SID = (function () {
  var out = {};
  function add(mk, p, h2) { out[mk] = { aS: "a" + p + "Scored", aA: "a" + p + "Allowed", bS: "b" + p + "Scored", bA: "b" + p + "Allowed", aH: h2 ? "a" + h2 : null, bH: h2 ? "b" + h2 : null }; }
  add("ft", "FT", "FTH2H"); add("h1", "1H", "1HH2H"); add("h2", "2H", "2HH2H");
  [1, 2, 3, 4].forEach(function (q) { add("q" + q, "Q" + q, "Q" + q + "H2H"); });
  add("team_a", "FT", null); add("team_b", "FT", null);
  add("h1_team_a", "1H", null); add("h1_team_b", "1H", null);
  add("q1_team_a", "Q1", null); add("q1_team_b", "Q1", null);
  return out;
})();
var st = { registry: null, fetchedAtMs: 0, lastError: null, lastApplied: [] };
try { var saved = JSON.parse(localStorage.getItem(KEY) || "null"); if (saved && saved.registry && saved.registry.entries) { st.registry = saved.registry; st.fetchedAtMs = Number(saved.fetchedAtMs) || 0; } } catch (_e) {}
function E() { return window.BBEvidence || null; }
function lower(v) { return String(v == null ? "" : v).trim().toLowerCase(); }
function killed() { try { return localStorage.getItem(KILL) === "1"; } catch (_e) { return false; } }
/* the proven settings rest: switched off here, by the server, or not heard of for two days */
function resting() { var at = Number(st.fetchedAtMs) || 0; return killed() || !!st.registry && (st.registry.killed === true || Date.now() - at >= 48 * 36e5); }
function parseSeries(str) { if (!String(str || "").split(/[\s,;]+/).filter(Boolean).every(function (v) { return /^\d+$/.test(v) && Number(v) <= 300; })) return []; return String(str || "").split(/[\s,;]+/).filter(Boolean).map(Number).filter(function (v) { return isFinite(v) && v >= 0; }).slice(0, 5); }
function seriesFor(mk) {
  var ids = SID[mk];
  if (!ids || typeof document === "undefined") return null;
  var s = {};
  Object.keys(ids).forEach(function (k) { var el = ids[k] ? document.getElementById(ids[k]) : null; s[k] = parseSeries(el ? el.value : ""); });
  return ["aS", "aA", "bS", "bA"].every(function (k) { return s[k].length >= 3; }) ? s : null;
}
function eventKey(league, meta) {
  var m = meta && typeof meta === "object" ? meta : {};
  var f = m.fixtureMeta || m;
  var root = (typeof AppState !== "undefined" && AppState.context && AppState.context.data) || {};
  var fm = root.fixtureMeta || {};
  var id = f.eventId || f.id || fm.eventId || fm.id;
  if (id) return lower(league) + "|" + String(id);
  var a = lower(document.getElementById("teamAName") && document.getElementById("teamAName").value), b = lower(document.getElementById("teamBName") && document.getElementById("teamBName").value);
  var d = String(f.eventDate || f.date || fm.eventDate || fm.date || "").slice(0, 10);
  return lower(league) + "|" + a + "|" + b + "|" + d;
}
function isPlay(p) { var k = String(p && (p.pick || p.displayPick) || "NO PLAY").toUpperCase(); return k !== "NO PLAY" && k !== "NAN" && k !== ""; }
function simFinal(p) { return !!(p && (p.fullMarketSimulation || p.simulationProbability != null || Number(p.simulationN) > 0 && p.simulationDistribution)); }

function preSimAdvanced(cands, league, meta) {
  var out = window.__bbEvPreSimulationAdv = Object.create(null);
  if (!Array.isArray(cands)) return 0;
  var ev = E(), lg = lower(league), ek = eventKey(lg, meta), n = 0;
  cands.forEach(function (o) {
    if (!o || typeof o !== "object") return;
    var mk = lower(o.marketKey), adv = Number(o.bbAdvProjection);
    if (o.bbAdvWhy && !(isFinite(adv) && adv > 0)) { out[mk] = { why: String(o.bbAdvWhy) }; return; }
if (!(isFinite(adv) && adv > 0) || !(Number(o.proj) > 0) || !isFinite(Number(o.proj))) return;
    var base = Number(o.proj) + (isFinite(Number(o.bbP10Correction)) ? Number(o.bbP10Correction) : 0) + (isFinite(Number(o.bbEvCorrection)) ? Number(o.bbEvCorrection) : 0);
    var rec = { projection: adv, base: Math.round(base * 1000) / 1000, w: 0, arm: null, correction: 0, key: null, state: null, explanation: "" };
    var la = !resting() && st.registry && ev ? ev.livePromotionFor(st.registry, lg, mk, ek, "advanced") : null;
    if (la && la.value != null && isFinite(Number(la.value)) && Number(la.value) > 0) {
      var w = Math.min(1, Number(la.value)), d = Math.max(-MAX_ABS_CORRECTION, Math.min(MAX_ABS_CORRECTION, w * (adv - base)));
      rec.w = w; rec.arm = la.arm; rec.key = la.entry.key; rec.state = la.entry.state; rec.explanation = la.entry.explanation || "";
      rec.correction = Math.round(d * 1000) / 1000;
      o.bbAdvCorrection = rec.correction;
      n++;
    } else if (la) { rec.arm = la.arm; rec.key = la.entry.key; rec.state = la.entry.state; }
    out[mk] = rec;
  });
  return n;
}
function preSim(cands, league, meta) {
  window.__bbEvPreSimulationApplied = Object.create(null);
  var nProj = preSimProjection(cands, league, meta);
  var nAdv = 0;
  try { nAdv = preSimAdvanced(cands, league, meta); } catch (_e) { window.__bbEvPreSimulationAdv = Object.create(null); }
  return nProj + nAdv;
}
function preSimProjection(cands, league, meta) {
  if (resting() || !st.registry || !E() || !Array.isArray(cands)) return 0;
  var ev = E(), lg = lower(league), ek = eventKey(lg, meta), n = 0;
  var game = { form: window.__bbEvRunForm || null, series: { ft: seriesFor("ft"), h1: seriesFor("h1"), h2: seriesFor("h2") } };
  cands.forEach(function (o) {
    if (!o || typeof o !== "object") return;
    var mk = lower(o.marketKey);
    if (ev.TOTAL_MARKETS.indexOf(mk) < 0) return;
    var lp = ev.livePromotionFor(st.registry, lg, mk, ek, "projection");
    if (!lp || !lp.cfg) return;
    var s = seriesFor(mk);
    var rec = { key: lp.entry.key, scope: lp.entry.scope, state: lp.entry.state, arm: lp.arm, cfg: lp.cfg, version: lp.version || null, fingerprint: lp.fingerprint || null, explanation: lp.entry.explanation || "", correction: 0, status: "APPLIED" };
    if (!s) { rec.status = "INPUT_SERIES_UNAVAILABLE"; window.__bbEvPreSimulationApplied[mk] = rec; return; }
    var d = ev.settingShift(game, s, mk, lp.cfg, Number(o.proj));
    if (!isFinite(d)) { rec.status = "REPLICA_UNAVAILABLE"; window.__bbEvPreSimulationApplied[mk] = rec; return; }
    rec.correction = d;
    o.bbEvCorrection = rec.correction;
    window.__bbEvPreSimulationApplied[mk] = rec;
    n++;
  });
  return n;
}

/* Design: the better number of the open game, asked for before the simulation. own: the last-five numbers by market. It is worked out in shadow too and kept with the picks; it moves the game only when
   the switch "ratings" is on for the league. The switch of the whole game is the one of the full-game total. */
function better(own, league, meta, away) {
  window.__bbBetterNow = null; var ev = E(), sw = window.engineSwitches, lg = lower(league), word = sw ? sw.get("ratings", lg, "ft") : "off"; if (killed() || !ev || !ev.betterShifts || !window.bbTeamRatings) return null;
  var rate = window.bbTeamRatings.find(league, meta); if (rate && away) { /* who is missing tonight counts in both numbers, whole */ var T = away[0] + away[1], D = away[0] - away[1], and = function (v, x) { return isFinite(v) && v !== null ? v + x : v; }; rate = Object.assign({}, rate, { t: and(rate.t, T), d: and(rate.d, D), f: and(rate.f, T / 2), m: and(rate.m, D / 2) }); }
  var shifts = ev.betterShifts(rate, own); if (["ft", "team_a", "team_b", "handicap"].some(function (k) { return !isFinite(shifts[k]); })) return null;
  if (isFinite(shifts.h1)) shifts.h2 = Math.round((shifts.ft - shifts.h1) * 1000) / 1000; /* the halves make the whole game */ shifts.hq = shifts.lq = Math.round(shifts.ft / 4 * 1000) / 1000; shifts.w_ou = shifts.ft; return window.__bbBetterNow = { on: word === "on", shifts: shifts, numbers: ev.ratedNumbers(rate), games: rate.n };
}
function postSim(picks, league, meta) {
  if (!Array.isArray(picks) || !picks.length) return 0;
  var pre = window.__bbEvPreSimulationApplied || {};
  var ev = E(), lg = lower(league), ek = eventKey(lg, meta), touched = [];
  var preAdv = window.__bbEvPreSimulationAdv || {};
  picks.forEach(function (p) {
    if (!p || typeof p !== "object") return;
    var mk = lower(p.marketKey), rec = pre[mk], ra = preAdv[mk];
    if (ev) p.bbEvFormula = ev.FORMULA_ID;
    if (ra && ra.why) p.bbAdvWhy = ra.why;
    else if (ra) {
      p.bbAdvProjection = ra.projection; p.bbAdvBase = ra.base; p.bbAdvCorrection = ra.correction; p.bbAdvW = ra.w;
      if (ra.arm) p.bbAdvArm = ra.arm;
      if (ra.correction && Math.abs(ra.correction) >= 0.05) {
        p.advancedStatsPromotion = { key: ra.key, state: ra.state, arm: ra.arm, w: ra.w, correction: ra.correction, explanation: ra.explanation };
        touched.push(mk + ":adv" + ra.correction);
      }
    }
    if (rec) {
      p.bbEvLiveCfg = JSON.stringify(rec.cfg);
      p.bbEvArm = rec.arm;
      p.bbEvCorrection = rec.correction;
      p.bbEvVersion = (ev && ev.VERSION || "") + "|projection|" + rec.arm + "|v" + (rec.version == null ? "0" : rec.version) + "|" + (rec.fingerprint || "default");
      p.evidencePromotion = { kind: "projection", key: rec.key, scope: rec.scope, state: rec.state, arm: rec.arm, cfg: rec.cfg, correction: rec.correction, status: rec.status, explanation: rec.explanation };
      if (rec.status === "APPLIED" && Math.abs(rec.correction) >= 0.05) {
        p.note = (p.note ? String(p.note) + " · " : "") + "Evidence-promoted setting (" + rec.state + (rec.state === "CANARY" ? ", " + rec.arm + " arm" : "") + "): projection " + (rec.correction > 0 ? "+" : "") + rec.correction.toFixed(2) + ". " + rec.explanation;
        touched.push(mk + ":" + rec.correction);
      }
    }
    if (resting() || !st.registry || !ev) return;
    var lt = ev.livePromotionFor(st.registry, lg, mk === "w_ou" ? "ft" : mk, ek, "threshold");
    if ((!lt || lt.value == null || !isFinite(Number(lt.value))) && ev.MULT_GRID) {
      var lm = ev.livePromotionFor(st.registry, lg, mk === "w_ou" ? "ft" : mk, ek, "thrmult");
      if (lm && lm.value != null && isFinite(Number(lm.value)) && Number(lm.value) > 0) {
        var base = NaN;
        try { base = typeof window.getLeagueEdgePointThreshold === "function" ? Number(window.getLeagueEdgePointThreshold(league, mk === "w_ou" ? "ft" : mk)) : NaN; } catch (_b) {}
        if (base > 0) lt = { entry: lm.entry, arm: lm.arm, value: Math.round(base * Number(lm.value) * 100) / 100, version: lm.version || null, fingerprint: lm.fingerprint || null };
      }
    }
    if (!lt || lt.value == null || !isFinite(Number(lt.value)) || Number(lt.value) < 0) return;
    var bufMoved = Number(p.bbBufSteps) > 0 && isFinite(Number(p.bbBufMidEdge));
    var thr = Number(lt.value), edge = bufMoved ? Number(p.bbBufMidEdge) : Number(p.edge), line = Number(p.line);
    p.bbEvThreshold = thr;
    p.effectiveThreshold = thr;
    if (!p.bbEvVersion) p.bbEvVersion = (ev.VERSION || "") + "|threshold|" + lt.arm + "|v" + (lt.version == null ? "0" : lt.version) + "|" + (lt.fingerprint || "default");
    p.bbEvArm = p.bbEvArm || lt.arm;
    p.evidenceThreshold = { key: lt.entry.key, state: lt.entry.state, arm: lt.arm, value: thr, explanation: lt.entry.explanation || "" };
    if (!isFinite(edge) || edge === 0 && !isPlay(p)) return;
    if (isPlay(p) && Math.abs(edge) < thr) {
      p.blockedPick = p.blockedPick || p.pick;
      p.pick = "NO PLAY"; p.displayPick = "NO PLAY"; p.bufferedPickText = "NO PLAY";
      p.noPlayReason = "Evidence-promoted edge threshold " + thr + " pts (" + lt.entry.state + (lt.entry.state === "CANARY" ? ", " + lt.arm + " arm" : "") + "): edge " + Math.abs(edge).toFixed(2) + " did not clear it. " + (lt.entry.explanation || "");
      p.predictionText = "NO PLAY"; p.whyPick = p.noPlayReason; p.isLock = false; p.lockRestricted = true; p.status = "NO PLAY"; p.noPlay = true; p.note = null; p.intelligenceNote = null; p.reconNote = null;
      if (typeof bbSetFinalConfidenceGrade === "function") bbSetFinalConfidenceGrade(p, null);
      touched.push(mk + ":blocked@" + thr);
    } else if (!isPlay(p) && mk !== "w_ou" && (!simFinal(p) || mk === "handicap") && isFinite(line) && Math.abs(edge) >= thr && typeof bbALCanReviveNoPlay === "function" && bbALCanReviveNoPlay(p) && !(p.marketIntegrity && p.marketIntegrity.status === "BLOCKED") && typeof bbALBuildPickForEdge === "function") {
      var roleA = "unknown";
      try { roleA = typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "unknown"; } catch (_r) {}
      var np = bbALBuildPickForEdge(p, edge, roleA);
      if (!np || /NO PLAY/i.test(np)) return;
      if (/^(OVER|UNDER)$/.test(np)) np += " " + line;
      var tried = bbBufferSimTrial(mk === "handicap" ? Object.assign({}, p, { side: edge > 0 ? "home" : "away" }) : p, np);
      if (tried === false) return;
      if (mk === "handicap") p.side = edge > 0 ? "home" : "away";
      if (tried) BB_BUFFER_SIM_FIELDS.forEach(function (k) { if (tried[k] === undefined) delete p[k]; else p[k] = tried[k]; });
      p.pick = np; p.displayPick = np; p.bufferedPickText = np; p.note = null;
      p.noPlayReason = "Evidence-promoted edge threshold " + thr + " pts cleared (" + lt.entry.state + "); every other safety gate still applies. " + (lt.entry.explanation || "");
      if (tried) {
        p.confidenceFinalized = false;
        bbSetFinalConfidenceGrade(p, resolveConfidenceGradeFromWinProbability(bbConditionalWinProbability(Number(p.winProbability), p.pushProbability), lg, mk));
      } else try { if (typeof bbALRecalcProbability === "function") bbALRecalcProbability(p, league); } catch (_pr) {}
      try { if (mk !== "handicap") delete p.bbBufV; bbApplyMainLines([p], league); } catch (_ml) {}
      touched.push(mk + ":revived@" + thr);
    }
  });
  try { betterMarks(picks, lg); } catch (_m) {}
  try { honestPass(picks, lg, ev); } catch (_h) {}
  try { centrePass(picks, lg, ev); } catch (_c) {}
  try { window.__bbEvRunRate = window.bbTeamRatings ? window.bbTeamRatings.find(league, meta) : null; } catch (_r) {}
  st.lastApplied = touched;
  return touched.length;
}
/* the pick is played on this chance from now on; the old one is kept beside it */
function takeChance(p, c, lg, mk, version) {
  var fin = function (v) { return v !== null && v !== undefined && v !== "" && isFinite(Number(v)); }, r4 = function (v) { return Math.round(v * 1e4) / 1e4; };
  var push0 = fin(p.pushProbability) ? Number(p.pushProbability) : 0, sim = p.fullMarketSimulation;
  if (!fin(p.bbEvOldWin)) p.bbEvOldWin = r4(push0 < 1 ? Math.min(1, Number(p.winProbability) / (1 - push0)) : Number(p.winProbability));
  if (!fin(p.winProbabilityRaw)) p.winProbabilityRaw = p.winProbability;
  p.winProbability = c.win; p.pushProbability = c.push; p.lossProbability = Math.max(0, 1 - c.win - c.push);
  p.decisiveWinProbability = typeof bbConditionalWinProbability === "function" ? bbConditionalWinProbability(c.win, c.push) : c.chance;
  if (sim && typeof sim === "object") p.fullMarketSimulation = Object.assign({}, sim, { selectedWinSimulated: sim.selectedWin, selectedConditionalWinSimulated: sim.selectedConditionalWin, selectedWin: p.winProbability, selectedConditionalWin: p.decisiveWinProbability });
  p.confidenceTrace = Object.assign({}, p.confidenceTrace || {}, { finalWinProbability: p.winProbability, simulatedWinProbability: p.bbEvOldWin, honestChance: version });
  p.confidenceFinalized = false;
  var cut = {};
  if (typeof resolveConfidenceGradeFromWinProbability === "function") resolveConfidenceGradeFromWinProbability(c.chance, lg, mk, cut);
  cut = cut.gradeCutoffs || { A: 0.65, B: 0.58 };
  if (typeof bbSetFinalConfidenceGrade === "function") bbSetFinalConfidenceGrade(p, c.chance >= cut.A ? "A" : c.chance >= cut.B ? "B" : "C");
}
/* Design: Every pick with a line gets the honest chance, and it is saved with the pick. While it is being tested nothing
   else changes. Once the learner passed it, it replaces the old chance and the grade follows it with the same limits: A
   from 65%, B from 58%. The old chance is kept beside it, so the two can always be compared. */
function honestPass(picks, lg, ev) {
  var H = st.registry && st.registry.honest, n = 0;
  st.honestLive = 0;
  if (resting() || !H || !H.params || !ev || typeof ev.honestChance !== "function" || H.v !== ev.HONEST_VERSION) return 0;
  var fin = function (v) { return v !== null && v !== undefined && v !== "" && isFinite(Number(v)); }, r4 = function (v) { return Math.round(v * 1e4) / 1e4; };
  var hcp = picks.filter(function (p) { return p && lower(p.marketKey) === "handicap" && fin(p.line) && fin(p.edge); })[0];
  picks.forEach(function (p) {
    if (!p || typeof p !== "object") return;
    var mk = lower(p.marketKey), line = fin(p.displayLineUsed) ? p.displayLineUsed : p.line, edge = fin(p.edge) ? p.edge : p.rawEdge;
    if (!fin(line) || !fin(edge)) return;
    var moved = Number(p.bbBufSteps) > 0 && fin(p.bbBufMidLine) && fin(p.bbBufMidEdge), own = function (x, e) { return Number(e) - (Number(x.bbBetterCorrection) || 0); }, mainEdge = own(p, moved ? p.bbBufMidEdge : edge); /* this chance was learnt with the last-five number alone */
    var text = String(isPlay(p) ? p.pick || p.displayPick : p.blockedPick || "").toUpperCase(), side = /\bOVER\b/.test(text) ? "OVER" : /\bUNDER\b/.test(text) ? "UNDER" : "";
    var teamA = /\bTEAM A\b/.test(text) ? 1 : /\bTEAM B\b/.test(text) ? -1 : 0;
    var c = mk !== "w_ou" ? ev.honestChance(H.params, { league: lg, market: mk, side: ev.honestSide(side, mainEdge), main: Number(moved ? p.bbBufMidLine : line), line: Number(line), edge: mainEdge })
      : hcp && side && teamA ? ev.honestPair(H.params, { league: lg, over: side === "OVER" ? 1 : -1, line: Number(line), edge: own(p, edge), teamA: teamA, hcpLine: Number(hcp.line), hcpEdge: own(hcp, hcp.edge) }) : null;
    if (!c) return;
    p.bbEvHonest = r4(c.chance); p.bbEvHonestPush = r4(c.push); p.bbEvHonestV = H.v; p.bbEvHonestFp = H.params.fp || null;
    if (H.state !== "LIVE" || !isPlay(p) || !fin(p.winProbability)) return;
    takeChance(p, c, lg, mk, H.v);
    n++;
  });
  st.honestLive = n;
  return n;
}

/* Design (owner, 31 Dec 2026): the chance is said round the bookmaker's line: our number counts only with the share that finished games proved for the league and market. It is kept with every pick with its
   lower and upper end. With the switch "centre" on it is the chance of the pick: chance, letter, lock, price rule and slip all take it, and the old one is only kept beside it. */
function betterMarks(picks, lg) {
  if (window.engineSwitches) picks.forEach(function (p) { var s = p && window.engineSwitches.stamp(lg, lower(p.marketKey)); if (s) p.bbSwitches = JSON.stringify(s); });
  var B = window.__bbBetterNow; if (B) picks.forEach(function (p) {
    if (!p || p.isMore === true || typeof p.proj !== "number" || !isFinite(p.proj)) return; var s = B.shifts[lower(p.marketKey)]; if (!isFinite(s)) return; p.bbBetterNumber = Math.round((p.proj + (B.on ? 0 : s)) * 1000) / 1000;
    if (B.on) { p.bbBetterCorrection = s; if (typeof p.forecastErrorProjection === "number") p.forecastErrorProjection -= s; } /* the device's own list of misses stays that of the last-five number */
  });
}
function centrePass(picks, lg, ev) {
  var C = st.registry && st.registry.centre, B = window.__bbBetterNow, sw = window.engineSwitches, n = 0; st.centreLive = 0; if (resting() || !ev || !ev.centreParams) return 0;
  var has = function (v) { return v !== null && v !== undefined && v !== "" && isFinite(Number(v)); }, r4 = function (v) { return Math.round(v * 1e4) / 1e4; }, moved = function (p) { return Number(p.bbBufSteps) > 0 && has(p.bbBufMidLine) && has(p.bbBufMidEdge); };
  var off = function (mk) { return B && isFinite(B.shifts[mk]) ? B.shifts[mk] : null; };
  var par = ev.centreParams(C, st.registry && st.registry.honest, !B); if (!par) return 0;
  /* the edge of the number the chance was learnt with: the better one when the game has a rating */
  var edgeOf = function (p, e) { var s = off(lower(p.marketKey)); return Number(e) + (B && !B.on && s !== null ? s : 0); }, hcp = picks.filter(function (p) { return p && lower(p.marketKey) === "handicap" && has(p.line) && has(p.edge); })[0];
  picks.forEach(function (p) {
    if (!p || typeof p !== "object" || p.isMore === true) return; var mk = lower(p.marketKey), line = has(p.displayLineUsed) ? p.displayLineUsed : p.line, edge = has(p.edge) ? p.edge : p.rawEdge; if (!has(line) || !has(edge)) return;
    var text = String(isPlay(p) ? p.pick || p.displayPick : p.blockedPick || "").toUpperCase(), side = /\bOVER\b/.test(text) ? "OVER" : /\bUNDER\b/.test(text) ? "UNDER" : "", teamA = /\bTEAM A\b|^HOME\b/.test(text) ? 1 : /\bTEAM B\b|^AWAY\b/.test(text) ? -1 : 0;
    var m = moved(p), main = edgeOf(p, m ? p.bbBufMidEdge : edge), q = { league: lg, games: B ? B.games : 5 };
    var c = mk === "w_ou" ? hcp && side && teamA ? ev.centrePair(par, Object.assign(q, { over: side === "OVER" ? 1 : -1, line: Number(line), edge: edgeOf(p, edge), teamA: teamA, hcpLine: Number(hcp.line), hcpEdge: edgeOf(hcp, hcp.edge) })) : null
      : ev.centreChance(par, Object.assign(q, { market: mk, side: mk === "handicap" && teamA ? teamA : ev.honestSide(side, main), main: Number(m ? p.bbBufMidLine : line), line: Number(line), edge: main }));
    if (!c) return; p.bbCentre = r4(c.chance); p.bbChanceLow = r4(c.low); p.bbChanceHigh = r4(c.high); p.bbCentreV = ev.CENTRE_VERSION + (B ? "" : "/last-five") + (C.hold ? "/hold" : "");
    if (!sw || sw.get("centre", lg, mk) !== "on" || !isPlay(p) || !has(p.winProbability)) return;
    takeChance(p, c, lg, mk, ev.CENTRE_VERSION); p.bbCentreOn = true; n++;
  });
  st.centreLive = n; return n;
}
async function pull(force) {
  force = force || st.fetchedAtMs > Date.now();
  if (!force && Date.now() - st.fetchedAtMs < PULL_EVERY_MS - 6e4) return st.registry;
  try {
    var base = typeof BB_WORKER_BASE_URL === "string" ? BB_WORKER_BASE_URL.replace(/\/+$/, "") : "";
    var user = "";
    try { user = typeof getTrackerUserKey === "function" ? String(getTrackerUserKey() || "") : ""; } catch (_u) { user = ""; }
    if (!base || !/^[a-zA-Z0-9_-]{8,120}$/.test(user)) return st.registry;
    var res = await fetch(base + "/evidence/v1/promotions", { signal: AbortSignal.timeout(15000), headers: { "X-Engine-User": user, Accept: "application/json" }, cache: "no-store" });
    var body = await res.json().catch(function () { return null; });
    if (res.ok && body && body.ok) {
      st.registry = body.promotions && body.promotions.entries ? body.promotions : null;
      st.fetchedAtMs = Date.now();
      st.lastError = null;
      try { localStorage.setItem(KEY, JSON.stringify({ fetchedAtMs: st.fetchedAtMs, registry: st.registry })); } catch (_s) {}
    } else st.lastError = "HTTP " + res.status;
  } catch (e) { st.lastError = String(e && e.message || e); }
  return st.registry;
}
function liveEntries() {
  var r = st.registry;
  if (!r || !r.entries) return [];
  return Object.keys(r.entries).map(function (k) { return r.entries[k]; });
}
window.bbEvPromotions = {
  state: st, pull: pull, better: better, preSim: preSim, postSim: postSim, liveEntries: liveEntries, killed: killed, resting: resting,
  kill: function (on) { try { if (on) localStorage.setItem(KILL, "1"); else localStorage.removeItem(KILL); } catch (_k) {} return killed(); }
};
setTimeout(function () { pull(false); }, 15000);
setInterval(function () { if (typeof document === "undefined" || !document.hidden) pull(false); }, PULL_EVERY_MS);
})();
