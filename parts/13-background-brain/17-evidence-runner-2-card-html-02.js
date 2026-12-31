/* PART of index.html. Inside bbEvidenceRunnerInstall, piece 2 of 3. */
function cardHtml() {
  var r = whole(current());
  var head = '<section class="bbal-card" style="border:1px solid #2e4a7a;border-radius:14px;padding:12px;margin-bottom:12px;background:#0d1626;color:#eaf0f8;font:13px/1.45 system-ui,sans-serif">' +
    '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><div><div style="font-weight:900;font-size:15px">🧪 Evidence Centre <small style="color:#99a8ba;font-weight:600">(unified learner · BB-EVIDENCE-V1)</small></div>' +
    '<div style="color:#99a8ba;font-size:11px">Live picks change ONLY through the promotion registry below: VALIDATED → CANARY (20% of games) → CHAMPION, with automatic rollback. Everything else here is research.</div></div>' +
    '<div style="display:flex;gap:6px"><button type="button" onclick="window.bbEvidence&&window.bbEvidence.run(true)" style="background:#1b3a63;color:#fff;border:1px solid #2e4a7a;border-radius:8px;padding:5px 10px;font-weight:800">' + (state.running ? "Running…" : "Run now") + '</button>' +
    '<button type="button" onclick="window.bbEvidence&&window.bbEvidence.download()" style="background:#14233a;color:#cfe;border:1px solid #2e4a7a;border-radius:8px;padding:5px 10px">Report JSON</button></div></div>';
  if (state.lastError) head += '<div style="color:#ff6d7a;font-size:11px;margin-top:6px">Last run error: ' + esc(state.lastError) + "</div>";
  head += brainHtml();
  if (!r) return head + '<div style="color:#99a8ba;margin-top:8px">No evidence report yet. It runs automatically two minutes after the app opens, and every six hours on the server.</div>' + liveChangesHtml() + "</section>";
  var c = r.coverage && r.coverage.totals || {};
  var bs = c.byStatus || {};
  var when = new Date(Number(r.generatedAtMs)).toLocaleString();
  var src = r.source && r.source.runner === "device" ? "this device" : "server (24/7 job)";
  var html = head + '<div style="margin-top:8px;color:#cfe">Report: ' + esc(when) + " · source " + esc(src) + " · engine " + esc(r.engine) + "</div>";
  html += healthHtml() + examHtml(r) + centreHtml(r) + honestHtml(r) + ratingsHtml(r) + shadowHtml() + liveChangesHtml();
  html += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;margin-top:8px">' +
    [["Market rows", c.rows], ["Unique games", c.uniqueEvents], ["Settled games", c.settledEvents], ["VERIFIED settled games", c.verifiedSettledEvents], ["VERIFIED rows", bs.VERIFIED || 0], ["PARTIAL rows", bs.PARTIAL || 0], ["QUARANTINED rows", bs.QUARANTINED || 0], ["UNREPAIRABLE rows", bs.UNREPAIRABLE || 0]].map(function (x) {
      return '<div style="background:#111d31;border:1px solid #223652;border-radius:9px;padding:6px"><div style="font-size:18px;font-weight:900">' + esc(x[1] == null ? "NaN" : x[1]) + '</div><div style="font-size:10px;color:#99a8ba">' + esc(x[0]) + "</div></div>";
    }).join("") + "</div>";
  var qr = c.qualityReasonCounts || {};
  var qk = Object.keys(qr).sort(function (a, b) { return qr[b] - qr[a]; }).slice(0, 8);
  if (qk.length) html += '<div style="margin-top:8px;font-size:11px;color:#99a8ba">Top data-quality reasons: ' + qk.map(function (k) { return esc(k) + " " + qr[k]; }).join(" · ") + "</div>";
  var scopes = (r.coverage.scopes || []).filter(function (s) { return s.level === "league"; }).sort(function (a, b) { return b.verifiedSettledEvents - a.verifiedSettledEvents; }).slice(0, 25);
  html += '<details data-evk="coverage" style="margin-top:8px"><summary style="cursor:pointer;font-weight:800">League × market coverage (' + (r.coverage.scopes || []).filter(function (s) { return s.level === "league"; }).length + " scopes)</summary>" +
    '<table style="width:100%;font-size:11px;border-collapse:collapse;margin-top:6px"><tr style="color:#99a8ba"><td>Scope</td><td>Games</td><td>Settled</td><td>VERIFIED</td><td>L5</td><td>L5 only</td><td>Lines</td><td>Tier</td></tr>' +
    scopes.map(function (s) { return "<tr><td>" + esc(s.league + " · " + s.market) + "</td><td>" + s.uniqueEvents + "</td><td>" + s.settledEvents + "</td><td>" + s.verifiedSettledEvents + "</td><td>" + s.l5Complete + "</td><td>" + s.l5Only + "</td><td>" + s.withLine + "</td><td>" + esc(s.tier) + "</td></tr>"; }).join("") + "</table></details>";
  var exps = (r.experiments || []).slice().sort(function (a, b) { var o = { VALIDATED: 0, PROMISING: 1, REJECTED: 2, INSUFFICIENT_EVIDENCE: 3 }; return (o[a.status] - o[b.status]) || (b.events - a.events); });
  var shown = exps.filter(function (e) { return e.status !== "INSUFFICIENT_EVIDENCE"; }).slice(0, 30);
  html += '<details data-evk="experiments" style="margin-top:6px"><summary style="cursor:pointer;font-weight:800">Experiments (' + esc(JSON.stringify(r.summary && r.summary.byStatus || {})) + ")</summary>" +
    (shown.length ? shown.map(function (e) {
      var line = e.experiment === "projection_blend"
        ? "blend: " + esc(e.candidateCfg ? cfgText(e.candidateCfg) : e.candidate || "NaN") + " vs live " + esc(e.baseline) + (e.validation ? " · best validation Δerror " + esc(e.validation.reduce(function (m, v) { return v && v.valDelta != null && (m === null || Number(v.valDelta) < m) ? Number(v.valDelta) : m; }, null)) : "") + (e.past && e.past.why ? " · past seasons: " + esc(e.past.why) : "")
        : e.experiment === "advanced_blend"
        ? "advanced stats: weight " + esc(e.chosenW == null ? "NaN" : e.chosenW) + " vs current " + esc(e.currentW == null ? "NaN" : e.currentW) + (e.validation && e.validation[0] ? " · best validation Δerror " + esc(e.validation[0].valDelta) : "")
        : "edge threshold " + (e.experiment === "edge_threshold_mult" ? "x" : "") + esc(e.chosenThreshold == null ? "NaN" : e.chosenThreshold) + " vs current " + (e.experiment === "edge_threshold_mult" ? "x" : "") + esc(e.currentThreshold == null ? "NaN" : e.currentThreshold) + (e.validation ? " · won " + pct(e.validation.hitRate) + " of " + esc(e.validation.n) + " unseen plays" : "");
      return '<div style="border-top:1px solid #1d2c44;padding:5px 0"><b>' + esc(e.scope) + "</b> " + statusPill(e.status) + ' <span style="color:#99a8ba">' + esc(e.experiment) + " · " + e.events + " games</span><div style=\"font-size:11px\">" + line + '</div><div style="font-size:10px;color:#99a8ba">' + esc((e.reasons || []).join("; ")) + "</div></div>";
    }).join("") : '<div style="color:#99a8ba;font-size:11px;margin-top:4px">No scope has enough verified, settled games with captured inputs yet (' + esc(r.tiers && r.tiers.research) + " needed per league × market). Collecting.</div>") + "</details>";
  var cal = r.calibration || {};
  html += '<details data-evk="probability" style="margin-top:6px"><summary style="cursor:pointer;font-weight:800">Probability & grades (Brier ' + esc(cal.brier) + " · ECE " + esc(cal.ece) + ")</summary>" +
    '<div style="font-size:11px;margin-top:4px">' + (cal.grades || []).map(function (g) { return esc(g.grade) + ": " + g.n + " picks · hit " + pct(g.hitRate) + " (95% " + pct(g.ci && g.ci[0]) + "NaN" + pct(g.ci && g.ci[1]) + ")"; }).join("<br>") + "</div>" +
    '<div style="font-size:11px;margin-top:4px">' + (cal.bins || []).map(function (b) { return "predicted " + pct(b.predicted) + " → observed " + pct(b.observed) + " (n " + b.n + ")"; }).join("<br>") + "</div></details>";
  html += '<details data-evk="noplay" style="margin-top:6px"><summary style="cursor:pointer;font-weight:800">NO PLAY & shadow research</summary><div style="font-size:11px;margin-top:4px">' +
    (r.noPlay || []).map(function (n) { return esc(n.category) + (n.learnable ? "" : " (hard gate)") + ": " + n.blocked + " blocked · would-have hit " + pct(n.counterfactualHitRate) + " · " + esc(n.verdict); }).join("<br>") +
    (r.shadowVeto ? "<br><b>Brain veto (shadow):</b> " + r.shadowVeto.flagged + " picks flagged · vetoed picks hit " + pct(r.shadowVeto.hitRate) + " · " + esc(r.shadowVeto.verdict) : "") + "</div></details>";
  html += formulaHtml(r) + backtestHtml(r);
  html += '<details data-evk="teams" style="margin-top:6px"><summary style="cursor:pointer;font-weight:800">Teams the engine struggles with (shrunk)</summary><div style="font-size:11px;margin-top:4px">' +
    (r.teamMarketMemory || []).slice(0, 15).map(function (t) { return esc([t.league, t.team, t.market, t.side].filter(Boolean).join(" · ")) + ": " + t.wins + "/" + t.n + " (shrunk " + pct(t.shrunkRate) + " vs league " + pct(t.leagueRate) + ")"; }).join("<br>") + "</div></details>";
  html += '<details data-evk="gates" style="margin-top:6px"><summary style="cursor:pointer;font-weight:800">Hard safety gates (never learnable)</summary><div style="font-size:11px;margin-top:4px">' + (r.hardGates || []).map(function (g) { return "• " + esc(g.rule); }).join("<br>") + "</div></details>";
  return html + "</section>";
}
var evOpen = {};
function render() {
  try {
    var panel = document.getElementById("trackerAnalyticsPanel");
    if (!panel) return;
    var host = panel.querySelector("#bbEvidenceHost");
    if (!host) {
      host = document.createElement("div");
      host.id = "bbEvidenceHost";
      panel.insertBefore(host, panel.firstChild);
    }
    /* Design: Every box starts closed and stays the way you left it. */
    Array.prototype.forEach.call(host.querySelectorAll("details[data-evk]"), function (d) { evOpen[d.getAttribute("data-evk")] = d.open; });
    try { host.innerHTML = cardHtml(); } catch (torn) {
      state.lastError = "the report is damaged: " + String(torn && torn.message || torn);
      host.innerHTML = '<section class="bbal-card"><b>🧪 Evidence Centre</b><p>' + esc(state.lastError) + '</p><button type="button" onclick="window.bbEvidence&&window.bbEvidence.run(true)">Run now</button></section>';
    }
    Array.prototype.forEach.call(host.querySelectorAll("details[data-evk]"), function (d) {
      var k = d.getAttribute("data-evk");
      d.open = evOpen[k] === true;
      d.addEventListener("toggle", function () { evOpen[k] = d.open; });
    });
  } catch (_e) {}
}
