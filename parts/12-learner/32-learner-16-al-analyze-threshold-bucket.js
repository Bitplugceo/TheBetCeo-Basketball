/* PART of index.html. Inside installBBAutonomousLearner, piece 16 of 26. */
function bbALSettledGateIndex() {
if (bbALSettledGateIndexCache) return bbALSettledGateIndexCache;
const events = new Map;
const addEvent = (key, bucket) => {
if (!key || !bucket) return;
let e = events.get(key);
if (!e) {
e = new Set;
events.set(key, e);
}
e.add(bucket);
};
bbALAllMarketRows().forEach(({batch: b, market: m}) => {
if (!b || !m) return;
if (!/^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""))) return;
const bucket = bbALBucket(m.marketKey);
if (!bucket) return;
const dateMs = Number(b.eventDateMs);
if (!Number.isFinite(dateMs) || dateMs <= 0) return;
const idOk = b.eventIdVerified && b.eventId;
const key = idOk ? "id:" + String(b.eventId) : "n|" + String(b.league || "").toLowerCase() + "|" + bbALNormalizeName(b.homeTeam || "") + "|" + bbALNormalizeName(b.awayTeam || "") + "|" + new Date(dateMs).toISOString().slice(0, 10);
addEvent(key, bucket);
});
try {
const st = typeof bbALGetLegacyTrackerState === "function" ? bbALGetLegacyTrackerState() : null;
[ "activePicks", "archivedPicks" ].forEach(k => {
const list = st && Array.isArray(st[k]) ? st[k] : [];
list.forEach(p => {
if (!p) return;
if (!/^(win|loss|push)$/i.test(String(p.resultStatus || ""))) return;
const bucket = bbALBucket(typeof bbALLegacyMarketKey === "function" ? bbALLegacyMarketKey(p.marketKey) : p.marketKey);
if (!bucket) return;
const dateMs = bbALDateMs(p.eventDate || p.startTime || p.kickoffTime || p.scheduledAt || p.eventTimestamp);
if (!dateMs) return;
const eid = String(p.eventId || "").trim();
const lg = String(p.league || "").toLowerCase().trim();
const idOk = eid && !/^manual-/i.test(eid);
const key = idOk ? "id:" + eid : "n|" + lg + "|" + bbALNormalizeName(p.homeTeam || "") + "|" + bbALNormalizeName(p.awayTeam || "") + "|" + new Date(dateMs).toISOString().slice(0, 10);
addEvent(key, bucket);
});
});
} catch (_trk) {}
const bucketCounts = {};
events.forEach(e => e.forEach(bucket => {
bucketCounts[bucket] = (bucketCounts[bucket] || 0) + 1;
}));
bbALSettledGateIndexCache = {
eventCount: events.size,
bucketCounts: bucketCounts
};
return bbALSettledGateIndexCache;
}

