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
async function pullServer(force) {
  if (!force && Date.now() - state.serverCheckedAt < 10 * 60 * 1000) return state.server;
  state.serverCheckedAt = Date.now();
  try {
    var base = typeof BB_WORKER_BASE_URL === "string" ? BB_WORKER_BASE_URL.replace(/\/+$/, "") : "";
    var user = "";
    try { user = typeof getTrackerUserKey === "function" ? String(getTrackerUserKey() || "") : ""; } catch (_e) { user = ""; }
    if (!base || !/^[a-zA-Z0-9_-]{8,120}$/.test(user)) return state.server;
    var res = await fetch(base + "/evidence/v1/report", { signal: AbortSignal.timeout(15000), headers: { "X-Engine-User": user, Accept: "application/json" }, cache: "no-store" });
    var body = await res.json().catch(function () { return null; });
    if (res.ok && body && body.ok && body.report) state.server = trim(body.report);
  } catch (_e) {}
  render();
  return state.server;
}
function current() {
  var a = state.local, b = state.server;
  var rowsOf = function (r) { return Number(r && r.coverage && r.coverage.totals && r.coverage.totals.rows) || 0; };
  if (a && b && rowsOf(a) === 0 && rowsOf(b) > 0) return b;
  if (a && b && rowsOf(b) === 0 && rowsOf(a) > 0) return a;
  if (a && b) return Number(b.generatedAtMs) > Number(a.generatedAtMs) ? b : a;
  return a || b || null;
}
function statusPill(s) {
  var color = s === "VALIDATED" ? "#4bdd9a" : s === "PROMISING" ? "#ffc66d" : s === "REJECTED" || s === "EXPIRED" || s === "ROLLBACK" ? "#ff6d7a" : "#99a8ba";
  return '<span style="display:inline-block;padding:1px 7px;border-radius:9px;border:1px solid ' + color + ";color:" + color + ';font-size:10px;font-weight:800">' + esc(s) + "</span>";
}
/* Design: A formula setting in words. A setting without f was proven under the older formula and keeps that meaning. */
function cfgText(c) {
  if (!c || !c.window) return "default";
  return "last " + c.window + " games, own attack " + Math.round(c.wOff * 100) + "%, games against each other up to " + Math.round(c.hCap * 100) + "%, " + (c.lam > 0 ? "newer games count more" : "all games count the same") + (c.f === 2 ? ", distance from the league average x" + Number((2 * c.g).toFixed(2)) : ", older formula");
}
function settingText(kind, s) {
  if (!s) return "default";
  if (kind === "projection") return cfgText(s.cfg);
  return s.value == null ? "default" : (kind === "thrmult" ? "x" + s.value : kind === "advanced" ? "weight " + s.value : s.value + " pts");
}
function liveChangesHtml() {
  var api = window.bbEvPromotions;
  var entries = (api && typeof api.liveEntries === "function" ? api.liveEntries() : []).filter(function (e) { return e && typeof e === "object" && !Array.isArray(e); }).map(function (e) { var c = Object.assign({}, e); ["history", "championHistory", "rejected"].forEach(function (k) { if (c[k] != null && !Array.isArray(c[k])) c[k] = []; else if (c[k]) c[k] = c[k].filter(function (x) { return x && typeof x === "object"; }); }); return c; });
    var off = api && typeof api.killed === "function" && api.killed();
  var live = entries.filter(function (e) { return e.state === "CANARY" || e.state === "CHAMPION" || e.champion || e.challenger; });
  var past = entries.filter(function (e) { return live.indexOf(e) < 0; });
  var pill = function (s) { var c = s === "CHAMPION" ? "#4bdd9a" : s === "CANARY" ? "#ffc66d" : s === "DEFAULT" ? "#99a8ba" : "#ff6d7a"; return '<span style="display:inline-block;padding:1px 7px;border-radius:9px;border:1px solid ' + c + ";color:" + c + ';font-size:10px;font-weight:800">' + esc(s) + "</span>"; };
  var small = function (t) { return '<br><span style="font-size:10px;color:#99a8ba">' + t + "</span>"; };
  var monText = function (m) {
    if (!m) return "";
    return " · fresh-game check: " + esc(m.verdict) + " (" + esc(m.n) + (m.need ? "/" + esc(m.need) : "") + " games" + (m.mean != null ? ", mean difference " + esc(m.mean) : "") + (m.ci ? ", 95% CI " + esc(m.ci[0]) + " to " + esc(m.ci[1]) : "") + ")";
  };
  var row = function (e) {
    var last = (e.history || []).slice(-1)[0];
    var h = '<div style="border-top:1px solid #1d2c44;padding:5px 0"><b>' + esc(e.scope) + "</b> " + pill(e.champion || e.challenger ? (e.challenger ? "CANARY" : "CHAMPION") : (e.state || "DEFAULT")) + ' <span style="color:#99a8ba">' + esc(e.kind) + "</span>";
    if (e.v === 2 || e.championHistory) {
      var cp = e.champion, ch = e.challenger;
      h += small("Champion: " + (cp ? "v" + esc(cp.version) + " · " + esc(cp.fingerprint) + " · " + esc(settingText(e.kind, cp)) + (cp.sinceMs ? " · since " + esc(new Date(cp.sinceMs).toLocaleDateString()) : "") + (cp.evidence && cp.evidence.events ? " · " + esc(cp.evidence.events) + " verified games" : "") + (cp.restoredAfter ? " · restored after v" + esc(cp.restoredAfter) + " was rolled back" : "") + monText(e.championMonitor) : "none — the default setting is live"));
      if (cp && cp.predecessor) h += small("Previous champion: " + (cp.predecessor.version ? "v" + esc(cp.predecessor.version) + " · " + esc(cp.predecessor.fingerprint) : "default") + " · " + esc(settingText(e.kind, cp.predecessor.setting)));
      if (ch) h += small("Challenger: v" + esc(ch.version) + " · " + esc(ch.fingerprint) + " · " + esc(settingText(e.kind, ch)) + " · on " + Math.round((e.canaryShare || 0.2) * 100) + "% of games since " + esc(new Date(ch.sinceMs).toLocaleDateString()) + (ch.evidence && ch.evidence.events ? " · " + esc(ch.evidence.events) + " verified games" : "") + (ch.validatedUnder ? " · validated under " + esc(ch.validatedUnder) : "") + monText(ch.monitor) + ". It becomes champion only if fresh games prove it better; neutral results expire it.");
      h += '<br><span style="font-size:11px">' + esc((ch || cp || {}).explanation || e.explanation || "") + "</span>";
      if ((e.championHistory || []).length || (e.rejected || []).length) {
        h += '<details data-evk="history:' + esc(e.kind + ":" + e.scope) + '" style="margin-top:2px"><summary style="cursor:pointer;font-size:10px;color:#99a8ba">History: ' + (e.championHistory || []).length + ((e.championHistory || []).length === 1 ? " past champion · " : " past champions · ") + (e.rejected || []).length + " rejected or rolled back</summary>" +
          (e.championHistory || []).slice().reverse().map(function (x) { return small("v" + esc(x.version) + " " + esc(x.fingerprint) + " · " + esc(settingText(e.kind, x)) + " · " + esc(x.ended || "") + (x.toMs ? " " + esc(new Date(x.toMs).toLocaleDateString()) : "") + (x.reason ? " · " + esc(x.reason) : "")); }).join("") +
          (e.rejected || []).slice().reverse().map(function (x) { return small("v" + esc(x.version) + " " + esc(x.fingerprint) + " · " + esc(settingText(e.kind, x)) + " · " + esc(x.outcome || "") + (x.atMs ? " " + esc(new Date(x.atMs).toLocaleDateString()) : "") + (x.reason ? " · " + esc(x.reason) : "")); }).join("") + "</details>";
      }
    } else {
      h += '<span style="color:#99a8ba">' + (e.state === "CANARY" ? " · " + Math.round((e.canaryShare || 0.2) * 100) + "% of games" : "") + monText(e.monitor) + "</span><br>" + '<span style="font-size:11px">' + esc(e.explanation || "") + "</span>";
    }
    if (last) h += small(esc(new Date(last.atMs).toLocaleString()) + ": " + esc(last.from) + " → " + esc(last.to));
    return h + "</div>";
  };
  return '<div style="margin-top:8px;border:1px solid ' + (live.length ? "#4bdd9a" : "#223652") + ';border-radius:10px;padding:8px;background:#0f1d30">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap"><b>Live changes made by the learner (' + live.length + ")</b>" +
    '<button type="button" onclick="window.bbEvPromotions&&window.bbEvPromotions.kill(!window.bbEvPromotions.killed());window.bbEvidence&&window.bbEvidence.render&&window.bbEvidence.render()" style="background:' + (off ? "#5a1f27" : "#14233a") + ';color:#fff;border:1px solid #2e4a7a;border-radius:8px;padding:3px 8px;font-size:11px">' + (off ? "Live changes OFF — turn on" : "Emergency off") + "</button></div>" +
    (live.length ? live.map(row).join("") : '<div style="font-size:11px;color:#99a8ba;margin-top:4px">None yet: every scope runs its default setting. A setting goes live only after it beats the live setting on unseen games (corrected for every test and every repeated look, and by a practical minimum) with 120+ gate-verified games, and a formula setting only when it also wins on the past seasons; it then runs on 20% of games and becomes champion only when fresh games prove it better. A neutral canary expires; a worse one is rolled back.</div>') +
    (past.length ? '<details data-evk="rolledback" style="margin-top:4px"><summary style="cursor:pointer;font-size:11px">Rolled back / expired / retired (' + past.length + ")</summary>" + past.map(row).join("") + "</details>" : "") +
    "</div>";
}
/* Design: The honest chance in plain words: what it said, what won, and what is still missing before it goes live. */
/* what the played picks brought at the prices the bookmaker really showed; counted on the server every day, it comes with the ratings file */
function moneyHtml() {
  var f = window.bbTeamRatings && window.bbTeamRatings.state && window.bbTeamRatings.state.file, m = f && f.money; if (!m) return "";
  return '<div style="margin-top:5px"><b>Profit at the prices really offered</b>: ' + (m.n ? "100 on each of " + esc(m.n) + " played picks with a recorded price (average " + Number(m.odds).toFixed(2) + ") brought back " + Number(m.back).toFixed(1) + (m.se > 0 ? " ±" + Number(m.se).toFixed(1) : "") + (m.games < 300 ? ". Too few games to believe it yet (" + esc(m.games) + " of 300)." : ".") : "no played pick with a recorded price yet.") + "</div>";
}
/* the quiet tests of tools/signals-job.mjs: counts only, they change no pick */
function shadowHtml() {
  var f = window.bbTeamRatings && window.bbTeamRatings.state && window.bbTeamRatings.state.file, s = f && f.shadow, own = f && Array.isArray(f.quiet) ? f.quiet : []; if (!s && !own.length) return "";
  var n = function (v) { return typeof v === "number" && isFinite(v) ? v.toLocaleString() : "NaN"; }, line = function (a, b) { return '<div style="margin-top:4px"><b>' + esc(a) + "</b>: " + esc(b) + "</div>"; }, said = own.map(function (x) { return line(x[0], x[1]); }).join(""); if (!s) return '<details data-evk="quiet" style="margin-top:6px"><summary style="cursor:pointer;font-size:12px"><b>Quiet tests (they change no pick)</b></summary><div style="font-size:11px;margin-top:3px">' + said + "</div></details>"; var E = s.early || {}, C = s.college;
  return '<details data-evk="quiet" style="margin-top:6px"><summary style="cursor:pointer;font-size:12px"><b>Quiet tests (they change no pick)</b></summary><div style="font-size:11px;margin-top:3px">' + said +
    line("First lines against our ratings", n(E.claims) + " cases with value so far. NBA full-game total: " + ((E.main || []).filter(function (m) { return m[2]; }).map(function (m) { return m[0] + " at " + m[1] + " " + n(m[3]) + " of " + n(s.need) + " with a last price (" + n(m[2]) + " with value), against the last price " + (typeof m[4] === "number" ? (m[4] > 0 ? "+" : "") + (100 * m[4]).toFixed(1) + "%" : "NaN"); }).join("; ") || "0 of " + n(s.need)) + ". " + ((E.proven || []).length ? "Proven, waiting for your word: " + E.proven.length + "." : "Nothing proven yet.")) +
    (C ? line("College games, big school against small", n(C.n) + " found. The winning margin falls " + n(C.spread) + " points wide of the line there, " + n(C.rest) + " in other college games. The favourite beat the line in " + n(C.covers) + "% of them.") : "") +
    (s.leagues || []).map(function (l) { return line(l[0] + ", " + n(l[1]) + " games", ""  ) + (l[2] || []).map(function (q) { return "<div>" + esc(q[0]) + ": <b>" + esc(q[1]) + "</b></div>"; }).join(""); }).join("") + "</div></details>";
}
var MARKET_NAME = { ft: "Full game", h1: "1st half", h2: "2nd half", q1: "1st quarter", q2: "2nd quarter", q3: "3rd quarter", q4: "4th quarter", team_a: "Team A total", team_b: "Team B total", h1_team_a: "Team A 1st half", h1_team_b: "Team B 1st half", q1_team_a: "Team A 1st quarter", q1_team_b: "Team B 1st quarter", handicap: "Handicap" };
function honestHtml(r) {
  var reg = window.bbEvPromotions && window.bbEvPromotions.state && window.bbEvPromotions.state.registry, h = reg && reg.honest || r && r.honest;
  if (!h || !h.params) return "";
  var live = h.state === "LIVE", full = r && r.honest && r.honest.before ? r.honest : null, color = live ? "#4bdd9a" : "#ffc66d", t = h.test || {};
  var sc = function (v) { return isFinite(Number(v)) && v !== null ? Number(v).toFixed(3) : "NaN"; };
  var said = function (name, x) {
    if (!x || !x.n) return "";
    return '<div style="margin-top:5px"><b>' + esc(name) + "</b> (" + esc(x.n) + " picks in " + esc(x.games) + " games): won " + pct(x.won) + ". The honest chance said " + pct(x.called) + (x.oldN ? ", the old one " + pct(x.oldCalled) : "") +
      '.<br><span style="font-size:11px;color:#99a8ba">Error score (lower is better): honest ' + sc(x.score) + ", the bookmaker\'s own chance " + sc(x.fairScore) + (x.oldN ? ", old " + sc(x.oldScore) : "") + ".</span></div>";
  };
  var trust = h.params.trust || {}, mk = Object.keys(MARKET_NAME).filter(function (k) { return trust[k] != null; }).sort(function (a, b) { return trust[b] - trust[a]; });
  var last = (h.history || []).slice(-1)[0];
  return '<div style="margin-top:8px;border:1px solid ' + color + ';border-radius:10px;padding:8px;background:#0f1d30"><b>Honest win chance</b> <span style="display:inline-block;padding:1px 7px;border-radius:9px;border:1px solid ' + color + ";color:" + color + ';font-size:10px;font-weight:800">' + (live ? "LIVE" : "BEING TESTED") + "</span>" +
    '<div style="font-size:11px;color:#99a8ba;margin-top:3px">It starts at 50% on the bookmaker\'s main line and adds only the share of the engine\'s edge that finished games proved. ' + (live ? "Your picks, grades and lock use it since " + esc(new Date(h.liveSinceMs).toLocaleDateString()) + "." : "Your picks do not use it yet. It goes live by itself when it passes.") + "</div>" +
    said("New games since " + new Date(h.sinceMs).toLocaleDateString(), t) + (full ? said("Older games", full.before) : "") +
    (!live && (h.needs || []).length ? '<div style="font-size:11px;margin-top:5px">Still missing: ' + esc(h.needs.join("; ")) + "</div>" : "") +
    (mk.length ? '<details data-evk="honest" style="margin-top:5px"><summary style="cursor:pointer;font-size:11px">Share of the engine\'s edge that came true</summary><div style="font-size:11px;margin-top:3px">' + mk.map(function (k) { return esc(MARKET_NAME[k]) + " " + Math.round(trust[k] * 100) + "%"; }).join(" · ") + "</div></details>" : "") +
    (full && (full.bars || []).some(function (b) { return b.n; }) ? '<details data-evk="honestbars" style="margin-top:3px"><summary style="cursor:pointer;font-size:11px">What fewer, better picks would have given</summary><div style="font-size:11px;margin-top:3px">Judged on the bookmaker\'s main line, where a price of 1.85 needs 54.1%.<br>' + full.bars.filter(function (b) { return b.n; }).map(function (b) { return "From " + Math.round(b.bar * 100) + "%: " + esc(b.n) + " picks, won " + pct(b.won); }).join("<br>") + "</div></details>" : "") +
    moneyHtml() +
    (last && last.why ? '<div style="font-size:10px;color:#99a8ba;margin-top:4px">' + esc(new Date(last.atMs).toLocaleString()) + ": " + esc(last.why) + "</div>" : "") + "</div>";
}
