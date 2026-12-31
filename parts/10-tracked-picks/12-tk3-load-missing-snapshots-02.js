/* PART of index.html. */
function bbTk3ReadDeleteQueue() {
const user = getTrackerUserKey();
if (g_bbTk3DeleteQueueUser === user && Array.isArray(g_bbTk3DeleteQueueMemory)) return g_bbTk3DeleteQueueMemory.slice();
try {
const q = JSON.parse(localStorage.getItem(bbTk3DeleteQueueKey()) || "[]");
return bbTk3NormalizeDeleteQueue(q);
} catch (_e) {
return [];
}
}
function bbTk3WriteDeleteQueue(q) {
const user = getTrackerUserKey(), normalized = bbTk3NormalizeDeleteQueue(q), json = JSON.stringify(normalized), key = bbTk3DeleteQueueKey(), known = g_bbTk3DeleteQueueHydratedUser === user;
g_bbTk3DeleteQueueUser = user;
g_bbTk3DeleteQueueMemory = normalized;
try {
localStorage.setItem(bbTk3DeleteQueueKey(), json);
} catch (_e) {
g_bbSyncRetryNeeded = true;
g_bbTk3Stats.lastError = "Delete queue localStorage write failed; IndexedDB backup is being used.";
}
g_bbTk3DeleteQueueWriteChain = g_bbTk3DeleteQueueWriteChain.catch(() => {}).then(async () => {
let items = normalized;
if (!known) {
const rec = await _bbIdbTx("readonly", store => store.get(key), 8e3), was = rec && rec.v === 1 && rec.user === user ? bbTk3NormalizeDeleteQueue(rec.items) : [];
items = bbTk3NormalizeDeleteQueue(was.concat(normalized));
if (was.length && g_bbTk3DeleteQueueUser === user && g_bbTk3DeleteQueueHydratedUser !== user) {
g_bbTk3DeleteQueueMemory = bbTk3NormalizeDeleteQueue(was.concat(g_bbTk3DeleteQueueMemory || []));
try { localStorage.setItem(key, JSON.stringify(g_bbTk3DeleteQueueMemory)); } catch (_e) { g_bbSyncRetryNeeded = true; }
}
}
return _bbIdbTx("readwrite", store => store.put({
v: 1,
user: user,
items: items,
updatedAt: Date.now()
}, key), 8e3);
}).catch(err => {
g_bbSyncRetryNeeded = true;
g_bbTk3Stats.lastError = "Delete queue IndexedDB persistence failed: " + String(err && err.message || err);
return false;
});
return true;
}
async function bbTk3EnsureDeleteQueueLoaded() {
const user = getTrackerUserKey();
if (g_bbTk3DeleteQueueHydratedUser === user) {
await g_bbTk3DeleteQueueWriteChain.catch(() => {});
return;
}
await g_bbTk3DeleteQueueWriteChain.catch(() => {});
let local = [];
try {
const raw = JSON.parse(localStorage.getItem("bb_tk3_delq:" + user) || "[]");
local = bbTk3NormalizeDeleteQueue(raw);
} catch (_e) {}
let durable = [];
try {
const rec = await _bbIdbTx("readonly", store => store.get("bb_tk3_delq:" + user), 8e3);
if (rec && rec.v === 1 && rec.user === user) durable = bbTk3NormalizeDeleteQueue(rec.items);
} catch (_e) {}
const merged = bbTk3NormalizeDeleteQueue(durable.concat(local, g_bbTk3DeleteQueueUser === user && g_bbTk3DeleteQueueMemory || [])); /* and what was deleted while this was read */
g_bbTk3DeleteQueueUser = user;
g_bbTk3DeleteQueueMemory = merged;
g_bbTk3DeleteQueueHydratedUser = user;
try {
localStorage.setItem("bb_tk3_delq:" + user, JSON.stringify(merged));
} catch (_e) {
g_bbSyncRetryNeeded = true;
}
if (merged.length !== durable.length || merged.length !== local.length) bbTk3WriteDeleteQueue(merged);
}
function bbTk3QueueDelete(pick, keys) {
try {
if (pick && bbIsPermaDeletedPick(pick)) return;
const day = pick ? bbTk3Day(pick) : null;
const want = pick ? [ pick.pickId, pick.signature ] : keys || [];
const q = bbTk3ReadDeleteQueue();
want.filter(Boolean).map(String).forEach(k => {
if (BB_PERMA_DELETED_PICK_IDS.has(k)) return;
const was = q.find(e => e.key === k);
if (was) { if (day && !was.day) was.day = String(day); return; }
q.push(day ? {
key: k,
day: day
} : {
key: k
});
});
bbTk3WriteDeleteQueue(q);
} catch (_e) {}
}
