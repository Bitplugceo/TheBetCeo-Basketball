/* PART of index.html. */
/* a pick that is over: won, lost, returned, voided, refused, or settled as no play */
function bbTrackerIsOver(p) {
return !!bbTrackerPickOutcome(p) || TableView.isVoid(p) || /^(?:win|loss|push|void|invalid|no_play_settled)$/.test(bbTrackerStatusCategory(p)) && p.nowOff !== true;
}
function bbTrackerRetainArchive(list, ledger, opts) {
opts = opts || {};
const src = Array.isArray(list) ? list : [];
const cap = opts.cap != null ? Number(opts.cap) : Number(TRACKER_ARCHIVED_LIMIT);
const now = opts.now != null ? opts.now : Date.now();
const pruneMs = opts.age ? Number(BB_CONFIG.limits.archivePruneDays) * 864e5 : 0;
let kept = [], removed = [];
src.forEach(function(p) {
const unsettled = !bbTrackerIsOver(p);
if (!unsettled && opts.age && pruneMs > 0) {
const ts = safeParseDate(p && (p.eventDate || p.createdAt));
if (!(ts === 0 || now - ts < pruneMs)) {
removed.push(p);
return;
}
}
kept.push(p);
});
if (Number.isFinite(cap) && cap > 0) {
const pending = kept.filter(function(p) {
return !bbTrackerIsOver(p);
});
const settled = kept.filter(bbTrackerIsOver);
if (settled.length > cap) {
const ranked = settled.map(function(p, i) {
return {
p: p,
i: i,
st: getTrackerPickStamp(p),
k: makeTrackedSignature(ensureTrackedPickKeys(p || {}))
};
}).sort(function(a, b) {
return b.st - a.st || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0) || a.i - b.i;
});
const drop = new Set(ranked.slice(cap).map(function(r) {
return r.p;
}));
settled.forEach(function(p) {
if (drop.has(p)) removed.push(p);
});
kept = pending.concat(settled.filter(function(p) {
return !drop.has(p);
}));
}
}
return {
kept: kept,
removed: removed,
ledger: removed.length ? bbTrackerLedgerRecordRemoved(ledger, removed, opts.deleted) : bbTrackerLedgerPurgeDeleted(ledger, opts.deleted)
};
}
function bbTrackerLifetimeAggregate(pool, ledger, deleted) {
const rows = Array.isArray(pool) ? pool : [];
const rec = bbTrackerRecord(rows);
const l = bbTrackerLedgerNormalize(ledger, true), del = bbTrackerDeletedHashSet(deleted);
const live = new Set;
rows.forEach(function(p) {
collectTrackedPickKeys(ensureTrackedPickKeys(p || {})).forEach(function(k) {
live.add(bbTrackerHash53(k));
});
});
const byLeague = Object.create(null), byMarket = Object.create(null);
let w = rec.wins, lo = rec.losses, pu = rec.pushes, fromLedger = 0;
const bump = function(o, k, r) {
const b = o[k] || (o[k] = {
wins: 0,
losses: 0,
pushes: 0
});
if (r === "win") b.wins++; else if (r === "loss") b.losses++; else b.pushes++;
};
rows.forEach(function(p) {
const r = bbTrackerPickOutcome(p);
if (!r || TableView.isVoid(p)) return;
const lg = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase()) || "unknown";
bump(byLeague, lg, r);
bump(byMarket, String(p.marketKey || "other"), r);
});
Object.keys(l.entries).forEach(function(k) {
const e = l.entries[k];
if (e.r !== "win" && e.r !== "loss" && e.r !== "push") return;
if (e.ks.some(function(h) {
return live.has(h) || del.has(h);
})) return;
fromLedger++;
if (e.r === "win") w++; else if (e.r === "loss") lo++; else pu++;
bump(byLeague, e.lg, e.r);
bump(byMarket, e.mk, e.r);
});
const decisive = w + lo;
return {
wins: w,
losses: lo,
pushes: pu,
settled: w + lo + pu,
winPct: decisive > 0 ? w / decisive * 100 : NaN,
fromLedger: fromLedger,
ledgerEntries: Object.keys(l.entries).length,
byLeague: byLeague,
byMarket: byMarket,
baseline: l.baseline,
coverageSince: l.since
};
}
function bbTrackerHistoryMeta(state) {
const st = state || typeof AppState !== "undefined" && AppState.tracker && AppState.tracker.state || {};
const archivedCount = Array.isArray(st.archivedPicks) ? st.archivedPicks.length : 0;
const archiveLimit = Number(TRACKER_ARCHIVED_LIMIT) || 0;
const l = bbTrackerLedgerNormalize(st.lifetimeLedger, true);
return {
historyScope: "retained_pool_plus_lifetime_ledger",
historyComplete: l.baseline === "fresh",
lifetimeCoverageSince: l.since,
ledgerBaseline: l.baseline,
ledgerEntries: Object.keys(l.entries).length,
archiveLimit: archiveLimit,
archivedRetained: archivedCount,
archiveAtLimit: archiveLimit > 0 && archivedCount >= archiveLimit
};
}
function bbTrackedResultOf(p) {
const r = String(p && p.resultStatus || "").toLowerCase();
return r === "win" || r === "loss" || r === "push" ? r : "";
}
function bbTrackedManualState(p) {
const res = String(p && p.resultStatus || "pending").toLowerCase();
const reopen = safeParseDate(p && p.manualReopenedAt) || 0, settle = safeParseDate(p && p.manualSettledAt) || 0;
const reopenOk = reopen > 0 && (res === "pending" || res === "") && !bbTrackedResultOf(p);
const settleOk = settle > 0 && !!bbTrackedResultOf(p);
if (reopenOk && settleOk) return reopen >= settle ? {
ts: reopen,
kind: "reopen"
} : {
ts: settle,
kind: "settle"
};
if (reopenOk) return {
ts: reopen,
kind: "reopen"
};
if (settleOk) return {
ts: settle,
kind: "settle"
};
return {
ts: 0,
kind: ""
};
}
function bbTrackedEvidence(p) {
const src = String(p && p.settlementSource || "").toLowerCase();
const score = String(p && p.actualScore == null ? "" : p.actualScore).trim();
const scoreLike = /^\d+(?:\.\d+)?\s*[-–:]\s*\d+(?:\.\d+)?$/.test(score) ? 1 : 0;
return [ src === "auto-backfill" ? 0 : 1, score ? 1 : 0, scoreLike, safeParseDate(p && p.settledAt) || 0, src === "api" ? 1 : 0, Number(p && p.closingAt) || 0 ];
}
function bbCompareEvidenceArrays(a, b) {
for (let i = 0; i < Math.max(a.length, b.length); i++) {
const x = Number(a[i]) || 0, y = Number(b[i]) || 0;
if (x !== y) return x > y ? 1 : -1;
}
return 0;
}
function bbTrackedFixtureConflict(a, b) {
const ea = String(a && a.eventId || "").trim(), eb = String(b && b.eventId || "").trim();
if (ea && eb && ea !== eb) return true;
const kick = function(p) {
const t = String(p && p.eventDate || "").trim();
if (!(/^(?:19|20)\d{2}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(t) || /^\d{10,13}$/.test(t))) return 0;
return typeof bbParseEventTimeMs === "function" ? Number(bbParseEventTimeMs(t)) || 0 : Date.parse(t) || 0;
};
const ka = kick(a), kb = kick(b);
return ka > 0 && kb > 0 && ka !== kb;
}
function bbTrackedPickCanonical(p) {
return bbStableStringify(p);
}
/* the same content, field by field */
function bbSameContent(a, b) {
if (a === b) return true;
if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return a !== a && b !== b && typeof a === "number" && typeof b === "number";
const ks = Object.keys(a);
if (ks.length !== Object.keys(b).length) return false;
for (let i = 0; i < ks.length; i++) if (!Object.prototype.hasOwnProperty.call(b, ks[i]) || !bbSameContent(a[ks[i]], b[ks[i]])) return false;
return true;
}
function bbTrackedPickBase(a, b) {
if (bbSameContent(a, b)) return a;
return bbTrackedPickCanonical(a) >= bbTrackedPickCanonical(b) ? a : b;
}
function bbTrackedConflictOf(p) {
const c = p && p.settlementConflict;
return c && c.reviewRequired === true && Array.isArray(c.results) && !bbTrackedResultOf(p) ? c : null;
}
function bbTrackedMakeConflict(a, b, results, reason, evidence) {
const base = bbTrackedPickBase(a, b);
return ensureTrackedPickKeys(Object.assign({}, base, {
resultStatus: "pending",
settledAt: null,
settlementSource: null,
settledVersion: null,
actualScore: "",
settlementConflict: {
reviewRequired: true,
reason: reason,
results: Array.from(new Set(results)).sort(),
evidence: evidence || []
}
}));
}
/* Design: A pick that was ever an auto pick stays an auto pick, even when the same prediction is made by hand. */
/* ready: both picks come straight from ensureTrackedPickKeys and are not prepared a second time */
const bbResolveReady = (a, b) => resolveTrackedPick(a, b, true);
function resolveTrackedPick(localPick, serverPick, ready) {
const r = window.bbOnePick ? window.bbOnePick.newer(_bbResolveTrackedPickCore(localPick, serverPick, ready), localPick, serverPick) : _bbResolveTrackedPickCore(localPick, serverPick, ready);
const auto = localPick && localPick.autoPick === true ? localPick : serverPick && serverPick.autoPick === true ? serverPick : null;
if (!auto || !r || typeof r !== "object" || r.autoPick === true) return r;
return Object.assign({}, r, { autoPick: true, autoRunId: r.autoRunId || auto.autoRunId || null, autoCapturedAt: r.autoCapturedAt || auto.autoCapturedAt || null });
}
function _bbResolveTrackedPickCore(localPick, serverPick, ready) {
const A = ready === true ? localPick : ensureTrackedPickKeys(localPick || {});
const B = ready === true ? serverPick : ensureTrackedPickKeys(serverPick || {});
const mA = bbTrackedManualState(A), mB = bbTrackedManualState(B);
/* Design: a result that came after the pick was set back to open wins over the open copy. */
const settledAfter = (m, other) => m.kind === "reopen" && !!bbTrackedResultOf(other) && (safeParseDate(other.manualReopenedAt) || 0) >= m.ts && (safeParseDate(other.settledAt) || 0) > m.ts;
if (settledAfter(mA, B)) return B;
if (settledAfter(mB, A)) return A;
const undone = (m, other) => m.kind === "settle" && !!bbTrackedResultOf(other) && (safeParseDate(other.manualReopenedAt) || 0) > m.ts;
if (undone(mA, B)) return B;
if (undone(mB, A)) return A;
if (mA.ts || mB.ts) {
if (mA.ts > mB.ts) return A;
if (mB.ts > mA.ts) return B;
if (mA.kind === "reopen" && mB.kind !== "reopen") return A;
if (mB.kind === "reopen" && mA.kind !== "reopen") return B;
}
const rA = bbTrackedResultOf(A), rB = bbTrackedResultOf(B);
const cA = bbTrackedConflictOf(A), cB = bbTrackedConflictOf(B);
if (cA || cB) {
if (cA && cB) {
const cmp = bbCompareEvidenceArrays(cA.evidence || [], cB.evidence || []);
if (cmp > 0) return A;
if (cmp < 0) return B;
return bbTrackedMakeConflict(A, B, [].concat(cA.results, cB.results), cA.reason === cB.reason ? cA.reason : "equal_evidence", cA.evidence);
}
const C = cA ? A : B, other = cA ? B : A, cc = cA || cB, ro = cA ? rB : rA;
if (!ro) return C;
const cmp = bbCompareEvidenceArrays(bbTrackedEvidence(other), cc.evidence || []);
if (cmp > 0 && cc.reason !== "fixture_identity_mismatch") return other;
if (cmp > 0 && !bbTrackedFixtureConflict(C, other)) return other;
if (cmp < 0) return C;
return bbTrackedMakeConflict(C, other, cc.results.concat([ ro ]), cc.reason, cc.evidence);
}
if (rA && !rB) return A;
if (rB && !rA) return B;
const eA = bbTrackedEvidence(A), eB = bbTrackedEvidence(B);
const cmp = bbCompareEvidenceArrays(eA, eB);
if (!rA && !rB) return cmp > 0 ? A : cmp < 0 ? B : bbTrackedPickBase(A, B);
if (rA !== rB) {
if (bbTrackedFixtureConflict(A, B)) return bbTrackedMakeConflict(A, B, [ rA, rB ], "fixture_identity_mismatch", eA.length >= eB.length && cmp >= 0 ? eA : eB);
if (cmp > 0) return A;
if (cmp < 0) return B;
return bbTrackedMakeConflict(A, B, [ rA, rB ], "equal_evidence", eA);
}
if (cmp > 0) return A;
if (cmp < 0) return B;
return bbTrackedPickBase(A, B);
}
function bbTrackerStateCanonStamp(state) {
const parts = [];
[].concat(Array.isArray(state && state.activePicks) ? state.activePicks : [], Array.isArray(state && state.archivedPicks) ? state.archivedPicks : []).forEach(function(p) {
const q = ensureTrackedPickKeys(p || {});
parts.push((makeTrackerActiveMergeKey(q) || makeTrackedSignature(q)) + ":" + String(q.resultStatus || "pending").toLowerCase() + ":" + String(q.settledAt || "") + ":" + String(q.manualSettledAt || "") + ":" + String(q.manualReopenedAt || ""));
});
parts.sort();
return bbTrackerHash53(parts.join("|")) + ":" + parts.length;
}
let g_trackerDerivedState = defaultTrackerDerivedState();
let g_bbDerivedStale = false;
function makeDerivedBucket(label = "") {
const bucket = {
label: label,
picks: 0,
pending: 0,
settled: 0,
wins: 0,
losses: 0,
pushes: 0,
decisive: 0,
netWins: 0,
rawWinRate: null,
stabilizedWinRate: null,
reliabilityScore: 0,
reliabilityTier: "none",
signalStrength: null,
signalDirection: "neutral",
isActionable: false,
winRate: null
};
Object.defineProperty(bucket, "_eventOutcomeMap", {
value: new Map,
writable: true,
configurable: true,
enumerable: false
});
return bucket;
}
