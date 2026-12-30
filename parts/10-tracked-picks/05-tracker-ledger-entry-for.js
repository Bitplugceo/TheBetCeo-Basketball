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
function bbTrackerRecord(items) {
const base = {
settled: 0,
wins: 0,
losses: 0,
pushes: 0,
voids: 0,
winPct: NaN,
netWins: 0
};
(Array.isArray(items) ? items : []).forEach(pick => {
const s = bbTrackerPickOutcome(pick);
if (!s && TableView.isVoid(pick)) { base.voids++; return; }
if (!s) return;
/* Design: a bet that was given back is no result; it is counted apart, as in every engine */
if (TableView.isVoid(pick)) { base.voids++; return; }
base.settled++;
if (s === "win") base.wins++; else if (s === "loss") base.losses++; else base.pushes++;
});
const decisive = base.wins + base.losses;
base.winPct = decisive > 0 ? base.wins / decisive * 100 : NaN;
base.netWins = Number((base.wins - base.losses).toFixed(2));
return base;
}
function bbTrackerHash53(str) {
let h1 = 3735928559, h2 = 1103547991;
const t = String(str == null ? "" : str);
for (let i = 0; i < t.length; i++) {
const ch = t.charCodeAt(i);
h1 = Math.imul(h1 ^ ch, 2654435761);
h2 = Math.imul(h2 ^ ch, 1597334677);
}
h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
/* the same number as bbTrackerHash53, worked out in short pieces */
async function bbTrackerHash53Soon(str) {
if (!window.bbBreath) return bbTrackerHash53(str);
let h1 = 3735928559, h2 = 1103547991;
const t = String(str == null ? "" : str);
for (let from = 0; from < t.length; from += 2e5) {
if (window.bbBreath.due()) await window.bbBreath();
for (let i = from, end = Math.min(t.length, from + 2e5); i < end; i++) {
const ch = t.charCodeAt(i);
h1 = Math.imul(h1 ^ ch, 2654435761);
h2 = Math.imul(h2 ^ ch, 1597334677);
}
}
h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
/* the picks as text, without the counter of the joins and the time; the same text as JSON.stringify gives, written in short pieces */
async function bbTrackerText(state) {
const parts = Object.keys(state).filter(k => k !== "vId" && k !== "updatedAt").map(k => {
const v = state[k];
return (k === "activePicks" || k === "archivedPicks") && Array.isArray(v) ? { k: k, list: v.slice() } : { k: k, text: JSON.stringify(v) };
});
for (const part of parts) {
if (!part.list) continue;
const out = [];
for (const p of part.list) {
if (window.bbBreath && window.bbBreath.due()) await window.bbBreath();
out.push(JSON.stringify(p) ?? "null");
}
part.text = "[" + out.join(",") + "]";
}
return "{" + parts.filter(x => x.text !== undefined).map(x => JSON.stringify(x.k) + ":" + x.text).join(",") + "}";
}
function bbStableStringify(v) {
if (v === null || v === undefined) return "null";
if (typeof v !== "object") return JSON.stringify(v);
if (Array.isArray(v)) return "[" + v.map(bbStableStringify).join(",") + "]";
return "{" + Object.keys(v).sort().map(function(k) {
return JSON.stringify(k) + ":" + bbStableStringify(v[k]);
}).join(",") + "}";
}
function bbTrackerLedgerEmpty(baseline) {
return {
v: 1,
since: (new Date).toISOString(),
baseline: baseline === "fresh" ? "fresh" : "legacy_unmeasured",
entries: {}
};
}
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
function bbTrackerLedgerPurgeDeleted(ledger, deleted) {
const l = bbTrackerLedgerNormalize(ledger, true), del = bbTrackerDeletedHashSet(deleted);
if (!del.size) return l;
Object.keys(l.entries).forEach(function(k) {
if (l.entries[k].ks.some(function(h) {
return del.has(h);
})) delete l.entries[k];
});
return l;
}
function bbTrackerLedgerRecordRemoved(ledger, removed, deleted) {
const l = bbTrackerLedgerNormalize(ledger, true), del = bbTrackerDeletedHashSet(deleted), names = {};
(removed || []).forEach(function(raw) {
if (!raw) return;
const e = bbTrackerLedgerEntryFor(raw);
if (e.entry.ks.some(function(h) {
return del.has(h);
})) return;
bbTrackerLedgerPut(l.entries, e.key, e.entry, names);
});
return l;
}
