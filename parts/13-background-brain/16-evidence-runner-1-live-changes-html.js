/* PART of index.html. Inside bbEvidenceRunnerInstall, piece 1 of 3. */
(function bbEvidenceRunnerInstall() {
"use strict";
if (window.__bbEvidenceRunnerInstalled) return;
window.__bbEvidenceRunnerInstalled = true;
var KEY = "BB_EVIDENCE_REPORT_V1";
var EVERY_MS = 30 * 60 * 1000;
var state = { running: false, lastError: null, local: null, server: null, serverCheckedAt: 0 };
function esc(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
}
function pct(v) { return v == null || !isFinite(v) ? "NaN" : (v * 100).toFixed(1) + "%"; }
function whole(r) {
  if (!r || typeof r !== "object" || Array.isArray(r)) return null;
  var obj = function (v) { return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }, list = function (v) { return Array.isArray(v) ? v.filter(function (x) { return x && typeof x === "object" && !Array.isArray(x); }) : []; };
  r.coverage = obj(r.coverage); r.coverage.totals = obj(r.coverage.totals); r.coverage.scopes = list(r.coverage.scopes);
  ["experiments", "teamMarketMemory", "noPlay", "hardGates"].forEach(function (k) { r[k] = list(r[k]); });
  if (r.exam && (typeof r.exam !== "object" || !r.exam.month || !Array.isArray(r.exam.alarms))) delete r.exam;
  r.calibration = obj(r.calibration); r.calibration.grades = list(r.calibration.grades); r.calibration.bins = list(r.calibration.bins);
  return r;
}
function trim(r) {
  if (!r) return r;
  var o = whole(JSON.parse(JSON.stringify(r)));
  if (!o) return null;
  o.teamMarketMemory = o.teamMarketMemory.slice(0, 30);
  o.experiments.forEach(function (e) { delete e.trainCurve; });
  return o;
}
try { state.local = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (_e) { state.local = null; }
function batches() {
  try {
    var st = typeof window.bbALGetState === "function" ? window.bbALGetState() : null;
    return st && Array.isArray(st.batches) ? st.batches : [];
  } catch (_e) { return []; }
}
function thresholds(slim) {
  var out = {};
  slim.forEach(function (b) {
    (b.markets || []).forEach(function (m) {
      var lg = String(b.league || "").trim().toLowerCase(), mk = String(m.marketKey || "").trim().toLowerCase(), k = lg + "|" + mk;
      if (k in out) return;
      var v = null;
      try { v = typeof window.getLeagueEdgePointThreshold === "function" ? Number(window.getLeagueEdgePointThreshold(b.league, mk)) : null; } catch (_e) { v = null; }
      out[k] = isFinite(v) && v > 0 ? v : null;
    });
  });
  return out;
}
function engineSource() {
  var el = document.getElementById("bb-evidence-engine-v1");
  return el ? el.textContent : "";
}
function runInWorker(payload) {
  return new Promise(function (resolve, reject) {
    var src = engineSource();
    if (!src || typeof Worker === "undefined" || typeof Blob === "undefined" || !window.URL || !URL.createObjectURL) { reject(new Error("no_worker")); return; }
    var code = src + "\nself.onmessage=function(e){try{self.postMessage({ok:true,report:self.BBEvidence.runAll(e.data.batches,{currentThreshold:e.data.thresholds,nowMs:e.data.nowMs,promotions:e.data.promotions||null,advancePromotions:false})});}catch(err){self.postMessage({ok:false,error:String(err&&err.message||err)});}};";
    var url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    var w;
    try { w = new Worker(url); } catch (e) { URL.revokeObjectURL(url); reject(e); return; }
    var timer = setTimeout(function () { try { w.terminate(); } catch (_e) {} URL.revokeObjectURL(url); reject(new Error("evidence_worker_timeout")); }, 120000);
    w.onmessage = function (e) {
      clearTimeout(timer);
      try { w.terminate(); } catch (_e) {}
      URL.revokeObjectURL(url);
      if (e.data && e.data.ok) resolve(e.data.report); else reject(new Error(e.data && e.data.error || "evidence_worker_failed"));
    };
    w.onerror = function (e) { clearTimeout(timer); try { w.terminate(); } catch (_e) {} URL.revokeObjectURL(url); reject(new Error(e && e.message || "evidence_worker_error")); };
    w.postMessage(payload);
  });
}
async function run(force) {
  if (state.running || !window.BBEvidence) return null;
  if (!force) {
    try { if (typeof window.bbBgOk === "function" && !window.bbBgOk()) return null; } catch (_e) {}
    if (document.visibilityState === "hidden") return null;
  }
  state.running = true;
  state.lastError = null;
  render();
  try {
    var slim = batches().map(window.BBEvidence.slimBatch).filter(Boolean);
    if (slim.length < 20) { state.lastError = "Not enough saved batches yet (" + slim.length + " of 20); the evidence report was not run."; return state.local; }
    var payload = { batches: slim, thresholds: thresholds(slim), nowMs: Date.now(), promotions: window.bbEvPromotions && window.bbEvPromotions.state && window.bbEvPromotions.state.registry || null };
    var report;
    try { report = await runInWorker(payload); }
    catch (_w) { report = window.BBEvidence.runAll(payload.batches, { currentThreshold: payload.thresholds, nowMs: payload.nowMs, promotions: payload.promotions || null, advancePromotions: false }); }
    report.source = { runner: "device", batchesUsed: slim.length };
    state.local = trim(report);
    try { localStorage.setItem(KEY, JSON.stringify(state.local)); } catch (_q) {}
    return state.local;
  } catch (e) {
    state.lastError = String(e && e.message || e);
    return null;
  } finally {
    state.running = false;
    render();
  }
}
