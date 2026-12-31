/* PART of index.html. */
function isPickEligibleForLearning(pick) {
if (!TRACKER_LEARNING_ENABLED) return false;
if (!pick) return false;
const res = String(pick.resultStatus || pick.engineResultStatus || "").toLowerCase();
if (res !== "win" && res !== "loss" && res !== "push") return false;
const txt = String(pick.predictionText || pick.pick || "").trim().toUpperCase();
if (!txt || txt === "NO PLAY" || (txt === "—" || txt === "NaN") || txt === "-") return false;
const parsed = typeof parseFinalScore === "function" ? parseFinalScore(pick.actualScore) : {
total: parseFloat(pick.actualScore)
};
const mkt = String(pick.marketKey || "").toLowerCase();
if (mkt === "winner") {
if (pick.actualScore == null || pick.actualScore === "") return false;
} else if (typeof actualForMarket === "function") {
if (!Number.isFinite(actualForMarket(pick))) return false;
} else if (!(parsed && bbStrictFinite(parsed.total))) {
return false;
}
const currentCompat = typeof getCurrentPipelineCompatId === "function" ? getCurrentPipelineCompatId() : "";
const pickCompat = typeof bbPipelineCompatIdOf === "function" ? bbPipelineCompatIdOf(pick) : "";
if (!currentCompat || !pickCompat || pickCompat !== currentCompat) return false;
return true;
}
/* Design: while a league learns, its three checks look at one and the same list; it is put together once. */
let g_bbLearnList = null;
function getLearningTrackedPicks() {
if (g_bbLearnList) return g_bbLearnList.learn.slice();
const active = Array.isArray(AppState.tracker.state.activePicks) ? AppState.tracker.state.activePicks : [];
const archived = Array.isArray(AppState.tracker.state.archivedPicks) ? AppState.tracker.state.archivedPicks : [];
const unique = new Map;
const deletedSignatures = Array.isArray(AppState.tracker.state.deletedSignatures) ? AppState.tracker.state.deletedSignatures : [];
[ ...active, ...archived ].map(p => ensureTrackedPickKeys(p)).filter(p => !isPickDeleted(p, deletedSignatures)).filter(p => isPickEligibleForLearning(p)).forEach(p => {
const key = typeof makeTrackerActiveMergeKey === "function" && makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
if (!key) return;
const existing = unique.get(key);
if (!existing) {
unique.set(key, p);
return;
}
unique.set(key, resolveTrackedPick(existing, p, true));
});
return [ ...unique.values() ].filter(p => !isPickDeleted(p, deletedSignatures) && !bbTrackedConflictOf(p));
}
function getTotalSettledCountForLeague(league) {
const all = getLearningTrackedPicks();
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "default") : String(league || "default").toLowerCase().trim();
return all.filter(p => (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league) : String(p.league || "").toLowerCase().trim()) === lk && [ "win", "loss" ].includes(bbTrackerPickOutcome(p))).length;
}
/* Design: One screen update works the pool out once. */
let g_bbPoolMemo = null;
function getCanonicalTrackedPicksPool() {
const st = AppState.tracker.state || {}, a = st.activePicks, r = st.archivedPicks, d = st.deletedSignatures;
let sig = 0;
[ a, r ].forEach(list => (Array.isArray(list) ? list : []).forEach((p, i) => { if (p) sig = Math.imul(sig, 31) + i + (String(p.resultStatus || "").charCodeAt(0) || 0) * 7 + String(p.updatedAt || p.settledAt || "").length * 13 + (Date.parse(p.updatedAt || "") % 1e9 | 0) + (Number(p.actualScore) | 0) | 0; }));
const lockN = g_deletedSigLock ? g_deletedSigLock.size : 0;
if (g_bbPoolMemo && g_bbPoolMemo.a === a && g_bbPoolMemo.r === r && g_bbPoolMemo.d === d && g_bbPoolMemo.an === (a || []).length && g_bbPoolMemo.rn === (r || []).length && g_bbPoolMemo.dn === (d || []).length && g_bbPoolMemo.lockN === lockN && g_bbPoolMemo.sig === sig) return g_bbPoolMemo.out.slice();
const out = bbBuildCanonicalTrackedPicksPool();
g_bbPoolMemo = { a: a, r: r, d: d, an: (a || []).length, rn: (r || []).length, dn: (d || []).length, lockN: lockN, sig: sig, out: out };
Promise.resolve().then(() => { g_bbPoolMemo = null; });
return out.slice();
}
function bbBuildCanonicalTrackedPicksPool() {
const state = AppState.tracker.state || {};
const active = Array.isArray(state.activePicks) ? state.activePicks : [];
const archived = Array.isArray(state.archivedPicks) ? state.archivedPicks : [];
const deleted = Array.isArray(state.deletedSignatures) ? state.deletedSignatures : [];
const unique = new Map;
[ ...active, ...archived ].map(p => ensureTrackedPickKeys(p)).filter(p => !isPickDeleted(p, deleted)).forEach(p => {
const key = typeof makeTrackerActiveMergeKey === "function" && makeTrackerActiveMergeKey(p) || makeTrackedSignature(p);
if (!key) return;
const existing = unique.get(key);
if (!existing) {
unique.set(key, p);
return;
}
unique.set(key, resolveTrackedPick(existing, p, true));
});
return [ ...unique.values() ].filter(p => !isPickDeleted(p, deleted));
}
function getAllTrackedPicksForReport() {
if (g_bbLearnList) return g_bbLearnList.report.slice();
return getCanonicalTrackedPicksPool();
}
function bbTrackerStatusCategory(pick) {
const result = String(pick?.resultStatus || "").toLowerCase().trim();
const diagnostic = String(pick?.engineResultStatus || "").toLowerCase().trim();
if (result === "win" || result === "loss" || result === "push") return result;
if (result === "no_play_settled" || diagnostic === "no_play_settled") return "no_play_settled";
if ([ "invalid_side", "invalid", "invalid_data" ].includes(result) || [ "invalid_side", "invalid", "invalid_data" ].includes(diagnostic) && (!result || result === "pending")) return "invalid";
/* the line went to where the engine does not play it: counted as NO PLAY, not as an open pick */
if (!result || result === "pending") return pick?.nowOff === true ? "no_play_settled" : "pending";
if (TableView.isVoid(pick)) return "void";
return "unknown";
}
function bbTrackerPickOutcome(pick) {
const r = String(pick?.resultStatus || "").toLowerCase();
const s = r || String(pick?.engineResultStatus || "").toLowerCase();
return s === "win" || s === "loss" || s === "push" ? s : "";
}
