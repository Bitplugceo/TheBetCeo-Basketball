/* PART of index.html. */
/* Design: a pick settled in a running game whose score was taken back is open again. Two reads a minute apart must say so. */
function bbEarlyWrong(pick, competition) {
if (!bbEarlySettled(pick) || pick.nowOff === true) return false;
const D = window.Decided, key = "back|" + [pick.eventId, pick.marketKey, pick.line, bbTotalSide(pick)].join("|");
let holds = null;
if (String(pick.settlementSource) === "api_line_live" || String(pick.settlementSource) === "api_period_live" && /^(?:h2|q4)$/.test(String(pick.marketKey).toLowerCase())) {
const c = bbCountNow(pick, competition);
if (c) holds = D.grade(bbTotalSide(pick), pick.line, c.n, c.over) === String(pick.resultStatus).toLowerCase();
} else if (isPeriodAutoSettleMarket(String(pick.marketKey || "").toLowerCase())) {
const again = Object.assign({}, pick, { resultStatus: "pending" }), r = settleTrackedPickFromCompetition(again, competition, true);
if (bbIsCommitSafeSettlementStatus(r)) holds = r === String(pick.resultStatus).toLowerCase();
}
if (holds === null) return false;
if (holds) { D.forget(key); return false; }
if (!D.sure(key, "wrong", 0)) return false;
D.forget(key); D.forget([pick.eventId, pick.marketKey, pick.line, bbTotalSide(pick)].join("|"));
const now = (new Date).toISOString();
trackerDebug("early result taken back: the score of the running game changed", { eventId: pick.eventId, market: pick.marketKey, was: pick.resultStatus });
Object.assign(pick, { resultStatus: "pending", engineResultStatus: "pending", settledAt: null, settlementSource: null, manualReopenedAt: now, updatedAt: now });
delete pick.actualScore; delete pick.soFar; delete pick.scoreOrientation;
return true;
}
const BB_RECHECK_MS = 72 * 36e5, BB_RECHECK_GAP_MS = 12 * 36e5, BB_RECHECK_KEY = "BB_FINAL_AGAIN_V1";
const bbInRecheck = (at, now) => { const t = typeof at === "number" ? at : Date.parse(String(at || "")), n = now || Date.now(); return t > 0 && t <= n && n - t < BB_RECHECK_MS; };
/* settled by a final score inside the window, not by hand, not void, and not already corrected three times */
function bbFinalSettled(p, now) {
return !!p && !!p.eventId && p.manualSettlement !== true && /^api/.test(String(p.settlementSource || "").toLowerCase()) && !bbEarlySettled(p) && !p.voidReason && String(p.actualScore || "").toUpperCase() !== "VOID" && [ "win", "loss", "push" ].includes(String(p.resultStatus || "").toLowerCase()) && !(p.corrections >= 3) && bbInRecheck(p.settledAt || p.eventDate, now);
}
function bbFinalToCheck(picks, now) {
let asked = {};
try { asked = Object.assign({}, JSON.parse(localStorage.getItem(BB_RECHECK_KEY) || "{}")); } catch (_e) {}
const games = new Set, out = (picks || []).filter(p => {
if (!bbFinalSettled(p, now) || !isTrackerSupportedLeague(p.league)) return false;
const id = String(p.eventId), last = Math.max(Number(asked[id]) || 0, Date.parse(String(p.settledAt || "")) || 0);
if (!games.has(id)) {
if (games.size >= 12 || now - last < BB_RECHECK_GAP_MS) return false;
games.add(id);
}
return true;
});
if (!games.size) return out;
games.forEach(id => { asked[id] = now; });
Object.keys(asked).forEach(id => { if (!(now - asked[id] < BB_RECHECK_MS)) delete asked[id]; });
try { localStorage.setItem(BB_RECHECK_KEY, JSON.stringify(asked)); } catch (_e) {}
return out;
}
function bbEarlySettled(p) {
return !!p && !!p.eventId && BB_EARLY_SOURCES.has(String(p.settlementSource || "").toLowerCase()) && [ "win", "loss", "push" ].includes(String(p.resultStatus || "").toLowerCase());
}
/* Design: true when the pick was looked at against the final; the pick then counts as settled by the final. */
function bbCheckWithFinal(pick, competition) {
const _final = bbFinalSettled(pick);
if (!_final && !bbEarlySettled(pick) || !bbIsCompetitionFinalStatus(competition) || bbNotPlayedKind(competition.status)) return false;
const again = Object.assign({}, pick, { resultStatus: "pending" }), result = settleTrackedPickFromCompetition(again, competition, false);
if (!bbIsCommitSafeSettlementStatus(result)) return false;
const before = { result: pick.resultStatus, score: pick.actualScore }, now = (new Date).toISOString();
if (_final) {
if (before.result === result && String(before.score) === String(again.actualScore)) return false;
Object.assign(again, { correctedFrom: { resultStatus: before.result, actualScore: before.score, at: now }, corrections: (Number(pick.corrections) || 0) + 1 });
}
Object.assign(pick, again, { resultStatus: result, settlementSource: "api", updatedAt: now });
delete pick.soFar;
if (before.result !== result || String(before.score) !== String(pick.actualScore)) {
pick.settledAt = now;
window.__bbEarlyCorrected = (window.__bbEarlyCorrected || 0) + (before.result !== result ? 1 : 0);
trackerDebug("early result corrected by the final", { eventId: pick.eventId, market: pick.marketKey, was: before.result + " " + before.score, now: result + " " + pick.actualScore });
}
return true;
}
/* Design: Games with an early result are asked for once more when they must be over. Leagues whose feed gives a number for quarters not played yet are looked at
   back to the start of the season, because wrong early results stand there; the others for a week. */
function bbEarlyToCheck(picks, now) {
const out = [], games = new Set;
(picks || []).filter(bbEarlySettled).map(p => ({ p: p, t: safeParseDate(p.eventDate) })).filter(x => x.t && now - x.t > 2.5 * 36e5).sort((a, b) => b.t - a.t).forEach(({p: p, t: t}) => {
const zeros = typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(p.league) || typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(p.league);
if (now - t > (zeros ? 120 : 7) * 864e5 || !isTrackerSupportedLeague(p.league)) return;
const id = String(p.eventId), asked = g_bbFinalAsked.get(id) || { n: 0, at: 0 };
if (!games.has(id)) {
if (games.size >= 12 || asked.n >= 4 || now - asked.at < 30 * 6e4) return;
games.add(id);
}
out.push(p);
});
games.forEach(id => g_bbFinalAsked.set(id, { n: (g_bbFinalAsked.get(id) || { n: 0 }).n + 1, at: now }));
return out;
}
