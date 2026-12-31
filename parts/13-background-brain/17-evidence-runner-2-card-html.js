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
