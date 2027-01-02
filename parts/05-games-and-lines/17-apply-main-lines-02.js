/* PART of index.html. */
function bbBufferSimTrial(p, pickText) {
try {
var sim = typeof window !== "undefined" ? window.__bbUnifiedMarketSimulation : null;
if (!sim || sim.ok !== true || typeof bbApplyUnifiedSimulationToPick !== "function") return String(p.modelType || "") === "unified_full_market_simulation" ? false : null;
var t = Object.assign({}, p, { pick: pickText, displayPick: pickText });
t.confidenceTrace = Object.assign({}, p.confidenceTrace || {});
delete t.fullMarketSimulation; delete t.winProbabilityRaw; delete t.omegaCalibrated;
bbApplyUnifiedSimulationToPick(t, sim);
if (String(t.pick || "") !== pickText || !bbStrictFinite(t.winProbability)) return false;
var v = typeof bbVerifyUnifiedSimulationProvenance === "function" ? bbVerifyUnifiedSimulationProvenance(t) : { ok: false };
return v && v.ok ? t : false;
} catch (_e) { return false; }
}
/* the handicap half point on the pick's own side; every number of the pick moves with the line */
function bbApplyOwnHandicapLine(p, league) {
if (p.fullModel === false || p.projectionOnly === true || p.note || !/^TEAM [AB]\b/.test(String(p.pick || ""))) return false;
var line = Number(p.line), side = String(p.side || "").toLowerCase(), to = bbHcpOwnLine(line, side), edge = Number(p.edge);
if (to === null || !Number.isFinite(edge)) return false;
var by = to - line, dec = getMarginPick(edge + by, league, "handicap");
if (dec.pick !== (side === "home" ? "HOME" : "AWAY")) return false;
var own = side === "home" ? to : -to, txt = "TEAM " + (side === "home" ? "A " : "B ") + (own > 0 ? "+" : "") + own, t = Object.assign({}, p, { line: to, edge: edge + by, pick: txt });
[ "displayLineUsed", "decisionLine", "trackerLine" ].forEach(function(k) { if (p[k] != null) t[k] = to; });
[ "rawEdge", "displayEdge" ].forEach(function(k) { if (bbStrictFinite(p[k])) t[k] = Number(p[k]) + by; });
var sim = bbBufferSimTrial(t, txt), oc = sim ? null : bbSignalOutcomeProbabilities(selectedSideEdgeForProbability(t.edge, side), league, "handicap", to, side);
if (sim === false || !sim && !(oc && Number.isFinite(oc.win))) return false;
[ "line", "edge", "displayLineUsed", "decisionLine", "trackerLine", "rawEdge", "displayEdge" ].forEach(function(k) { if (t[k] !== undefined) p[k] = t[k]; });
p.pick = txt; p.displayPick = txt;
if (Number.isFinite(Number(dec.threshold))) p.effectiveThreshold = Number(dec.threshold);
if (sim) BB_BUFFER_SIM_FIELDS.forEach(function(k) { if (sim[k] === undefined) delete p[k]; else p[k] = sim[k]; });
else { p.winProbability = oc.win; p.pushProbability = oc.push || 0; p.lossProbability = oc.loss; }
p.confidenceFinalized = false;
bbSetFinalConfidenceGrade(p, resolveConfidenceGradeFromWinProbability(p.winProbability, league, "handicap"));
p.whyPick = String(p.whyPick || "") + " The bookmaker's line is a whole number, so the pick takes " + (own > 0 ? "+" : "") + own + ".";
return true;
}
/* Winner & Total: the total's OVER takes the half point on its own side, like the full game pick */
function bbApplyOwnWouLine(p, league) {
if (p.fullModel === false || p.projectionOnly === true || p.note || !/^TEAM [AB] & OVER$/.test(String(p.pick || ""))) return false;
/* LOCKED NOTE #5: chosen by the owner, see LOCKED-NOTES.md. */
var line = Number(p.line), edge = Number(p.edge), typed = (window.__bbTypedWhole || {}).ftMarket, found = bbBufferStashRecord(league, "ft"), to = null;
if (!Number.isFinite(line) || !Number.isFinite(edge)) return false;
if (typed && typed.fixture === bbHcpFixture() && Math.abs(typed.used - line) < 1e-6) to = typed.whole - .5;
else if (found && found.rec && bbHalfOfWhole(found.rec.line, line)) to = Number(found.rec.line) - .5;
else if (found && found.rec && Math.abs(Number(found.rec.line) - line) <= 1e-6) to = bbWholeLineOver(found.rec, line);
if (to === null) return false;
var t = Object.assign({}, p, { line: to, edge: edge + 1, displayLineUsed: to, decisionLine: to, trackerLine: to }), sim = bbBufferSimTrial(t, p.pick);
if (!sim) return false;
[ "line", "edge", "displayLineUsed", "decisionLine", "trackerLine" ].forEach(function(k) { p[k] = t[k]; });
[ "rawEdge", "displayEdge" ].forEach(function(k) { if (bbStrictFinite(p[k])) p[k] = Number(p[k]) + 1; });
BB_BUFFER_SIM_FIELDS.forEach(function(k) { if (sim[k] === undefined) delete p[k]; else p[k] = sim[k]; });
p.confidenceFinalized = false;
bbSetFinalConfidenceGrade(p, resolveConfidenceGradeFromWinProbability(bbConditionalWinProbability(Number(p.winProbability), p.pushProbability), league, "w_ou", p));
p.whyPick = String(p.whyPick || "") + " The bookmaker's line is a whole number, so OVER takes " + to + ".";
return true;
}
function bbApplyMainLines(picks, league) {
if (!Array.isArray(picks)) return 0;
var half = 0;
picks.forEach(function(p) {
try {
if (!p || typeof p !== "object") return;
var mk = String(p.marketKey || "").toLowerCase();
if (mk === "handicap") { if (bbApplyOwnHandicapLine(p, league)) half++; return; }
if (mk === "w_ou") { if (bbApplyOwnWouLine(p, league)) half++; return; }
if (!BB_BUFFER_MARKETS[mk]) return;
/* this stamp tells the learner that the line is the main line */
if (!p.bbBufV) { p.bbBufV = "BB-BUFFER-LINE-V1"; p.bbBufSteps = 0; p.bbBufAt = Date.now(); } else return;
if (p.fullModel === false || p.projectionOnly === true || p.note || !/^OVER\b/i.test(String(p.pick || ""))) return;
var line = Number(p.displayLineUsed != null ? p.displayLineUsed : p.line), edge = Number(p.edge);
if (!Number.isFinite(line) || !Number.isFinite(edge) || Math.abs(line - Number(p.line)) > 1e-6) return;
var typed = (window.__bbTypedWhole || {})[BB_BUFFER_MARKETS[mk]], found = bbBufferStashRecord(league, mk), to = null;
if (typed && typed.fixture === bbHcpFixture() && Math.abs(typed.used - line) < 1e-6) to = typed.whole - .5;
else if (found && found.rec && bbHalfOfWhole(found.rec.line, line)) to = Number(found.rec.line) - .5;
else if (found && found.rec && Math.abs(Number(found.rec.line) - line) <= 1e-6) to = bbWholeLineOver(found.rec, line);
var txt = "OVER " + to;
if (to === null) return;
var t = Object.assign({}, p, { line: to, displayLineUsed: to, decisionLine: to, trackerLine: to, edge: edge + 1, pick: txt });
t.rawEdge = bbStrictFinite(p.rawEdge) ? Number(p.rawEdge) + 1 : p.rawEdge;
t.displayEdge = bbStrictFinite(p.displayEdge) ? Number(p.displayEdge) + 1 : t.edge;
var ev = bbEvalForPick(t, league);
var own = Number(p.bbEvThreshold) > 0;
if (!own && (!ev || !ev.ok || !/^OVER\b/i.test(String(ev.pick || "")) || !bbStrictFinite(ev.p))) return;
var sim = bbBufferSimTrial(t, txt);
if (sim === false) return;
[ "line", "displayLineUsed", "decisionLine", "trackerLine", "edge", "rawEdge", "displayEdge" ].forEach(function(k) { p[k] = t[k]; });
p.pick = txt; p.displayPick = txt; p.bufferedPickText = txt;
if (own) p.effectiveThreshold = Number(p.bbEvThreshold); else if (Number.isFinite(Number(ev.threshold))) p.effectiveThreshold = Number(ev.threshold);
if (sim) BB_BUFFER_SIM_FIELDS.forEach(function(k) { if (sim[k] === undefined) delete p[k]; else p[k] = sim[k]; });
else { p.winProbability = Number(ev.p); if (Number(p.line) % 1) { p.pushProbability = 0; p.lossProbability = Math.max(0, 1 - p.winProbability); } else if (bbStrictFinite(ev.push) && bbStrictFinite(ev.loss)) { p.pushProbability = Number(ev.push); p.lossProbability = Number(ev.loss); } else { delete p.pushProbability; delete p.lossProbability; } /* on a whole line the chance of a push is not known here */ }
p.confidenceFinalized = false;
bbSetFinalConfidenceGrade(p, resolveConfidenceGradeFromWinProbability(p.winProbability, league, mk));
half++;
} catch (_be) {}
});
return half;
}
