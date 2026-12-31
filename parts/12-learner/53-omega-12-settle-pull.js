/* PART of index.html. Inside installBBOmega, piece 12 of 19. */
window.bbSettlePull = async function() {
try {
if (window.__bbSettlePullBusy) return {
ok: false,
skipped: true,
reason: "settle pull already running"
};
try { bbSettleServerEnable(false); } catch (_seE) {}
if (!bbALVaultUser() || !alReady()) return {
ok: false,
skipped: true
};
if (typeof window.bbALSettleFromCompetition !== "function") return {
ok: false,
skipped: true
};
if (window.__engineRunInProgress) return {
ok: false,
skipped: true
};
const pending = pendingLedgerEvents();
/* results of the last 72 hours: the hourly job leaves a file when their score was corrected */
const againIds = new Set((AL() && AL().batches || []).filter(b => b && b.eventId && Array.isArray(b.markets) && b.markets.some(m => window.bbALRecheckable && window.bbALRecheckable(m))).map(b => String(b.eventId)));
const againNow = againIds.size > 0 && nowMs() - (window.__bbSettleAgainAt || 0) > 3 * 36e5;
if (!pending.length && !againNow) return {
ok: false,
skipped: true
};
if (againNow) window.__bbSettleAgainAt = nowMs();
const pendingIds = new Set(pending.map(e => String(e.eventId)));
againIds.forEach(id => { if (pendingIds.has(id)) againIds.delete(id); });
window.__bbSettlePullBusy = true;
try {
const ids = [];
for (let round = 0; round < 6; round++) {
const list = await bbALVaultFetch("settle");
const got = (list && Array.isArray(list.ids) ? list.ids : []).map(String);
/* Design: a saved result is cleared only when this device holds the game and it is already settled, or when the whole
   learner is loaded here and no record of the game exists. A device with a partial copy must never clear results. */
const stale = got.filter(id => !pendingIds.has(id) && !againIds.has(id) && settleResultNotNeeded(id));
got.forEach(id => { if ((pendingIds.has(id) || againIds.has(id)) && ids.indexOf(id) < 0) ids.push(id); });
for (let i = 0; i < stale.length; i += 100) {
try { await bbALVaultFetch("settleack", { method: "POST", body: JSON.stringify({ ids: stale.slice(i, i + 100) }) }); } catch (_sa) {}
}
if (!(list && list.truncated) || !stale.length) break;
}
if (!ids.length) return {
ok: true,
applied: 0
};
let applied = 0;
const ack = [];
for (let i = 0; i < ids.length; i += 25) {
const part = ids.slice(i, i + 25);
let rows = [];
try {
const res = await bbALVaultFetch("settle?ids=" + encodeURIComponent(part.join(",")));
rows = res && Array.isArray(res.rows) ? res.rows : [];
} catch (_fe) {
rows = [];
}
for (const row of rows) {
try {
if (!row || row.eventId == null || !row.payload) continue;
