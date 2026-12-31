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

