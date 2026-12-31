/* PART of index.html. Inside installBBOmega, piece 11 of 19. */
function pendingLedgerEvents() {
const st = AL(), lim = nowMs() - SETTLE_GRACE_MS, by = new Map;
if (!st || !Array.isArray(st.batches)) return [];
st.batches.forEach(b => {
if (!b || !b.eventId || !fin(b.eventDateMs) || b.eventDateMs >= lim || !Array.isArray(b.markets)) return;
if (!b.markets.some(m => m && !m.result)) return;
const k = norm(b.league) + ":" + String(b.eventId);
if (!by.has(k)) by.set(k, {
k: k,
league: b.league,
eventId: String(b.eventId),
t: b.eventDateMs,
batches: []
});
by.get(k).batches.push(b);
});
return Array.from(by.values());
}
async function catchUpSettle(force, options) {
if (settleBusy) return {
ok: false,
skipped: true,
reason: "settlement already running"
};
if (!alReady()) return {
ok: false,
skipped: true,
reason: "learner ledger not ready"
};
if (typeof window.bbALSettleFromCompetition !== "function") return {
ok: false,
skipped: true,
reason: "settlement adapter unavailable"
};
if (!force && nowMs() - (S.settle.at || 0) < 5 * 6e4) return;
if (window.__engineRunInProgress) return;
settleBusy = true;
try {
S.settle.at = nowMs();
try {
(AL().batches || []).forEach(b => (b.markets || []).forEach(m => {
if (m && !m.result && m.settlementNote && !m.reopenedV9 && /^(q1_team_[ab]|h2)$/.test(String(m.marketKey))) {
m.settlementNote = null;
m.reopenedV9 = true;
}
}));
} catch (_ro) {}
let qxSettled = 0;
try {
qxSettled = typeof window.bbALSettleFromQxStore === "function" ? window.bbALSettleFromQxStore() : 0;
} catch (_qxErr) {
qxSettled = 0;
}
try {
const _vb = typeof window.bbALVenueBackfillFromQxStore === "function" ? window.bbALVenueBackfillFromQxStore() : 0;
if (_vb) log("Settle pass: backfilled venue role (home/away) for " + _vb + " run(s) from the verified game store.");
} catch (_vbErr) {}
try {
if (typeof window.bbALPurgeUnsettledRecords === "function") {
Promise.resolve(window.bbALPurgeUnsettledRecords(7 * 24 * 36e5)).then(function(pr) {
const n = pr && Number(pr.rows) || 0;
if (n) log("Settle pass: auto-removed " + n + " ungraded record(s) for games older than the 7-day settle window (NO PLAY included); nothing graded was touched.");
}).catch(function(_pe) {});
}
} catch (_puErr) {}
/* Design: The server settles learner games; a phone only receives the results. */
const ev = window.__bbShadowRun === true || options && options.user === true ? pendingLedgerEvents().sort((a, b) => a.t - b.t) : [], attempted = new Set;
let settled = 0, i = 0, tried = 0, answered = 0, memSettled = 0, feedMiss = 0;
const missByLeague = new Map;
const worker = async () => {
while (i < ev.length) {
const e = ev[i++];
