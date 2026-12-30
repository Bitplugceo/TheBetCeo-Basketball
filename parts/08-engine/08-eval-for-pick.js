/* PART of index.html. */
function bbEvalForPick(p, league) {
if (!p) return {
ok: false,
reason: "missing pick"
};
const mk = String(p.marketKey || "ft").toLowerCase();
const lg = p.league || league || "";
const edge = Number(p.edge);
const ctx = {
blowoutGap: p.gameBlowoutGap,
_edgeAlreadyScaled: true
};
if (mk === "winner") {
const decision = getMarginPick(edge, lg, mk);
return {
ok: decision.pick !== "NO PLAY",
pick: decision.pick,
side: decision.pick,
edge: edge,
threshold: decision.threshold,
dataErrorSuspect: !!decision.dataErrorSuspect,
p: bbStrictFinite(p.winProbability) ? Number(p.winProbability) : bbSignalProbability(Math.abs(edge), lg, mk, null, decision.pick),
reason: decision.reason
};
}
const decision = getPick(edge, p.line, lg, mk, ctx);
const side = typeof getPickSideFromText === "function" ? getPickSideFromText(p.pick) : "";
const outcome = bbSignalOutcomeProbabilities(Math.abs(edge), lg, mk, p.line, side);
return {
ok: decision !== "NO PLAY",
pick: decision,
edge: edge,
threshold: ctx.effectiveThreshold,
p: outcome?.win ?? null,
push: outcome?.push ?? null,
loss: outcome?.loss ?? null,
reason: ctx.noPlayReason || (decision === "NO PLAY" ? "edge gate not cleared" : "edge clears threshold")
};
}
function bbPlayReasonText(p) {
if (!p || !p.pick || p.pick === "NO PLAY") return "";
var edge = Number(p.edge), threshold = Number(p.effectiveThreshold);
if (!Number.isFinite(threshold) || threshold <= 0) {
try {
threshold = Number(computeEffectivePointThreshold(p.league || "", p.marketKey || "ft", edge, {
blowoutGap: p.gameBlowoutGap
}).effective);
} catch (_e) {
threshold = Number(getLeagueEdgePointThreshold(p.league || "", p.marketKey || "ft"));
}
}
return Number.isFinite(edge) && Number.isFinite(threshold) ? "EDGE-THRESHOLD PLAY: |edge|=" + Math.abs(edge).toFixed(2) + " pts; required=" + threshold.toFixed(2) + " pts" : "EDGE-THRESHOLD PLAY";
}
var BB_STORE_KEY = "BB_TEAM_RESULTS_V1";
var __bbStoreMemoRaw = null, __bbStoreMemoVal = null;
function bbStoreLoad() {
try {
var raw = null;
try { raw = window.bbDurable && window.bbDurable.getBig(BB_STORE_KEY); } catch (_d) {}
return JSON.parse(raw || localStorage.getItem(BB_STORE_KEY) || "{}") || {};
} catch (_e) {
return {};
}
}
function bbLsChars() {
var n = 0;
try {
for (var i = 0; i < localStorage.length; i++) {
var k = localStorage.key(i);
if (k == null) continue;
n += k.length + String(localStorage.getItem(k) || "").length;
}
} catch (_e) {}
return n;
}
