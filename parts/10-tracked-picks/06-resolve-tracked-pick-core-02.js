/* PART of index.html. */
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
