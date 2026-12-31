/* PART of index.html. */
function getManualAllowedSeries_RAW(side, marketKey, parsed, contextRoot = null, limit = 5) {
const root = contextRoot || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
if (isFetchedAuthoritative(side, root, marketKey)) return getFetchedSeries(side, "overall", marketKey, "allowed", root, 5);
const prefix = side === "A" ? "a" : "b", marketIds = {
ft: "FT",
h1: "1H",
h2: "2H",
q1: "Q1",
q2: "Q2",
q3: "Q3",
q4: "Q4"
};
const key = prefix + (marketIds[String(marketKey || "ft").toLowerCase()] || "FT") + "Allowed";
const manual = Array.isArray(parsed?.[key]) ? parsed[key] : null;
if (manual) {
const out = bbCleanManualSeries(manual);
out.__bbManualSource = true;
return out;
}
const ctx = root?.[side] || {};
if (marketKey === "ft") return (ctx.overall?.ftAllowed5 || []).filter(bbStrictFinite).slice(0, 5).map(Number);
if (marketKey === "h1") return (ctx.h1Allowed || ctx.overall?.h1Allowed5 || []).filter(bbStrictFinite).slice(0, 5).map(Number);
return [];
}
function getH2HSeries(side, marketKey, parsed, contextRoot = null) {
if (!parsed) return [];
let asOfOn = false;
try {
const root = contextRoot || (typeof AppState !== "undefined" ? AppState.context?.data : null);
asOfOn = !!(typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, root));
} catch (_e) {}
if (asOfOn) {
try {
const root = contextRoot || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const safe = getMassacreH2HSeries(marketKey, root.fixtureMeta || (typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null), parsed, root);
return (side === "A" ? safeArr(safe?.A) : safeArr(safe?.B)).slice(0, BB_H2H_WINDOW);
} catch (_safeH2H) {
return [];
}
}
if (side === "A" && marketKey === "ft") return (safeArr(parsed.aFTH2H) || []).slice(0, BB_H2H_WINDOW);
if (side === "B" && marketKey === "ft") return (safeArr(parsed.bFTH2H) || []).slice(0, BB_H2H_WINDOW);
if (side === "A" && marketKey === "h1") return (safeArr(parsed.a1HH2H) || []).slice(0, BB_H2H_WINDOW);
if (side === "B" && marketKey === "h1") return (safeArr(parsed.b1HH2H) || []).slice(0, BB_H2H_WINDOW);
if (side === "A" && marketKey === "h2") return safeArr(parsed.a2HH2H).slice(0, BB_H2H_WINDOW);
if (side === "B" && marketKey === "h2") return safeArr(parsed.b2HH2H).slice(0, BB_H2H_WINDOW);
return [];
}
function getPredictionClass(pick, recommendationTier = "") {
if (!pick || pick === "NO PLAY") return "pred-noplay";
const side = getPickSideFromText(pick);
if (side === "home") return "pred-home";
if (side === "away") return "pred-away";
if (side === "under") return "pred-under";
return "pred-over";
}
function humanizeNoPlayReason(p) {
if (!p) return "No play was issued.";
const raw = String(p.noPlayReason || p.whyPick || p.hardBlockReason || p.note || "").trim();
const _n = v => bbStrictFinite(v) ? Number(v) : NaN;
const edgeVal = bbStrictFinite(p.edge) ? Number(p.edge) : _n(p.displayEdge);
const lineVal = bbStrictFinite(p.line) ? Number(p.line) : _n(p.displayLineUsed);
if (!raw || /^NO PLAY(?: gate)?$/i.test(raw)) {
if (!Number.isFinite(lineVal) && typeof window !== "undefined" && window.__bbLineReason) return window.__bbLineReason;
if (Number.isFinite(edgeVal) && Number.isFinite(lineVal)) {
return "Edge " + (edgeVal > 0 ? "+" : "") + edgeVal.toFixed(2) + " vs the " + displayLine(lineVal) + " line did not clear this market's play threshold.";
}
return Number.isFinite(_n(p.projection)) || Number.isFinite(_n(p.proj)) ? "The model computed a projection but did not issue a graded pick." : "Nothing was computed for this market" + (Number.isFinite(lineVal) ? "." : ": it has no line.");
}
const _gap = /^(.*?)required_full_statistics_unavailable:? ?(.*)$/i.exec(raw);
if (_gap) return "Not enough past games, so nothing was computed. " + (_gap[2] ? "Missing: " + _gap[2] + "." : "The full scores of the last games are missing.");
if (/^edge /i.test(raw) && raw.indexOf("< threshold") >= 0) {
return "Blocked by the point-threshold gate: " + raw + ".";
}
if (/insufficient/i.test(raw)) {
return "Blocked by sample-size: " + raw + ".";
}
if (/validation error/i.test(raw)) {
return "Blocked by final integrity: " + raw;
}
if (/invariant/i.test(raw)) {
return "Blocked by an invariant safety gate: " + raw;
}
return raw;
}
const BB_MARGIN_MARKETS_FOR_DISPLAY = new Set([ "winner" ]);
