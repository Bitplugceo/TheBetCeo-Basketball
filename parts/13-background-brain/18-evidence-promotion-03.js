/* PART of index.html. */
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
