/* PART of index.html. Inside installBBOmega, piece 11 of 19. */
async function bbSettleServerEnable(force) {
try {
if (!bbALVaultUser()) return false;
const nowEn = Date.now();
if (!force) {
if (window.__bbSettleServerEnabledAt && nowEn - window.__bbSettleServerEnabledAt < 24 * 60 * 60 * 1000) return false;
let last = 0;
try {
last = Number(localStorage.getItem(BB_SETTLE_SERVER_ENABLE_KEY) || 0);
} catch (_eLs) {}
if (nowEn - last < 24 * 60 * 60 * 1000) return false;
}
await bbALVaultFetch("settle", {
method: "POST",
body: JSON.stringify({
enabled: true
})
});
window.__bbSettleServerEnabledAt = nowEn;
try {
localStorage.setItem(BB_SETTLE_SERVER_ENABLE_KEY, String(nowEn));
} catch (_eLs2) {}
return true;
} catch (_e) {
return false;
}
}
window.__bbSettlePullBusy = false;
function settleResultNotNeeded(id) {
const st = AL(), mine = (st && Array.isArray(st.batches) ? st.batches : []).filter(b => b && String(b.eventId || "") === id);
if (mine.length) return mine.every(b => Array.isArray(b.markets) && b.markets.length > 0 && b.markets.every(m => !m || m.result || m.settlementNote && !/^Actual market value recorded/i.test(String(m.settlementNote))));
const v = st && st.vault || {};
return v.lastMissedCount === 0 && Date.now() - (Date.parse(v.lastRestoreAt || "") || 0) < 9e5;
}
window.bbSettleResultNotNeeded = settleResultNotNeeded;
