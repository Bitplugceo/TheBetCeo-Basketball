/* PART of index.html. */
function bbQxStoreSave(st) {
bbQxIndexInvalidate();
if (!st || typeof st !== "object" || Array.isArray(st)) {
BB_QX_STORE_STATUS.persisted = false;
BB_QX_STORE_STATUS.writeError = "invalid quarter store object";
BB_QX_STORE_STATUS.backend = "memory";
return false;
}
if (!st.games || typeof st.games !== "object" || Array.isArray(st.games)) st.games = {};
if (!st.teams || typeof st.teams !== "object" || Array.isArray(st.teams)) st.teams = {};
st.maxGames = 6e3;
var keys = Object.keys(st.games);
if (keys.length > 6e3) {
keys.sort(function(a, b) {
return (Number(st.games[a] && st.games[a].t) || 0) - (Number(st.games[b] && st.games[b].t) || 0);
});
keys.slice(0, keys.length - 6e3).forEach(function(k) {
delete st.games[k];
});
}
BB_QX_STORE_MEMORY = st;
var durableOk = false, durableReady = false, localOk = false, commitP = null;
try {
if (window.bbDurable && typeof window.bbDurable.setBig === "function") {
durableOk = window.bbDurable.setBig(BB_QX_STORE_KEY, JSON.stringify(st));
var ds = window.bbDurable.status && window.bbDurable.status();
durableReady = !!(ds && ds.idbOk);
if (durableOk && durableReady && typeof window.bbDurable.flushBig === "function") commitP = bbQxFlushSoon.p || (bbQxFlushSoon.p = bbQxFlushSoon());
}
} catch (_d) {}
if (commitP) {
BB_QX_STORE_STATUS.backend = "IndexedDB pending";
BB_QX_STORE_STATUS.persisted = null;
BB_QX_STORE_STATUS.readError = null;
BB_QX_STORE_STATUS.lastWriteAt = (new Date).toISOString();
commitP.then(function(committed) {
if (committed) {
BB_QX_STORE_STATUS.backend = "IndexedDB";
BB_QX_STORE_STATUS.persisted = true;
BB_QX_STORE_STATUS.readError = null;
BB_QX_STORE_STATUS.writeError = null;
BB_QX_STORE_STATUS.lastWriteAt = (new Date).toISOString();
} else {
let kept = false;
try { localStorage.setItem(BB_QX_STORE_KEY, JSON.stringify(BB_QX_STORE_MEMORY)); kept = true; } catch (_e) {}
BB_QX_STORE_STATUS.backend = kept ? "localStorage" : "memory";
BB_QX_STORE_STATUS.persisted = kept;
if (kept) BB_QX_STORE_STATUS.writeError = null;
else if (!BB_QX_STORE_STATUS.writeError) BB_QX_STORE_STATUS.writeError = "IndexedDB commit failed; no confirmed persistent copy.";
}
}).catch(function() {});
return true;
}
try {
localStorage.setItem(BB_QX_STORE_KEY, JSON.stringify(st));
localOk = true;
} catch (e) {
BB_QX_STORE_STATUS.writeError = String(e && e.message || e || "localStorage mirror full");
}
if (localOk) {
BB_QX_STORE_STATUS.backend = "localStorage";
BB_QX_STORE_STATUS.persisted = true;
BB_QX_STORE_STATUS.readError = null;
BB_QX_STORE_STATUS.lastWriteAt = (new Date).toISOString();
return true;
}
BB_QX_STORE_STATUS.backend = durableOk ? "IndexedDB pending hydration" : "memory";
BB_QX_STORE_STATUS.persisted = null;
if (!BB_QX_STORE_STATUS.writeError) BB_QX_STORE_STATUS.writeError = "No confirmed persistent storage backend is available yet.";
return false;
}
