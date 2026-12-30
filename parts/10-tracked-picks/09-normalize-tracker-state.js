/* PART of index.html. */
function repairMisclassifiedNoPlayTrackedPicks(activeList, archivedList, opts) {
opts = opts || {};
const mutateLive = opts.mutateLive === true;
if (arguments.length < 2) {
try {
const st = typeof AppState !== "undefined" && AppState.tracker && AppState.tracker.state ? AppState.tracker.state : null;
activeList = st && Array.isArray(st.activePicks) ? st.activePicks : [];
archivedList = st && Array.isArray(st.archivedPicks) ? st.archivedPicks : [];
} catch (_e) {
activeList = Array.isArray(activeList) ? activeList : [];
archivedList = Array.isArray(archivedList) ? archivedList : [];
}
}
if (!mutateLive) {
activeList = (Array.isArray(activeList) ? activeList : []).map(function(p) {
return p && typeof p === "object" ? Object.assign({}, p) : p;
});
archivedList = (Array.isArray(archivedList) ? archivedList : []).map(function(p) {
return p && typeof p === "object" ? Object.assign({}, p) : p;
});
}
const marginMarkets = new Set([ "winner", "handicap" ]);
let repaired = 0;
const lists = [ activeList, archivedList ];
lists.forEach(list => {
if (!Array.isArray(list)) return;
list.forEach(p => {
if (!p || p.predictionText !== "NO PLAY") return;
const res = String(p.resultStatus || p.engineResultStatus || "").toLowerCase();
if (res === "win" || res === "loss" || res === "push") return;
if (p.settledAt) return;
const grade = bbNormalizeGradeLabel(p.confidenceGrade || p.confidence || "");
if (grade !== "A" && grade !== "B") return;
const edgeVal = Number(p.rawEdge ?? p.edge);
const lineVal = Number(p.rawLine ?? p.line);
const isMargin = marginMarkets.has(p.marketKey);
const isWinnerMkt = String(p.marketKey || "").toLowerCase() === "winner";
if (!bbStrictFinite(edgeVal)) return;
if (!isWinnerMkt && (!bbStrictFinite(lineVal) || !isMargin && lineVal <= 0)) return;
const fixedPick = isMargin ? getMarginPick(edgeVal, p.league, p.marketKey, true).pick : getPick(edgeVal, lineVal, p.league, p.marketKey, {
blowoutGap: p.gameBlowoutGap,
_edgeAlreadyScaled: true,
strictThreshold: true
});
if (!fixedPick || fixedPick === "NO PLAY") return;
p.predictionText = formatMarginPickForDisplay(fixedPick, p.marketKey, p.homeTeam || "Team A", p.awayTeam || "Team B", lineVal);
p.smartLineRepaired = true;
repaired++;
});
});
if (repaired > 0) {
engineDebug("Repaired mis-tagged NO PLAY tracked picks (smart-line tracker sync bug)", {
repaired: repaired
});
}
return repaired;
}
function bbStoredScoreImplausible(p) {
if (!p) return false;
const st = String(p.resultStatus || "pending").toLowerCase();
if (![ "win", "loss", "push", "no_play_settled" ].includes(st)) return false;
const raw = p.actualScore;
const txt = String(raw == null ? "" : raw).trim();
if (txt.toUpperCase() === "VOID") return false;
const bad = (a, b) => !Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b < 0 || a === 0 && b === 0;
const gs = p.gameScore && typeof p.gameScore === "object" ? p.gameScore : null;
/* one half that is no whole number of at least nothing makes the score impossible too */
  if (gs && [gs.a, gs.b].some((x) => x != null && (String(x).trim() === "" || !Number.isInteger(Number(x)) || Number(x) < 0))) return true;
  if (gs && gs.a != null && gs.b != null && bad(Number(gs.a), Number(gs.b))) return true;
const m = txt.match(/^(-?\d+(?:\.\d+)?)\s*[-–:]\s*(-?\d+(?:\.\d+)?)$/);
if (m) return !Number.isInteger(Number(m[1])) || !Number.isInteger(Number(m[2])) || bad(Number(m[1]), Number(m[2]));
if (/^-?\d+(\.\d+)?$/.test(txt)) {
const mk = String(p.marketKey || "").toLowerCase();
if ([ "ft", "team_a", "team_b", "h1", "h2", "h1_team_a", "h1_team_b", "hq", "lq", "q1", "q2", "q3", "q4", "q1_team_a", "q1_team_b" ].includes(mk)) return Number(txt) <= 0;
}
if (/ by 0$/i.test(txt) && gs && Number(gs.a) === 0 && Number(gs.b) === 0) return true;
return false;
}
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
function normalizeAndRetainTrackerState(state) {
const st = state && typeof state === "object" ? state : {};
const deletedSignatures = [ ...new Set((Array.isArray(st.deletedSignatures) ? st.deletedSignatures : []).filter(Boolean)) ];
const rawActive = (Array.isArray(st.activePicks) ? st.activePicks : []).filter(Boolean).map(p => ensureTrackedPickKeys(p));
const rawArchived = (Array.isArray(st.archivedPicks) ? st.archivedPicks : []).filter(Boolean).map(p => ensureTrackedPickKeys(p));
const ledgerIn = st.lifetimeLedger ? st.lifetimeLedger : bbTrackerLedgerEmpty(rawArchived.length || rawActive.length ? "legacy_unmeasured" : "fresh");
const dedupe = list => {
const seen = new Set, out = [];
list.forEach(p => {
const k = p.signature || p.pickId || null;
if (k && seen.has(k)) return;
if (k) seen.add(k);
out.push(p);
});
return out;
};
const keptActive = [];
const overflow = [];
let settledKept = 0;
dedupe(rawActive).forEach(p => {
if (!isTrackedPickSettled(p)) {
keptActive.push(p);
return;
}
if (settledKept < TRACKED_PICKS_LIMIT) {
keptActive.push(p);
settledKept++;
return;
}
overflow.push(Object.assign({}, p, {
archivedReason: "active_limit",
archivedAt: (new Date).toISOString()
}));
});
const retained = bbTrackerRetainArchive(dedupe(rawArchived.concat(overflow)), ledgerIn, {
age: false,
deleted: deletedSignatures
});
const reconciled = reconcileTrackerBucketConflicts(keptActive, retained.kept, true);
return {
activePicks: reconciled.activePicks,
archivedPicks: reconciled.archivedPicks,
lifetimeLedger: retained.ledger,
deletedSignatures: deletedSignatures
};
}
function normalizeTrackerState(raw) {
const _rawActiveAll = Array.isArray(raw?.activePicks) ? raw.activePicks.map(p => ensureTrackedPickKeys(p)) : [];
const _normalized = normalizeAndRetainTrackerState({
activePicks: _rawActiveAll,
archivedPicks: Array.isArray(raw?.archivedPicks) ? raw.archivedPicks : [],
lifetimeLedger: raw && raw.lifetimeLedger ? raw.lifetimeLedger : null,
deletedSignatures: raw?.deletedSignatures
});
const normalizedActive = _normalized.activePicks;
const normalizedArchived = _normalized.archivedPicks;
const _retainedArchive = {
kept: normalizedArchived,
ledger: _normalized.lifetimeLedger
};
const reconciled = {
activePicks: normalizedActive,
archivedPicks: normalizedArchived
};
try {
bbRestoreWronglyRepairedPicks(reconciled.activePicks, reconciled.archivedPicks);
} catch (_rs) { if (typeof trackerDebug === "function") trackerDebug("swallowed: restoreWronglyRepaired", { error: String(_rs && _rs.message || _rs).slice(0, 200) }); }
try {
bbRepairImplausibleSettledPicks(reconciled.activePicks, reconciled.archivedPicks);
} catch (_rp) { if (typeof trackerDebug === "function") trackerDebug("swallowed: repairImplausible", { error: String(_rp && _rp.message || _rp).slice(0, 200) }); }
repairMisclassifiedNoPlayTrackedPicks(reconciled.activePicks, reconciled.archivedPicks, {
mutateLive: true
});
AppState.tracker.state = {
vId: raw?.vId || Date.now(),
sId: raw?.sId || window.__BETCEO_SESSION_ID,
activePicks: reconciled.activePicks,
archivedPicks: reconciled.archivedPicks,
deletedSignatures: [ ...new Set([ ...Array.isArray(raw?.deletedSignatures) ? raw.deletedSignatures : [], ...g_deletedSigLock ? [ ...g_deletedSigLock ] : [] ].filter(Boolean)) ],
lifetimeLedger: _retainedArchive.ledger,
stats: {
total: Number(raw?.stats?.total) || 0,
settled: Number(raw?.stats?.settled) || 0,
wins: Number(raw?.stats?.wins) || 0,
losses: Number(raw?.stats?.losses) || 0,
pushes: Number(raw?.stats?.pushes) || 0
},
updatedAt: raw?.updatedAt || null
};
const _del = AppState.tracker.state.deletedSignatures || [];
const _isGone = p => {
if (typeof isPickDeleted === "function") return isPickDeleted(p, _del);
const keys = [ p?.signature, p?.pickId ].filter(Boolean);
return keys.some(k => _del.includes(k) || g_deletedSigLock && g_deletedSigLock.has(k));
};
AppState.tracker.state.activePicks = (AppState.tracker.state.activePicks || []).filter(p => !_isGone(p));
AppState.tracker.state.archivedPicks = (AppState.tracker.state.archivedPicks || []).filter(p => !_isGone(p));
rebuildTrackerStats();
return AppState.tracker.state;
}
function ensureFreshBuild() {
try {
const seenBuild = localStorage.getItem(STANDALONE_BUILD_MARKER) || "";
if (seenBuild !== APP_BUILD_VERSION) localStorage.setItem(STANDALONE_BUILD_MARKER, APP_BUILD_VERSION);
} catch (err) {
console.error("[BB Engine] ensureFreshBuild failed", err);
}
return false;
}
function isTrackerStateMeaningfullyEmpty(state) {
if (!state) return true;
const active = Array.isArray(state.activePicks) ? state.activePicks.length : 0;
const archived = Array.isArray(state.archivedPicks) ? state.archivedPicks.length : 0;
return active === 0 && archived === 0;
}
