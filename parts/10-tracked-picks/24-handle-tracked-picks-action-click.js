/* PART of index.html. */
function hideTrackerDeleteConfirm(result) {
const overlay = document.getElementById("trackerDeleteConfirm");
if (overlay) {
overlay.classList.remove("open");
overlay.setAttribute("aria-hidden", "true");
}
g_trackerIgnoreBackdropUntil = Date.now() + 700;
const resolver = g_trackerDeleteConfirmResolver;
g_trackerDeleteConfirmResolver = null;
if (typeof resolver === "function") resolver(!!result);
}
function showTrackerDeleteConfirm(pickName, matchName) {
return new Promise(resolve => {
const overlay = document.getElementById("trackerDeleteConfirm");
const textEl = document.getElementById("trackerDeleteConfirmText");
const msg = `Are you sure you want to permanently delete "${pickName}" for ${matchName}?`;
if (!overlay || !textEl) {
const ok = window.confirm(msg);
g_trackerIgnoreBackdropUntil = Date.now() + 700;
resolve(ok);
return;
}
if (typeof g_trackerDeleteConfirmResolver === "function") {
g_trackerDeleteConfirmResolver(false);
}
g_trackerDeleteConfirmResolver = resolve;
textEl.textContent = msg;
overlay.classList.add("open");
overlay.setAttribute("aria-hidden", "false");
g_trackerIgnoreBackdropUntil = Date.now() + 864e5;
});
}
function applyTrackedPickDeletion(signature) {
const pools = [ AppState.tracker.state.activePicks, AppState.tracker.state.archivedPicks ];
let pick = null;
for (const arr of pools) {
if (!Array.isArray(arr)) continue;
pick = arr.find(p => collectTrackedPickKeys(p).includes(signature));
if (pick) break;
}
const keys = collectTrackedPickKeys(pick, signature);
lockDeletedPickKeys(keys);
bbTk3QueueDelete(pick, keys);
const deleted = AppState.tracker.state.deletedSignatures || [];
AppState.tracker.state.activePicks = (AppState.tracker.state.activePicks || []).filter(p => !isPickDeleted(p, deleted));
AppState.tracker.state.archivedPicks = (AppState.tracker.state.archivedPicks || []).filter(p => !isPickDeleted(p, deleted));
AppState.tracker.state.updatedAt = (new Date).toISOString();
rebuildTrackerStats();
return {
pick: pick,
keys: keys
};
}
async function deleteTrackedPickBySignature(signature) {
if (!signature) return false;
const pools = [ AppState.tracker.state.activePicks, AppState.tracker.state.archivedPicks ];
let pick = null;
for (const arr of pools) {
if (!Array.isArray(arr)) continue;
pick = arr.find(p => collectTrackedPickKeys(p).includes(signature));
if (pick) break;
}
if (!pick) return false;
const pickName = pick.predictionText || "this prediction";
const matchName = `${pick.homeTeam && (pick.homeTeam !== "—" && pick.homeTeam !== "NaN") ? pick.homeTeam : "A"} vs ${pick.awayTeam && (pick.awayTeam !== "—" && pick.awayTeam !== "NaN") ? pick.awayTeam : "B"}`;
const ok = await showTrackerDeleteConfirm(pickName, matchName);
if (!ok) return false;
g_trackerDeleteInFlight = true;
try {
applyTrackedPickDeletion(signature);
if (typeof renderTrackedPicks === "function") renderTrackedPicks();
await forceTrackerSaveNow();
if (typeof renderTrackedPicks === "function") renderTrackedPicks();
trackerDebug("tracked pick deleted permanently", {
signature: signature,
pickName: pickName,
matchName: matchName
});
return true;
} catch (err) {
console.error("[BB Engine] deleteTrackedPickBySignature failed", err);
return false;
} finally {
g_trackerDeleteInFlight = false;
}
}
/* the name of a pick inside a button: half letters are packed, an apostrophe too; what can not be read back is used as it is */
function bbSigEncode(s) { return encodeURIComponent(String(s == null ? "" : s).replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, m => "\uE000" + m.charCodeAt(0).toString(16) + "\uE001")).replace(/'/g, "%27"); }
function bbSigDecode(s) { try { return decodeURIComponent(String(s || "")).replace(/\uE000(d[89a-f][0-9a-f]{2})\uE001/g, (_m, h) => String.fromCharCode(parseInt(h, 16))); } catch (_e) { return String(s || ""); } }
