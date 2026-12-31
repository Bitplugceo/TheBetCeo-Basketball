/* PART of index.html. */
/* Design: The learner page opens with "At a glance"; the working boxes stay collapsed. */
(function bbLearnTidyInstall() {
"use strict";
if (window.__bbShadowRun === true) return;
var OPEN_KEY = "BB_LEARN_OPEN_BOXES_V1";
function opened() { try { return JSON.parse(localStorage.getItem(OPEN_KEY) || "{}") || {}; } catch (_e) { return {}; } }
/* Design: A box never closes when its numbers change. */
function boxKey(d) { var s = d.querySelector("summary"); return d.getAttribute("data-section") || d.getAttribute("data-evk") || (s ? s.textContent.replace(/\([^)]*\)/g, "").replace(/[0-9][0-9.,:%\/]*/g, "#").replace(/\s+/g, " ").trim().slice(0, 60) : ""); }
function glance() {
  var st = window.__bbALState, bs = st && Array.isArray(st.batches) ? st.batches : [], now = Date.now();
  var rows = 0, settled = 0, noPlay = 0, games = {}, waitGames = {};
  bs.forEach(function (b) {
    if (!b || !Array.isArray(b.markets)) return;
    games[String(b.league || "") + "|" + String(b.eventId || b.eventKey || "")] = 1;
    b.markets.forEach(function (m) {
      if (!m) return;
      rows++;
      if (String(m.pick || m.decision || "").toUpperCase() === "NO PLAY") noPlay++;
      if (m.result) settled++;
      else if (!m.settlementNote && Number(b.eventDateMs) < now - 2 * 3600e3) { waitGames[String(b.eventId || b.eventKey || "")] = 1; }
    });
  });
  var tile = function (label, value, note) { return '<div class="bbg-t"><span>' + label + '</span><b>' + value + '</b>' + (note ? '<i>' + note + '</i>' : '') + '</div>'; };
  return honestTop() + '<div class="bbg-h">At a glance</div><div class="bbg-g">' +
    tile("Predictions saved", rows.toLocaleString(), noPlay.toLocaleString() + " NO PLAY included") +
    tile("Settled", settled.toLocaleString(), "graded and cross-checked") +
    tile("Waiting for results", Object.keys(waitGames).length.toLocaleString() + (Object.keys(waitGames).length === 1 ? " game" : " games"), "results checked every 5 min from 2 h after tip-off") +
    tile("Distinct games", Object.keys(games).length.toLocaleString(), "") +
    automationTiles() +
    '</div><div class="bbg-n">Everything here runs automatically: learning, backtests, settlement and market pauses/releases. Nothing needs your permission. Tap any box below to open it.</div>';
}
function liveEntries() { try { return (window.bbEvPromotions && typeof window.bbEvPromotions.liveEntries === "function" ? window.bbEvPromotions.liveEntries() : []).filter(function (e) { return e && (e.state === "CANARY" || e.state === "CHAMPION"); }); } catch (_l) { return []; } }
/* the settings of the tuner that differ from their first value now: an own value for a league, or for one market of it, with the day it was set. null: they could not be read */
function tunerLive() {
  try {
    var ov = g_tunableParamLeagueOverrides, first = { edgeFTPointThreshold: "ft", edgeH1PointThreshold: "h1", edgeTeamPointThreshold: "team" }, n = 0; if (!ov || typeof ov !== "object") return null;
    Object.keys(ov).forEach(function (lg) { Object.keys(ov[lg] || {}).forEach(function (k) {
      if (!first[k]) return; var e = ov[lg][k] || {}, was = Number((LEAGUE_EDGE_POINT_THRESHOLDS[lg] || {})[first[k]]), on = function (x) { return !!(x && x.lastVerifiedAt && Number.isFinite(Number(x.value)) && Number(x.value) !== was); };
      if (on(e)) n++; Object.keys(e.marketOverrides || {}).forEach(function (m) { if (on(e.marketOverrides[m])) n++; });
    }); });
    return n;
  } catch (_t) { return null; }
}
/* everything learned that plays now: what the evidence promoted, what the tuner set and the honest win chance; null (shown as NaN) as long as one of them could not be read */
function learnedNow() {
  var E = window.bbEvPromotions, s = (E && E.state) || {}, read = !!(s.registry || s.fetchedAtMs), rest = !!(E && typeof E.resting === "function" && E.resting()), promo = read ? (rest ? 0 : liveEntries().length) : null, tuner = tunerLive(), H = (s.registry && s.registry.honest) || null;
  var honest = H && H.state === "LIVE" ? 1 : 0; return { promo: promo, tuner: tuner, honest: honest, n: promo === null || tuner === null ? null : promo + tuner + honest, off: rest && !tuner && !honest };
}
/* one count and one last change, from the same lists the boxes below show (shared/learner-honest.js) */
function honestTop() {
  var on = liveEntries(), hist = [], H = null; try { hist = JSON.parse(localStorage.getItem("BB_TUNER_APPLY_HISTORY_V2") || "[]"); } catch (_h) { hist = []; } if (!Array.isArray(hist)) hist = [];
  try { H = window.bbEvPromotions.state.registry.honest || null; } catch (_r) { H = null; }
  var changes = on.map(function (e) { var c = e.challenger || e.champion || {}; return { what: String(e.kind || "setting").replace(/_/g, " ") + " of " + (e.scope || e.key || "?"), at: c.sinceMs, n: c.evidence && c.evidence.events }; })
    .concat(hist.filter(Boolean).map(function (r) { return { what: "minimum edge of " + [r.league, r.marketKey].filter(Boolean).join(" ") + " by the tuner", at: r.appliedAt, n: Number(r.sampleCount) }; }));
  if (H && H.state === "LIVE") changes.push({ what: "honest win chance went live", at: H.liveSinceMs, n: H.test && Number(H.test.games) });
  var L = learnedNow();
  return LearnerHonest.html({ live: L.n, off: L.off, changes: changes, parts: [["Promotions", L.promo === null ? "NaN, not read yet" : L.off ? "switched off" : L.promo ? L.promo + " play now" : "none, all in shadow"], ["Tuner", (L.tuner === null ? "NaN" : L.tuner) + " of its settings play now, " + (hist.length ? hist.length + " changes so far, listed in the change report" : "it has changed nothing yet")], ["Honest win chance", H ? (H.state === "LIVE" ? "LIVE" : "TESTING, the shown chance is the engine's own") : "not read yet"], LearnerHonest.brain()] });
}
function automationTiles() {
  var tile = function (label, value, note) { return '<div class="bbg-t"><span>' + label + '</span><b>' + value + '</b>' + (note ? '<i>' + note + '</i>' : '') + '</div>'; };
  var armed = false, paused = 0, scopesN = 0;
  try { armed = Number(localStorage.getItem("BB_SETTLE_SERVER_ENABLE_AT_V1") || 0) > 0; } catch (_a) {}
  try { if (window.bbEdgeLab && typeof window.bbEdgeLab.scopes === "function") window.bbEdgeLab.scopes(false).forEach(function (s) { scopesN++; if (s && s.status === "PAUSED") paused++; }); } catch (_p) {}
  return tile(armed ? "24/7 server settler" : "Server settler: not armed yet", armed ? "ARMED" : "arming…", armed ? "finished games settle even when the app is closed" : "arms itself on the next sync") +
    tile("Paused markets", String(paused), paused ? "still predicted and graded; each reopens by itself once its shadow picks recover" : "of " + scopesN + " watched") +
    tile("Live learned changes", String((function (n) { return n === null ? "NaN" : n; })(learnedNow().n)), "validated promotions, auto-pause and the tuner can change live picks");
}
function tidy(panel) {
  if (!panel.querySelector('[data-section="learningHub"], [data-section="coreLab"]')) { var old = panel.querySelector("#bbLearnGlance"); if (old) old.remove(); return; }
  var g = panel.querySelector("#bbLearnGlance");
  if (!g) { g = document.createElement("div"); g.id = "bbLearnGlance"; panel.insertBefore(g, panel.firstChild); }
  var html = glance(); lastGlance = html; if (g.__h !== html) { g.innerHTML = html; g.__h = html; }
  var op = opened();
  panel.querySelectorAll("details").forEach(function (d) {
    if (d.__bbTidy) return;
    d.__bbTidy = true;
    var k = boxKey(d);
    if (!op[k]) d.removeAttribute("open");
    d.addEventListener("toggle", function () { var o = opened(); if (d.open) o[k] = 1; else delete o[k]; try { localStorage.setItem(OPEN_KEY, JSON.stringify(o)); } catch (_e) {} });
  });
  var seen = {};
  panel.querySelectorAll("button").forEach(function (b) {
    var t = b.textContent.replace(/\s+/g, " ").trim();
    if (!/^(Copy entire Learning page|Download entire page \(\.txt\))$/.test(t)) return;
    if (seen[t]) b.style.display = "none"; else seen[t] = 1;
  });
}
function ensureGlance(panel) {
  try {
    if (!panel.querySelector('[data-section="learningHub"], [data-section="coreLab"]')) return;
    var g = panel.querySelector("#bbLearnGlance");
    if (g && g === panel.firstChild) return;
    if (!g) { g = document.createElement("div"); g.id = "bbLearnGlance"; g.innerHTML = lastGlance || glance(); g.__h = g.innerHTML; }
    panel.insertBefore(g, panel.firstChild);
  } catch (_e) {}
}
var lastGlance = "";
var pending = false;
function schedule(panel) { if (pending) return; pending = true; setTimeout(function () { pending = false; try { obs.disconnect(); tidy(panel); } catch (_e) {} obs.observe(panel, { childList: true, subtree: true }); }, 250); }
var obs = null;
function start() {
  var panel = document.getElementById("trackerAnalyticsPanel");
  if (!panel || typeof MutationObserver !== "function") return;
  obs = new MutationObserver(function () { ensureGlance(panel); schedule(panel); });
  var prevRCP = window.renderConfigsPanel;
  if (typeof prevRCP === "function") window.renderConfigsPanel = function () { var out = prevRCP.apply(this, arguments); ensureGlance(panel); return out; };
  obs.observe(panel, { childList: true, subtree: true });
  setInterval(function () { if (panel.offsetParent) schedule(panel); }, 30000);
}
var css = document.createElement("style");
css.textContent = "#bbLearnGlance{margin:10px 0 12px;padding:14px;border-radius:14px;background:#0f1724;border:1px solid #23324a;color:#e8eef7}" +
  "#bbLearnGlance .bbg-h{font-size:12px;font-weight:900;letter-spacing:.6px;text-transform:uppercase;color:#55d6ff;margin-bottom:10px}" +
  "#bbLearnGlance .bbg-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}" +
  "#bbLearnGlance .bbg-t{background:#151f2e;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:2px}" +
  "#bbLearnGlance .bbg-t span{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.4px;color:#99a8ba}" +
  "#bbLearnGlance .bbg-t b{font-size:20px;font-weight:900}" +
  "#bbLearnGlance .bbg-t i{font-style:normal;font-size:11px;color:#99a8ba}" +
  "#bbLearnGlance .bbg-n{margin-top:10px;font-size:12px;color:#99a8ba;line-height:1.4}" +
  "#trackerAnalyticsPanel details{border-radius:12px;margin:8px 0}" +
  "#trackerAnalyticsPanel details>summary{cursor:pointer;padding-top:12px;padding-bottom:12px}";
document.head.appendChild(css);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
