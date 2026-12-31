/* PART of index.html. */
function bbTrackerLedgerNormalize(l, legacyBaselineIfMissing) {
if (!l || typeof l !== "object" || !l.entries || typeof l.entries !== "object") return bbTrackerLedgerEmpty(legacyBaselineIfMissing ? "legacy_unmeasured" : "fresh");
const out = {
v: 1,
since: l.since || (new Date).toISOString(),
baseline: l.baseline === "fresh" ? "fresh" : "legacy_unmeasured",
entries: {}
};
Object.keys(l.entries).forEach(function(k) {
const e = l.entries[k];
if (!e || typeof e !== "object" || !Array.isArray(e.ks) || !e.ks.length) return;
out.entries[k] = e;
});
return out;
}
function bbTrackerLedgerEntryFor(raw) {
const p = ensureTrackedPickKeys(raw || {});
const primary = bbTrackerHash53(makeTrackerActiveMergeKey(p) || makeTrackedSignature(p));
const ks = [ primary ];
collectTrackedPickKeys(p).forEach(function(k) {
const h = bbTrackerHash53(k);
if (ks.indexOf(h) < 0) ks.push(h);
});
const cat = bbTrackerStatusCategory(p);
const r = TableView.isVoid(p) ? "void" : cat === "win" || cat === "loss" || cat === "push" ? cat : cat === "pending" ? "pending" : "void";
const manualTs = Math.max(safeParseDate(p.manualSettledAt) || 0, safeParseDate(p.manualReopenedAt) || 0);
const rev = Math.max(manualTs, safeParseDate(p.settledAt) || 0, safeParseDate(p.updatedAt) || 0);
const lg = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim();
const lineRaw = p.line != null ? p.line : p.displayLineUsed;
const line = lineRaw != null && lineRaw !== "" && Number.isFinite(Number(lineRaw)) ? Number(lineRaw) : null;
return {
key: primary,
entry: {
r: r,
lg: lg || "unknown",
mk: String(p.marketKey || "other"),
sd: String(p.side || "").toLowerCase(),
t: getTrackedPickTimeMs(p) || 0,
rev: rev,
m: manualTs > 0 ? 1 : 0,
ln: line,
ks: ks
}
};
}
function bbTrackerLedgerPrefer(a, b) {
if ((a.rev || 0) !== (b.rev || 0)) return (a.rev || 0) > (b.rev || 0);
if ((a.m || 0) !== (b.m || 0)) return (a.m || 0) > (b.m || 0);
return bbStableStringify(a) >= bbStableStringify(b);
}
/* puts one entry into the lifetime record; every entry that shares a name with it is the same pick, and the better one stays */
function bbTrackerLedgerPut(entries, key, entry, names) {
if (!names.ready) { names.ready = true; names.map = new Map; Object.keys(entries).forEach(function(k) { (entries[k].ks || []).forEach(function(h) { names.map.set(h, k); }); }); }
const same = new Set, all = [ key ].concat(entry.ks || []);
if (entries[key]) same.add(key);
all.forEach(function(h) { if (entries[h]) same.add(h); const k = names.map.get(h); if (k && entries[k]) same.add(k); });
let best = entry;
const ks = new Set(entry.ks || []);
same.forEach(function(k) {
const cur = entries[k];
(cur.ks || []).forEach(function(h) { ks.add(h); });
if (!(bbTrackerLedgerPrefer(best, cur) && bbStableStringify(best) !== bbStableStringify(cur))) best = cur;
});
if (ks.size !== (best.ks || []).length) best = Object.assign({}, best, { ks: Array.from(ks).sort() });
const to = Array.from(same).concat(key).sort()[0];
same.forEach(function(k) { delete entries[k]; });
entries[to] = best;
ks.forEach(function(h) { names.map.set(h, to); });
}
function bbTrackerLedgerMerge(x, y) {
const _valid = function(l) {
return !!(l && typeof l === "object" && l.entries && typeof l.entries === "object");
};
if (!_valid(x) && !_valid(y)) return bbTrackerLedgerEmpty("legacy_unmeasured");
if (!_valid(y)) return bbTrackerLedgerNormalize(x, true);
if (!_valid(x)) return bbTrackerLedgerNormalize(y, true);
const a = bbTrackerLedgerNormalize(x, true), b = bbTrackerLedgerNormalize(y, true);
const out = {
v: 1,
since: (Date.parse(a.since) || Infinity) <= (Date.parse(b.since) || Infinity) ? a.since : b.since,
baseline: a.baseline === "fresh" && b.baseline === "fresh" ? "fresh" : "legacy_unmeasured",
entries: {}
};
const names = {};
[ a.entries, b.entries ].forEach(function(src) {
Object.keys(src).sort().forEach(function(k) { bbTrackerLedgerPut(out.entries, k, src[k], names); });
});
return out;
}
function bbTrackerDeletedHashSet(deleted) {
const set = new Set;
[].concat(Array.isArray(deleted) ? deleted : [], typeof g_deletedSigLock !== "undefined" && g_deletedSigLock ? [ ...g_deletedSigLock ] : []).forEach(function(s) {
if (s) set.add(bbTrackerHash53(String(s)));
});
return set;
}
