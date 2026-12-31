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
