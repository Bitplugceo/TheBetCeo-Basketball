/* PART of index.html. */
function isTrackerSupportedLeague(league) {
const k = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
return (typeof isAutoFetchLeague === "function" ? isAutoFetchLeague(k) : false) || typeof bbIsGenericSrFallbackLeague === "function" && bbIsGenericSrFallbackLeague(k);
}
function isWinnerMarketKey(mk) {
return String(mk || "").toLowerCase() === "winner";
}
/* the markets of shared/more-markets.js settled by hand: the points of that part of the game, one number, or YES or NO */
function bbMoreManual(mk, text) {
const d = MoreMarkets.def(mk), s = String(text == null ? "" : text).trim(), pair = /^(\d{1,3})\s*[-–:]\s*(\d{1,3})$/.exec(s), q = /^q([1-4])$/.exec(d.part || "");
if (d.kind === "yes") return /^yes$/i.test(s) ? { q: [ [ 1, 0 ], [ 1, 0 ], [ 1, 0 ], [ 1, 0 ] ] } : /^no$/i.test(s) ? { q: [ [ 1, 0 ], [ 0, 1 ], [ 1, 0 ], [ 1, 0 ] ] } : null;
if (d.stat) return /^\d{1,3}$/.test(s) ? { stat: { [d.stat]: Number(s) } } : null;
if (!pair) return null;
const two = [ Number(pair[1]), Number(pair[2]) ];
return q ? { q: [ 0, 1, 2, 3 ].map(i => i === Number(q[1]) - 1 ? two : [ 0, 0 ]) } : { [d.part]: two };
}
function manualSettlePlaceholder(pick) {
const mk = String(pick && (pick.marketKey || pick.snapshot?.marketKey) || "").toLowerCase();
if (MoreMarkets.has(mk)) return MoreMarkets.def(mk).kind === "yes" ? "YES or NO" : MoreMarkets.def(mk).stat ? "12" : "25-20";
if (isWinnerMarketKey(mk)) return "HOME/AWAY";
if (mk === "team_a" || mk === "team_b") return "84-82";
if (mk === "h1" || mk === "h1_team_a" || mk === "h1_team_b") return "42-40";
if (/^q[1-4]$/.test(mk)) return "44";
if (mk === "h2") return "82";
if (/^q1_team_[ab]$/.test(mk)) return "22";
if (mk === "hq") return "52";
if (mk === "lq") return "37";
return "84-82";
}
function manualSettleMarketLabel(pick) {
const name = String(pick && pick.marketName || pick && pick.marketKey || "Pick").split("<")[0].trim();
const pred = String(pick && pick.predictionText || "").trim();
return pred ? name + " · " + pred : name;
}
function combineManualTeamScores(rawA, rawB) {
const a = String(rawA == null ? "" : rawA).trim(), b = String(rawB == null ? "" : rawB).trim();
if (!a && !b) return "";
if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return null;
const na = Number(a), nb = Number(b);
if (!Number.isSafeInteger(na) || !Number.isSafeInteger(nb) || na < 0 || nb < 0) return null;
return na + " - " + nb;
}
function normalizeManualSettleValue(pick, raw) {
const s = String(raw == null ? "" : raw).trim();
if (!s) return "";
const _singleMk = String(pick && (pick.marketKey || pick.snapshot?.marketKey) || "").toLowerCase();
if (MoreMarkets.has(_singleMk)) return bbMoreManual(_singleMk, s) ? s.toUpperCase().replace(/\s*[-–:]\s*/, " - ") : null;
if (/^\d+$/.test(s) && /^(?:h2|q[1-4]|hq|lq|q1_team_[ab])$/.test(_singleMk)) {
const n = Number(s);
return Number.isSafeInteger(n) ? String(n) : null;
}
if (/^\d+\s*[-–:]\s*\d+$/.test(s)) {
const m = s.match(/^(\d+)\s*[-–:]\s*(\d+)$/);
const a = Number(m[1]), b = Number(m[2]);
if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < 0) return null;
return a + " - " + b;
}
if (isWinnerMarketKey(pick && (pick.marketKey || pick.snapshot?.marketKey))) {
const u = s.toUpperCase().replace(/\s+/g, "");
if (u === "H" || u === "HOME") return "HOME";
if (u === "A" || u === "AWAY") return "AWAY";
return null;
}
return null;
}
function bbSetManualSettlementViewportLock(locked) {
const meta = document.querySelector('meta[name="viewport"]');
if (!meta) return;
const savedAttr = "data-bb-settle-viewport-original";
if (locked) {
if (!meta.hasAttribute(savedAttr)) meta.setAttribute(savedAttr, meta.getAttribute("content") || "width=device-width, initial-scale=1, viewport-fit=cover");
meta.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover");
} else if (meta.hasAttribute(savedAttr)) {
const originalContent = meta.getAttribute(savedAttr);
meta.setAttribute("content", originalContent || "width=device-width, initial-scale=1, viewport-fit=cover");
meta.removeAttribute(savedAttr);
}
}
