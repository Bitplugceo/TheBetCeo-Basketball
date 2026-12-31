/* PART of index.html. */
function actualForMarket(pick) {
if (!pick) return NaN;
const mk = String(pick.marketKey || pick.snapshot?.marketKey || "").toLowerCase();
const raw = pick.actualScore;
if (raw == null || raw === "") return NaN;
if (mk === "winner" || MoreMarkets.has(mk)) return NaN;
if (typeof raw === "number") return Number.isSafeInteger(raw) && raw >= 0 ? raw : NaN;
const s = String(raw).trim();
const parsed = typeof parseFinalScore === "function" ? parseFinalScore(s) : {
total: NaN,
home: NaN,
away: NaN
};
const looksScoreline = /^\d+\s*[-–:]\s*\d+$/.test(s);
if (mk === "ft") return Number.isFinite(parsed.total) ? parsed.total : NaN;
if (mk === "h1") {
if (looksScoreline) return Number.isFinite(parsed.total) ? parsed.total : NaN;
const n = /^\d+$/.test(s) ? Number(s) : NaN;
return Number.isSafeInteger(n) && n >= 0 ? n : NaN;
}
if ([ "team_a", "team_b", "h1_team_a", "h1_team_b", "q1_team_a", "q1_team_b" ].includes(mk)) {
if (looksScoreline) {
const _v = /team_b$/.test(mk) ? parsed.away : parsed.home;
return Number.isSafeInteger(_v) && _v >= 0 ? _v : NaN;
}
const n = /^\d+$/.test(s) ? Number(s) : NaN;
return Number.isSafeInteger(n) && n >= 0 ? n : NaN;
}
return Number.isFinite(parsed.total) ? parsed.total : NaN;
}
const BB_TUNER_REPLAYABLE_KEYS = Object.freeze([ "edgeFTPointThreshold", "edgeH1PointThreshold", "edgeTeamPointThreshold" ]);
const BB_TUNER_REPLAY_MARKETS = Object.freeze({
ft: 1,
h1: 1,
team_a: 1,
team_b: 1
});
function evaluatePickWithParams(pick, paramOverrides) {
if (!pick || pick.actualScore == null) return null;
const mk = String(pick.marketKey || "").toLowerCase();
if (!BB_TUNER_REPLAY_MARKETS[mk]) return null;
const numericActual = typeof actualForMarket === "function" ? actualForMarket(pick) : NaN;
const edge = bbStrictFinite(pick.edge) ? Number(pick.edge) : NaN;
const lineVal = bbStrictFinite(pick.lineAtPick) ? Number(pick.lineAtPick) : bbStrictFinite(pick.line) ? Number(pick.line) : NaN;
const storedWin = bbStrictFinite(pick.winProbability) && Number(pick.winProbability) >= 0 && Number(pick.winProbability) <= 1 ? Number(pick.winProbability) : NaN, storedPush = bbStrictFinite(pick.pushProbability) && Number(pick.pushProbability) >= 0 && Number(pick.pushProbability) < 1 ? Number(pick.pushProbability) : NaN;
if (!Number.isFinite(numericActual) || !Number.isFinite(edge) || !(lineVal > 0) || !Number.isFinite(storedWin) || !Number.isFinite(storedPush)) return null;
const league = pick.league || pick.snapshot?.league;
const noPlay = {
decision: "NO PLAY",
side: null,
win: false,
push: false,
loss: false,
isNoPlay: true
};
const previous = window.__bbTunerReplayOverrides;
window.__bbTunerReplayOverrides = paramOverrides || null;
try {
const decision = getPick(edge, lineVal, league, mk, {
strictThreshold: true
});
if (decision === "NO PLAY") return noPlay;
const side = getPickSideFromText(decision);
if (side !== String(pick.side || "").toLowerCase()) return noPlay;
let win = false, push = false, loss = false;
if (numericActual === lineVal) push = true; else if (side === "over") {
if (numericActual > lineVal) win = true; else loss = true;
} else if (side === "under") {
if (numericActual < lineVal) win = true; else loss = true;
}
return {
decision: decision,
side: side,
win: win,
push: push,
loss: loss,
isNoPlay: false,
winProbability: storedWin,
pushProbability: storedPush,
lossProbability: Math.max(0, 1 - storedWin - storedPush),
proj: bbStrictFinite(pick.projection) ? Number(pick.projection) : bbStrictFinite(pick.proj) ? Number(pick.proj) : NaN,
actual: numericActual,
lineVal: lineVal
};
} catch (e) {
engineDebug("evaluatePickWithParams failed", {
league: league,
marketKey: mk,
error: e?.message || String(e)
});
return null;
} finally {
window.__bbTunerReplayOverrides = previous;
}
}
