/* PART of index.html. */
/* LOCKED INPUT bbAutoHandicapFallback: owner order, do not change. */
function bbAutoHandicapFallback(markets, home, away) {
try {
const cands = [];
(markets || []).forEach(function(m) {
if (!m || String(m.id) !== "223" && String(m.id) !== "16" || m.status == null || Number(m.status) !== 0) return;
if (bbSportyIsEstimatedMarket(m)) return;
const spec = String(m.specifier || "");
if (bbSportyPartSpecifier(spec)) return;
const d = String(m.desc || m.name || m.description || "").toLowerCase();
if (/\b(team|player|first|second|half|quarter|period|1h|2h|q[1-4]|odd|even)\b/.test(d)) return;
const ps = bbSportyParseHandicapSpecifier(spec);
if (!ps.ok) return;
const sp = bbSportySidePrices(m, home, away);
if (!(Number(sp.home) > 1 && Number(sp.away) > 1)) return;
cands.push({
line: ps.line,
score: Math.abs(Math.log(sp.home / sp.away))
});
});
if (!cands.length) return null;
cands.sort(function(a, b) {
return a.score - b.score || Math.abs(a.line) - Math.abs(b.line) || a.line - b.line;
});
return { line: bbHalfLine(cands[0].line), score: cands[0].score };
} catch (_e) {
return null;
}
}
/* END LOCKED INPUT */
const BB_AUTO_FIELD_MARKET_IDS = {
ftMarket: [ "225" ],
h1Market: [ "68" ],
teamAMarket: [ "227" ],
teamBMarket: [ "228" ],
h1TeamAMarket: [ "69" ],
h1TeamBMarket: [ "70" ],
q1Market: [ "236" ],
q2Market: [ "236" ],
q3Market: [ "236" ],
q4Market: [ "236" ],
hcpMarket: [ "223", "16" ]
};
function bbAutoInventory(markets) {
bbHcpListNote(markets);
const ids = {};
(markets || []).forEach(function(m) {
const k = String(m && m.id);
ids[k] = (ids[k] || 0) + 1;
const desc = String(m && (m.desc || m.name) || "").toLowerCase().replace(/[\u2013\u2014]/g, "-").replace(/\s+/g, " ").trim();
if (k === "236" && !/\bhome\b|\baway\b|\bteam\b/.test(desc)) {
const tag = /quarternr=(\d)/i.exec(String(m && m.specifier || "")), dm = /^(?:(1st|first|2nd|second|3rd|third|4th|fourth)\s+quarter|quarter\s+([1-4])|q([1-4]))\s*[-:]?\s*(?:over\/under|total|o\/u|total points)$/.exec(desc);
const ord = { "1st": "1", first: "1", "2nd": "2", second: "2", "3rd": "3", third: "3", "4th": "4", fourth: "4" }, qn = tag ? tag[1] : dm ? ord[dm[1]] || dm[2] || dm[3] : "";
if (qn) ids["236:" + qn] = (ids["236:" + qn] || 0) + 1;
}
});
return {
count: (markets || []).length,
ids: ids
};
}
/* LOCKED INPUT bbAutoFieldShown: owner order, do not change. */
function bbAutoFieldShown(el) {
try {
if (!el || el.disabled || el.readOnly) return false;
for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
if (n.classList && n.classList.contains("section-body")) continue;
if (n.hidden || getComputedStyle(n).display === "none") return false;
}
return true;
} catch (_e) {
return true;
}
}
/* END LOCKED INPUT */
/* Design: every pick stands on the bookmaker's main line (the owner's order of 22 Dec 2026: no buffer, no forced picks). Nothing moves a pick to a safer line, and what is
   NO PLAY on the main line stays NO PLAY. Only a main line that is a whole number still gives half a point: before the side is known it is read as the .5 line above it
   (UNDER 155 -> 155.5), so an OVER pick on it takes the .5 line below (OVER 155 -> 154.5). */
const BB_BUFFER_MARKETS = { ft: "ftMarket", h1: "h1Market", h2: "h2Market", team_a: "teamAMarket", team_b: "teamBMarket", h1_team_a: "h1TeamAMarket", h1_team_b: "h1TeamBMarket", q1: "q1Market", q2: "q2Market", q3: "q3Market", q4: "q4Market", q1_team_a: "teamAQ1Market", q1_team_b: "teamBQ1Market", hq: "hqMarket", lq: "lqMarket" };
/* the list holds the whole number under the line but not the line itself: the .5 line was made from it */
function bbWholeLineOver(rec, line) {
var list = rec && Array.isArray(rec.ladder) ? rec.ladder : [], has = function(v) { return list.some(function(x) { return x && Math.abs(Number(x.line) - v) < 1e-6; }); };
return has(line - .5) && !has(line) ? line - 1 : null;
}
function bbBufferStashRecord(league, mk) {
try {
var stash = window.__bbLineStash, v = window.__bbSportyVerifiedEvent, fs = document.getElementById("fixtureSelect");
var fv = String(fs && fs.value || ""), id = BB_BUFFER_MARKETS[mk];
if (!stash || !v || !id || !fv || String(v.fixture) !== fv || String(v.league) !== String(league || "")) return null;
var best = null;
Object.keys(stash).forEach(function(k) {
var e = stash[k];
if (!e || String(e.eventId) !== String(v.eventId) || String(e.fixture) !== fv || !e.lines || !e.lines[id]) return;
if (!best || Number(e.at) > Number(best.at)) best = e;
});
return best ? { entry: best, rec: best.lines[id] } : null;
} catch (_e) { return null; }
}
const BB_BUFFER_SIM_FIELDS = [ "winProbability", "pushProbability", "lossProbability", "decisiveWinProbability", "fullMarketSimulation", "simulationProbability", "simulationN", "simulationSource", "simulationVersion", "probabilitySource", "probabilityModel", "modelType", "winProbabilityRaw", "omegaCalibrated", "confidenceTrace", "simulationSettlementStatus", "simulationProjectionScope", "overtimeSettlementScope" ];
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
function bbBufferLadderOf(markets, q) {
if (!q || q.mid == null || !Array.isArray(markets)) return [];
var mid = String(q.mid), base = String(q.specifier || "").replace(/total=-?[\d.]+/, "total=*");
if (base.indexOf("total=*") < 0) return [];
var mainM = null, near = Infinity;
/* the main line's own market, or, for a .5 line made from a whole number, the market of the line next to it */
markets.forEach(function(m) {
var sp = String(m && m.specifier || ""), mt = /total=(-?[\d.]+)/.exec(sp), off = mt ? Math.abs(Number(mt[1]) - Number(q.line != null ? q.line : (/total=(-?[\d.]+)/.exec(String(q.specifier || "")) || [])[1])) : NaN;
if (m && String(m._rid != null ? m._rid : m.id) === mid && sp.replace(/total=-?[\d.]+/, "total=*") === base && off < near) { near = off; mainM = m; }
});
var seen = {}, out = [];
markets.forEach(function(m) {
/* Design: a fully suspended market still lists its lines, so its own ladder is used; a live market never steps onto a suspended line */
if (!m || String(m._rid != null ? m._rid : m.id) !== mid || m.suspended === true && !(mainM && mainM.suspended === true)) return;
if (typeof bbSportyIsEstimatedMarket === "function" && bbSportyIsEstimatedMarket(m)) return;
var sp = String(m.specifier || "");
if (sp.replace(/total=-?[\d.]+/, "total=*") !== base) return;
var mt = /total=(-?[\d.]+)/.exec(sp), ln = mt ? Number(mt[1]) : NaN;
if (!Number.isFinite(ln) || seen[ln]) return;
seen[ln] = 1;
out.push({ line: ln, specifier: sp });
});
out.sort(function(a, b) { return a.line - b.line; });
return out;
}
const BB_AUTO_MANUAL_ONLY = { teamAQ1Market: 1, teamBQ1Market: 1, hqMarket: 1, lqMarket: 1 };
/* the handicap line of Team A and the price of each side, for the engine only */
function bbHcpPrices(markets, data, swapped) {
try { var h = bbSportyResolveHandicapLine(markets, data.homeTeamName, data.awayTeamName, NaN); if (!h || h.suspended || !Number.isFinite(Number(h.line))) return null;
return { line: swapped ? 0 - h.line : Number(h.line), a: PriceRule.price(swapped ? h.awayPrice : h.homePrice), b: PriceRule.price(swapped ? h.homePrice : h.awayPrice) }; } catch (_e) { return null; }
}
/* the price of each pick at its own line; without a price, or when the price does not pay, it is NO PLAY (shared/price-rule.js). The chance is the one the pick is played on */
function bbPricePass(picks, league) {
var n = 0, now = null, e = null;
if (!Array.isArray(picks)) return 0;
now = bbLineStashNow(league); e = now.e;
if (!e) { picks.forEach(function(p) { bbAttachMissingReceipt(p, now.why); if (p && p.isMore !== true) n += bbPriceStop(p, NaN); }); return n; }
picks.forEach(function(p) {
if (!p || typeof p !== "object" || p.isMore === true) return; /* those bring their own price (parts/08-engine/36-more-markets.js) */
var mk = String(p.marketKey || "").toLowerCase(), play = !/^(NO PLAY|NAN|—|)$/i.test(String(p.pick || p.displayPick || "").trim()), text = String(play ? p.pick || p.displayPick : p.blockedPick || "").toUpperCase();
var ln = Number(p.displayLineUsed != null && p.displayLineUsed !== "" ? p.displayLineUsed : p.line), paid = null, opposite = null, receiptSide = "", outcomeId = null, marketId = null, specifier = null, mainLine = null, reason = "PRICE_NOT_PUBLISHED";
if (!Number.isFinite(ln) || p.line == null) { bbAttachMissingReceipt(p, "LINE_MISSING"); n += bbPriceStop(p, NaN); return; }
if (mk === "handicap") {
var a = /\bTEAM A\b/.test(text), b = /\bTEAM B\b/.test(text);
receiptSide = a && !b ? "home" : b && !a ? "away" : "";
if (!receiptSide) reason = "SIDE_UNKNOWN";
else if (!e.hcp) reason = "HANDICAP_NOT_IN_STASH";
else if (Math.abs(Math.abs(ln) - Math.abs(e.hcp.line)) >= 1e-6) reason = "LINE_NOT_IN_LADDER";
else { paid = a ? e.hcp.a : e.hcp.b; opposite = a ? e.hcp.b : e.hcp.a; marketId = "223"; specifier = "hcp=" + e.hcp.line; mainLine = true; }
} else if (mk === "w_ou") { /* the winner with the total: one price for both together (292), only at exactly this total */
var w = bbWouPrice(e, ln, text); receiptSide = w.side; reason = w.reason; paid = w.price; marketId = w.marketId; specifier = w.specifier; outcomeId = w.outcomeId; mainLine = w.price === null ? null : true;
} else {
var rec = e.lines[BB_BUFFER_MARKETS[mk]], row = rec && (Math.abs(Number(rec.line) - ln) < 1e-6 ? rec : (rec.ladder || []).filter(function(x) { return Math.abs(Number(x.line) - ln) < 1e-6; })[0]), side = /\bOVER\b/.test(text) ? "12" : /\bUNDER\b/.test(text) ? "13" : "";
receiptSide = side === "12" ? "over" : side === "13" ? "under" : "";
if (!rec) reason = "MARKET_NOT_IN_STASH";
else if (!row) reason = "LINE_NOT_IN_LADDER";
else if (!side) reason = "SIDE_UNKNOWN";
else {
paid = PriceRule.of(e.prices, rec.marketId, row.specifier, side);
opposite = PriceRule.of(e.prices, rec.marketId, row.specifier, side === "12" ? "13" : "12");
marketId = String(rec.marketId == null ? "" : rec.marketId); specifier = String(row.specifier || ""); outcomeId = side; mainLine = row === rec;
}
}
p.paid = paid;
var from = mk === "handicap" ? e.hcpFrom : mk === "w_ou" ? w.from : rec; /* each line knows its bookmaker and the time it was read */
p.priceReceipt = bbMakePriceReceipt({ book: from && from.book ? bbReceiptBook(from.book) : bbReceiptBook(e.provider), marketKey: mk, marketId: marketId, specifier: specifier, outcomeId: outcomeId, side: receiptSide, line: ln, price: paid, oppositePrice: opposite, mainLine: mainLine, quoteAt: Number(from && (from.quoteAt || from.book && from.at)) || Number(e.at) || null, sourceRoute: String(e.provider || "line-stash"), eventId: String(e.eventId || ""), reason: reason });
p.shadowPrice = null; if (paid === null && typeof bbShadowPrice === "function") { try { p.shadowPrice = bbShadowPrice(e, mk, ln, text); } catch (_sp) {} }
var push = Number(p.pushProbability) || 0, own = p.bbCentreOn !== true && bbStrictFinite(p.bbEvOldWin) ? Number(p.bbEvOldWin) : bbStrictFinite(p.winProbability) ? Number(p.winProbability) / Math.max(1e-9, 1 - push) : NaN;
n += bbPriceStop(p, own); bbValueLetter(p, own);
});
return n;
}
/* Design (owner's yes of 31 December 2026 to the plan): with the honest chance the letter says what the pick is worth at its price and how sure that is, no longer how often it should come: A stays worth
   its price even at the low end of the chance, B is worth 2% or more, C less. In 11,059 past NBA picks the letters of the bare chance said nothing: A brought back 92.6, B 100.0, C 94.7 of 100 */
function bbValueLetter(p, own) {
if (!p || p.bbCentreOn !== true || /^(NO PLAY|NAN|—|)$/i.test(String(p.pick || p.displayPick || "").trim())) return ""; var paid = PriceRule.price(p.paid); if (paid === null || !Number.isFinite(own) || typeof bbSetFinalConfidenceGrade !== "function") return "";
return bbSetFinalConfidenceGrade(p, bbStrictFinite(p.bbChanceLow) && Number(p.bbChanceLow) * paid > 1 ? "A" : own * paid >= 1.02 ? "B" : "C");
}
/* 1: it was a pick, and its price stops it */
function bbPriceStop(p, own) {
if (!p || /^(NO PLAY|NAN|—|)$/i.test(String(p.pick || p.displayPick || "").trim())) return 0;
var why = PriceRule.stops(own, p.paid); if (!why) return 0;
p.blockedPick = p.pick; p.pick = "NO PLAY"; p.displayPick = "NO PLAY"; p.bufferedPickText = "NO PLAY"; p.predictionText = "NO PLAY"; p.noPlayReason = why; p.whyPick = why;
p.isLock = false; p.lockRestricted = true; p.status = "NO PLAY"; p.noPlay = true; p.note = null; p.intelligenceNote = null; p.reconNote = null;
if (typeof bbSetFinalConfidenceGrade === "function") bbSetFinalConfidenceGrade(p, null);
return 1;
}
/* the words of a winner-and-total pick, "TEAM A & OVER" with TEAM A as the home team; "" when the team or the side is not said */
function bbWouWords(p) {
var all = [p && p.sel, p && p.originalPredictionText, p && p.pick].map(function(x) { return /\bTEAM ([AB])\b\s*&\s*(OVER|UNDER)\b/i.exec(String(x == null ? "" : x)); }).filter(Boolean)[0];
if (all) return "TEAM " + all[1].toUpperCase() + " & " + all[2].toUpperCase();
var s = String(p && p.side || "").toLowerCase(), t = /^(home|team_a|a)$/.test(s) ? "A" : /^(away|team_b|b)$/.test(s) ? "B" : "", d = /&\s*(OVER|UNDER)\b/i.exec(String(p && p.pick || "")) || /^(over|under)$/i.exec(String(p && p.wouDir || ""));
return t && d ? "TEAM " + t + " & " + d[1].toUpperCase() : "";
}
/* what SportyBet books it with, out of the lines of now: only at exactly this total and only when both together have a price; turned: the bookmaker names the away team first */
function bbWouBook(ev, turned, line, words) {
var w = bbWouPrice({ more: ev && ev.more, swapped: turned === true }, Number(line), String(words || "")), id = (/(\d{1,12})$/.exec(String(ev && (ev.sbEventId || ev.eventId || ev.id) || "")) || [])[1];
return w.price !== null && id ? { eventId: "sr:match:" + id, marketId: w.marketId, specifier: w.specifier, outcomeId: w.outcomeId } : null;
}
/* winner and total in one bet: 973 home and over, 974 away and over, 975 home and under, 976 away and under */
function bbWouPrice(e, line, text) {
var none = function(reason, side) { return { side: side || "", reason: reason, price: null, marketId: null, specifier: null, outcomeId: null, from: null }; }, a = /\bTEAM A\b/.test(text), b = /\bTEAM B\b/.test(text), over = /\bOVER\b/.test(text), under = /\bUNDER\b/.test(text);
if (a === b || over === under) return none("SIDE_UNKNOWN"); var side = (a ? "home" : "away") + "_" + (over ? "over" : "under"), rows = (Array.isArray(e.more) ? e.more : []).filter(function(m) { return m && String(m.id) === "292"; }); if (!rows.length) return none("MARKET_NOT_IN_STASH", side);
var m = rows.filter(function(x) { var t = /total=(-?[\d.]+)/.exec(String(x.specifier || "")); return !!t && Math.abs(Number(t[1]) - line) < 1e-6; })[0]; if (!m) return none("LINE_NOT_IN_LADDER", side);
var first = a !== (e.swapped === true), id = String(973 + (over ? 0 : 2) + (first ? 0 : 1)), price = PriceRule.of(PriceRule.list([m]), "292", m.specifier, id);
return { side: side, reason: "PRICE_NOT_PUBLISHED", price: price, marketId: "292", specifier: String(m.specifier || ""), outcomeId: id, from: m };
}
/* Price receipt (owner's order of 30 Dec 2026): every pick keeps the book, market,
   line, both prices and quote time it was made against, or PRICE_MISSING with the
   reason. Engine-only: no page shows it (locked #32). Since her order of 31 Dec 2026
   a pick without a price is NO PLAY. */
function bbReceiptBook(provider) {
var p = String(provider || "").toLowerCase();
if (p.indexOf("sporty") >= 0) return "sportybet";
return p || "unknown";
}
function bbReceiptScope(marketKey) {
var mk = String(marketKey || "").toLowerCase();
if (mk === "ft" || mk === "handicap" || mk === "w_ou") return "full_game";
if (mk === "h1" || mk.indexOf("h1_") === 0) return "first_half";
if (mk === "h2") return "second_half";
var q = /^q([1-4])/.exec(mk); if (q) return "quarter_" + q[1];
if (mk === "hq") return "highest_quarter";
if (mk === "lq") return "lowest_quarter";
return mk || "unknown";
}
/* LOCKED NOTE #92: fixed for good, do not review or change. See LOCKED-NOTES.md. */
function bbMakePriceReceipt(x) {
var now = Date.now(), quoteAt = Number(x && x.quoteAt) > 0 ? Number(x.quoteAt) : null;
var price = PriceRule.price(x && x.price), opposite = PriceRule.price(x && x.oppositePrice);
return {
v: 1,
status: price !== null ? "PRICED" : "PRICE_MISSING",
reason: price !== null ? null : String(x && x.reason || "PRICE_NOT_PUBLISHED"),
book: String(x && x.book || "unknown"),
marketKey: String(x && x.marketKey || ""),
scope: bbReceiptScope(x && x.marketKey),
marketId: x && x.marketId != null && String(x.marketId) !== "" ? String(x.marketId) : null,
specifier: x && x.specifier ? String(x.specifier) : null,
outcomeId: x && x.outcomeId != null ? String(x.outcomeId) : null,
side: String(x && x.side || ""),
line: Number.isFinite(Number(x && x.line)) && x && x.line != null ? Number(x.line) : null,
price: price,
oppositePrice: opposite,
mainLine: x && typeof x.mainLine === "boolean" ? x.mainLine : null,
quoteAt: quoteAt,
capturedAt: now,
snapshotAgeMs: quoteAt ? Math.max(0, now - quoteAt) : null,
sourceRoute: String(x && x.sourceRoute || "unknown"),
eventId: String(x && x.eventId || "")
};
}
/* two prices tell something only about the same bet: the same known bookmaker, line and side. A price of another line is another bet */
function bbSameBetPrice(a, b) {
return !!a && !!b && !!a.book && a.book !== "unknown" && a.book === b.book && bbStrictFinite(a.line) && bbStrictFinite(b.line) && Math.abs(Number(a.line) - Number(b.line)) < 1e-6 && (!a.side || !b.side || String(a.side).toLowerCase() === String(b.side).toLowerCase());
}
function bbAttachMissingReceipt(p, reason) {
if (!p || typeof p !== "object") return;
if (p.priceReceipt && p.priceReceipt.status === "PRICED") return;
var text = String(p.pick || p.displayPick || "").toUpperCase();
p.priceReceipt = bbMakePriceReceipt({ book: "unknown", marketKey: p.marketKey, side: /\bOVER\b/.test(text) ? "over" : /\bUNDER\b/.test(text) ? "under" : /\bTEAM A\b/.test(text) ? "home" : /\bTEAM B\b/.test(text) ? "away" : "", line: p.displayLineUsed != null ? p.displayLineUsed : p.line, price: null, oppositePrice: null, quoteAt: null, sourceRoute: "none", reason: reason });
}
