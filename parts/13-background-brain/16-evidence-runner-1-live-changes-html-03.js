/* PART of index.html. Inside bbEvidenceRunnerInstall, piece 1 of 3. */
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
