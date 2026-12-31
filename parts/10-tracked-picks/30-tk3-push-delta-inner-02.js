/* PART of index.html. */
const chosenItems = [];
for (const item of deletes) {
const trial = {
picks: body.picks,
deletes: body.deletes.concat([ item ])
};
if (byteLength(trial) <= exitBudget && new Set(trial.deletes.map(d => d.day).filter(Boolean)).size <= BB_TK3_DELTA_MAX_DAYS) body.deletes.push(item);
}
for (const item of items) {
const trial = {
picks: body.picks.concat([ item.payload ]),
deletes: body.deletes
};
/* the server takes a parcel of a few days only: the days of the deleted picks count too */
if (byteLength(trial) <= exitBudget && new Set(trial.deletes.map(d => d.day).concat(chosenItems.map(x => x.day), item.day).filter(Boolean)).size <= BB_TK3_DELTA_MAX_DAYS) {
body.picks.push(item.payload);
chosenItems.push(item);
}
}
if (body.deletes.length < deletes.length || chosenItems.length < items.length) g_bbSyncRetryNeeded = true;
requestBatches.push({
picks: chosenItems,
deletes: body.deletes,
prebuiltBody: body
});
totalDeletesScheduled = body.deletes.length;
} else {
batches.forEach(b => requestBatches.push({
picks: b.picks,
deletes: []
}));
let delChunk = [];
for (const item of deletes) {
const trial = {
picks: [],
deletes: delChunk.concat([ item ])
};
if (byteLength(trial) <= normalBudget && new Set(trial.deletes.map(d => d.day).filter(Boolean)).size <= BB_TK3_DELTA_MAX_DAYS) {
delChunk.push(item);
continue;
}
if (delChunk.length) requestBatches.push({
picks: [],
deletes: delChunk
});
delChunk = [];
const single = {
picks: [],
deletes: [ item ]
};
if (byteLength(single) <= normalBudget) delChunk.push(item); else g_bbSyncRetryNeeded = true;
}
if (delChunk.length) requestBatches.push({
picks: [],
deletes: delChunk
});
totalDeletesScheduled = requestBatches.reduce((sum, b) => sum + b.deletes.length, 0);
}
const refetch = new Set;
let _rdLastPostAt = 0;
for (let bi = 0; bi < requestBatches.length; bi++) {
const b = requestBatches[bi];
const body = b.prebuiltBody || {
picks: b.picks.map(it => it.payload)
};
if (!b.prebuiltBody && b.deletes.length) body.deletes = b.deletes;
const requestBudget = isExit ? exitBudget : normalBudget;
if (byteLength(body) > requestBudget) {
while (byteLength(body) > requestBudget && body.picks.length) {
body.picks.pop();
if (Array.isArray(b.picks) && b.picks.length) b.picks.pop();
g_bbSyncRetryNeeded = true;
}
while (byteLength(body) > requestBudget && body.deletes && body.deletes.length) {
body.deletes.pop();
g_bbSyncRetryNeeded = true;
}
if (byteLength(body) > requestBudget) {
g_bbSyncRetryNeeded = true;
continue;
}
}
if (bi > 0) {
const _rdGap = 1100 - (Date.now() - _rdLastPostAt);
if (_rdGap > 0) await new Promise(r => setTimeout(r, _rdGap));
}
_rdLastPostAt = Date.now();
g_bbTk3Stats.deltaPosts++;
g_bbTk3Stats.picksPosted += body.picks.length;
let res = null, data = null;
for (let _pushAttempt = 0; ; _pushAttempt++) {
({res: res, data: data} = await fetchTrackerJson(BB_TK3_BASE + "/delta", {
method: "POST",
body: JSON.stringify(body),
headers: getTrackerHeaders(true),
keepalive: !!isExit
}, BB_TRACKER_UPLOAD_TIMEOUT_MS));
const _srvErr = data && data.error ? String(data.error) : "";
