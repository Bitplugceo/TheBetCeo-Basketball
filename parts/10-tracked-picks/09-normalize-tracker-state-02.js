/* PART of index.html. */
function bbRestoreWronglyRepairedPicks(active, archived) {
let n = 0;
[ active, archived ].forEach(list => (Array.isArray(list) ? list : []).forEach(p => {
const r = p && p.settleRepair;
if (!r || r.restored || String(p.resultStatus || "pending").toLowerCase() !== "pending") return;
const prev = String(r.previousStatus || "").toLowerCase();
if (![ "win", "loss", "push", "no_play_settled" ].includes(prev) || r.previousScore == null) return;
const probe = {
...p,
resultStatus: prev,
actualScore: r.previousScore
};
delete probe.gameScore;
if (bbStoredScoreImplausible(probe)) return;
p.resultStatus = prev;
p.engineResultStatus = prev;
p.actualScore = r.previousScore;
if (!p.settledAt) p.settledAt = r.at;
p.settleRepair = {
...r,
restored: (new Date).toISOString()
};
n++;
}));
if (n) {
try {
trackerDebug("restored wrongly reset settled picks", {
count: n
});
} catch (_d) {}
}
return n;
}
function getLeagueRegulationPeriods(league) {
const rules = getLeagueFetchRulesForLeague(league);
const periods = bbResolveVerifiedRegulationPeriods(league, rules);
return periods === 2 || periods === 4 ? periods : null;
}
function bbRepairImplausibleSettledPicks(active, archived) {
let n = 0;
const now = (new Date).toISOString();
[ active, archived ].forEach(list => (Array.isArray(list) ? list : []).forEach(p => {
if (!bbStoredScoreImplausible(p)) return;
p.settleRepair = {
at: now,
previousStatus: p.resultStatus,
previousScore: p.actualScore == null ? null : String(p.actualScore)
};
p.resultStatus = "pending";
p.engineResultStatus = "pending";
delete p.actualScore;
delete p.settledAt;
delete p.settlementSource;
delete p.gameScore;
delete p.scoreOrientation;
delete p.settledVersion;
p.updatedAt = now;
n++;
}));
if (n) {
try {
trackerDebug("reset implausible settled picks to pending", {
count: n
});
} catch (_d) {}
}
return n;
}
function bbActiveOverflowEntries(dropped) {
return (Array.isArray(dropped) ? dropped : []).filter(p => p && (p.signature || p.pickId)).map(p => Object.assign({}, p, {
archivedReason: "active_limit",
archivedAt: (new Date).toISOString()
}));
}
/* only settled picks count against the limit of the list; an open pick always stays */
function bbSplitActive(list) {
let settled = 0;
const keep = [], over = [];
(Array.isArray(list) ? list : []).forEach(p => (isTrackedPickSettled(p) && ++settled > TRACKED_PICKS_LIMIT ? over : keep).push(p));
return { keep, over };
}
function bbArchiveActiveOverflow(dropped, stateBox) {
const box = stateBox && typeof stateBox === "object" ? stateBox : typeof AppState !== "undefined" && AppState.tracker ? AppState.tracker.state : null;
const entries = bbActiveOverflowEntries(dropped);
if (!box || !entries.length) return;
const archived = Array.isArray(box.archivedPicks) ? box.archivedPicks : [];
const seen = new Set(archived.map(p => p && (p.signature || p.pickId)).filter(Boolean));
entries.forEach(p => {
const k = p.signature || p.pickId;
if (seen.has(k)) return;
seen.add(k);
archived.push(p);
});
box.archivedPicks = archived;
}
