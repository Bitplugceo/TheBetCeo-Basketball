/* PART of index.html. Inside bbEvidenceRunnerInstall, piece 2 of 3. */
/* Design: The team ratings on the owner's own finished lines, beside the bookmaker's line and the app's own number, and the test they still have to pass. */
function ratingsHtml(r) {
  var x = r && r.ratings || state.server && state.server.ratings;
  if (!x || !x.missAll) return "";
  var num = function (v) { return v == null || !isFinite(v) ? "NaN" : esc(Number(v).toLocaleString()); }, passed = x.state === "PASSED", color = passed ? "#4bdd9a" : "#ffc66d", a = x.missAll, past = x.past && x.past.markets && x.past.markets.ft, need = x.rule || {};
  var line = function (v, head) { return '<div style="display:grid;grid-template-columns:3fr 2fr 2fr 2fr 2fr 2fr;gap:6px;border-top:1px solid #1d2c44;padding:4px 0' + (head ? ";color:#99a8ba" : "") + '">' + v.map(function (t) { return "<span>" + t + "</span>"; }).join("") + "</div>"; };
  var said = function (name, t) {
    if (!t || !t.n) return "";
    var b = (t.picks || []).filter(function (p) { return p.bar === need.play; })[0];
    return '<div style="margin-top:5px"><b>' + esc(name) + "</b> (" + num(t.n) + " lines in " + num(t.games) + " games): " + (b && b.n ? "picks called " + pct(need.play) + " or more won " + pct(b.won) + " of " + num(b.n) + ", called " + pct(b.called) : "no pick called " + pct(need.play) + " or more yet") + ".</div>";
  };
  return '<div style="margin-top:8px;border:1px solid ' + color + ';border-radius:10px;padding:8px;background:#0f1d30"><b>Team ratings</b> <span style="display:inline-block;padding:1px 7px;border-radius:9px;border:1px solid ' + color + ";color:" + color + ';font-size:10px;font-weight:800">' + (passed ? "TEST PASSED" : "BEING TESTED") + "</span>" +
    '<div style="font-size:11px;color:#99a8ba;margin-top:3px">Every team has two ratings, learnt from all its games since 2022 and from the opponents it had. ' + (window.engineSwitches && window.engineSwitches.get("ratings", "*", "ft") === "on" ? "Your picks use them: four parts ratings, one part last five." : "Your picks do not use them yet.") + '</div>' +
    '<div style="margin-top:5px"><b>Your own finished lines</b> (' + num(a.n) + "): the bookmaker's line missed by " + num(a.line) + " points, the app's number by " + num(a.app) + ", the ratings by " + num(a.ratings) + ".</div>" +
    said("New games since " + new Date(x.sinceMs).toLocaleDateString(), x.test) + said("Older games", x.before) +
    ((x.needs || []).length ? '<div style="font-size:11px;margin-top:5px">Still missing: ' + esc(x.needs.join("; ")) + "</div>" : "") +
    '<details data-evk="ratings" style="margin-top:5px"><summary style="cursor:pointer;font-size:11px">Average miss by market</summary><div style="font-size:11px;margin-top:3px">' + line(["Market", "Lines", "Bookmaker", "App", "Ratings", "Won"], true) +
    Object.keys(MARKET_NAME).filter(function (k) { return x.miss && x.miss[k]; }).map(function (k) { var m = x.miss[k]; var w = x.markets && x.markets[k]; return line([esc(MARKET_NAME[k]), num(m.n), num(m.line), num(m.app), num(m.ratings), w && w.n ? pct(w.won) : "NaN"]); }).join("") + '<div style="color:#99a8ba;margin-top:4px">Won: how often the ratings were on the right side of the bookmaker\'s line, on every line and not only on picks.</div></div></details>' +
    (past ? '<div style="font-size:11px;color:#99a8ba;margin-top:4px">On ' + num(past.n2) + " past games since " + esc(new Date(x.past.laterFromMs).toLocaleDateString()) + " the full game was missed by " + num(past.formula2) + " points with the live formula and by " + num(past.ratings2) + " with the ratings.</div>" : "") + "</div>";
}
/* Design: One formula for the app and the learner. Every run works the saved games out again from their own inputs and shows how often
   both give the same number, how every version did beside the line, and what the simulation's own points did. */
function formulaHtml(r) {
  var f = r && r.formula, par = r && r.replayParity || {};
  if (!f) return "";
  var num = function (v) { return v == null || !isFinite(v) ? "NaN" : esc(v); }, day = function (t) { return Number(t) > 0 ? esc(new Date(Number(t)).toLocaleDateString()) : "NaN"; };
  var s = f.simulationShift || {}, tol = f.tolerance || {}, why = f.notSame || {}, old = f.rebuilt || {}, app = window.BBEvidence && window.BBEvidence.FORMULA_ID;
  var markets = Object.keys(MARKET_NAME).filter(function (k) { return par[k] && par[k].n; });
  var versions = (f.versions || []).map(function (v) {
    var x = (v.markets || {}).ft;
    return "Version " + esc(v.id) + " since " + day(v.sinceMs) + ": " + num(v.games) + " games" + (x && x.n ? "; " + num(x.n) + " finished full games missed by " + num(x.miss) + " points on average, the bookmaker's line by " + num(x.lineMiss) : "");
  }).join("<br>");
  return '<details data-evk="parity" style="margin-top:6px"><summary style="cursor:pointer;font-weight:800">One formula for app and learner (' + (f.games ? "same number in " + pct(f.rate) + " of " + num(f.games) + " games" : "no game saved with its inputs yet") + ')</summary><div style="font-size:11px;margin-top:4px">' +
    "Formula " + esc(f.id) + (app && app !== f.id ? " (this app has " + esc(app) + ")" : "") + ". A game counts as the same when its saved inputs give the app's own numbers again: every pick within " + num(tol.picks) + " points, because the 6,000 simulated games alone move a number that much. The goal is 99%." +
    (f.games > f.same ? "<br>Not the same: " + num(why.formula) + " games by the formula, " + num(why.picks) + " by a pick." : "") +
    (markets.length ? "<br>" + markets.map(function (k) { return esc(MARKET_NAME[k]) + " " + num(par[k].withinTolerance) + "/" + num(par[k].n); }).join(" · ") : "") +
    (versions ? '<div style="margin-top:5px">' + versions + "</div>" : "") +
    (s.games ? '<div style="margin-top:5px">The simulation also adds points from the app\'s own earlier misses. Over ' + num(s.games) + " finished games this made the miss " + (s.missChange > 0 ? num(s.missChange) + " points bigger" : num(Math.abs(s.missChange)) + " points smaller") + " a game (95%: " + num((s.ci || [])[0]) + " to " + num((s.ci || [])[1]) + ").</div>" : "") +
    (old.old && old.old.games || old.live && old.live.games ? '<div style="color:#99a8ba;margin-top:5px">Games saved without their inputs are put together from their lists of scores: typical gap ' + num(old.old && old.old.typicalMiss) + " points until 16 Dec (" + num(old.old && old.old.games) + " games), " + num(old.live && old.live.typicalMiss) + " since then (" + num(old.live && old.live.games) + "). Only the difference between two settings is taken from them.</div>" : "") + "</div></details>";
}
/* Design: how far the private brain on the server is with its own test (shared/brain-watch.js); it changes no pick */
function brainHtml() {
  var R; try { R = window.engineBrain.rows().concat(window.engineSwitches.rows()); } catch (_e) { return ""; }
  return '<details data-evk="brain" style="margin-top:8px"><summary style="cursor:pointer;font-weight:800">The brain on the server' + (R.length > 1 ? ": " + (/^PROVEN/.test(R[0][1]) ? "proven" : "testing") + ", " + esc(R[1][1]) + " games" : "") + '</summary><div style="font-size:11px;margin-top:4px">' + R.map(function (x) { return '<div style="display:flex;justify-content:space-between;gap:12px;border-top:1px solid #1d2c44;padding:4px 0"><span style="color:#99a8ba">' + esc(x[0]) + '</span><span style="text-align:right">' + esc(x[1]) + "</span></div>"; }).join("") + "</div></details>";
}
/* Design: What the stored past seasons say about the live formula, one line per market, and how much nearer another setting would have been. */
function backtestHtml(r) {
  var p = r && r.past || state.server && state.server.past;
  if (!p || !p.markets) return "";
  var num = function (v) { return v == null || !isFinite(v) ? "NaN" : esc(Number(v).toLocaleString()); }, day = function (t) { return Number(t) > 0 ? esc(new Date(Number(t)).toLocaleDateString()) : "NaN"; };
  var names = Object.assign({}, MARKET_NAME, { winner: "Margin of the two teams" }), ft = p.markets.ft, line = function (v, head) { return '<div style="display:grid;grid-template-columns:3fr 2fr 2fr 3fr;gap:6px;border-top:1px solid #1d2c44;padding:4px 0' + (head ? ";color:#99a8ba" : "") + '">' + v.map(function (t) { return "<span>" + t + "</span>"; }).join("") + "</div>"; };
  var rows = Object.keys(names).filter(function (k) { return p.markets[k]; }).map(function (k) {
    var x = p.markets[k], d = Number(x.d2);
    return line([esc(names[k]), num(x.n), num(x.miss), d ? num(Math.abs(d)) + (d < 0 ? " nearer" : " further off") : "NaN"]);
  }).join("");
  return '<details data-evk="past" style="margin-top:6px"><summary style="cursor:pointer;font-weight:800">Past seasons played again (' + num(p.games) + " games of " + num(p.leagues) + ' competitions)</summary><div style="font-size:11px;margin-top:4px">' +
    "Every stored game since " + day(p.fromMs) + " is predicted again with only what was known before it began, then held against the final score. Formula " + esc(p.formula) + ", last played again on " + day(p.atMs) + "." + (p.current === false ? " The live formula has changed since; the next run plays the seasons again." : "") +
    '<div style="margin-top:6px">' + line(["Market", "Games", "Formula misses by", "Best other setting*"], true) + rows + "</div>" +
    '<div style="color:#99a8ba;margin-top:5px">* The setting that was best on the seasons before ' + day(p.laterFromMs) + ", judged only on the games since." + (ft && ft.cfg ? " Full game: " + esc(cfgText(ft.cfg)) + "." : "") + " A new formula setting goes live only when it also wins here.</div></div></details>";
}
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
var prevRender = window.renderConfigsPanel;
window.renderConfigsPanel = function () {
  var out;
  if (typeof prevRender === "function") out = prevRender.apply(this, arguments);
  render();
  pullServer(false);
  return out;
};
window.bbEvidence = {
  run: run,
  render: render,
  pullServer: pullServer,
  report: current,
  download: function () {
    try {
      var r = current();
      if (!r) return;
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: "application/json" }));
      a.download = "evidence-report-" + new Date(Number(r.generatedAtMs)).toISOString().slice(0, 19).replace(/[:T]/g, "-") + ".json";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); a.remove(); } catch (_e) {} }, 2000);
    } catch (_e) {}
  },
  state: function () { return { running: state.running, lastError: state.lastError, localAt: state.local && state.local.generatedAtMs, serverAt: state.server && state.server.generatedAtMs }; }
};
if (window.__bbShadowRun !== true) {
  setTimeout(function () { run(false); }, 120000);
  setInterval(function () { run(false); }, EVERY_MS);
}
})();
