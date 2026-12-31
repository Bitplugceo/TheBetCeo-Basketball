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
