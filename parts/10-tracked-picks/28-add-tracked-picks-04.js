/* PART of index.html. */
let archivedIdx = archived.findIndex(x => makeTrackerActiveMergeKey(x) === prisonKey);
if (archivedIdx === -1) archivedIdx = archived.findIndex(_sameSlot);
if (archivedIdx !== -1) {
engineDebug("addTrackedPicks: new pick matches an already-archived pick, save blocked to avoid duplicate", {
market: p.marketKey,
eventId: p.eventId,
line: p.line,
archivedResult: archived[archivedIdx]?.resultStatus || null,
archivedSettledAt: archived[archivedIdx]?.settledAt || null
});
return;
}
/* made at or after the start of the game: no prediction any more */
const _made = new Date(p.createdAt).getTime(), _go = new Date(p.eventDate).getTime();
if (_made > 0 && _go > 0 && _made >= _go) return;
if (!(_made > 0) || !(_go > 0) && !(String(p.eventDate || "").trim() === "" && (!p.eventId || /^manual/i.test(String(p.eventId))))) {
engineDebug("addTrackedPicks: start time not known, not kept", { market: p.marketKey, eventId: p.eventId });
return;
}
current.unshift(p);
accepted.push(p);
changed = true;
});
let persistencePromise = null;
if (changed) persistencePromise = saveTrackedPicks(current);
renderTrackedPicks();
if (persistencePromise) await persistencePromise;
bbArchiveOnPicksChanged(accepted);
return changed;
}
function h2hGameTimeMs(g) {
if (!g) return 0;
const raw = g.ts != null && g.ts !== "" ? g.ts : g.date != null && g.date !== "" ? g.date : g.eventDate || 0;
if (typeof raw === "number" || typeof raw === "string" && /^\s*\d+(?:\.\d+)?\s*$/.test(raw)) {
const n = Number(raw);
if (!Number.isFinite(n) || n <= 0) return 0;
return n < 1e11 ? n * 1e3 : n;
}
const t = Date.parse(raw);
return Number.isFinite(t) && t > 0 ? t : 0;
}
function bbFirstScore() {
const v = Array.from(arguments).find(x => x != null && x !== "");
return bbStrictFinite(v) ? Number(v) : NaN;
}
function h2hGameTotalPts(g) {
if (!g) return NaN;
const a = bbFirstScore(g.scoreA, g.aFT, g.myFT);
const b = bbFirstScore(g.scoreB, g.bFT, g.oppFT);
return a >= 0 && b >= 0 && a + b > 0 ? a + b : NaN;
}
