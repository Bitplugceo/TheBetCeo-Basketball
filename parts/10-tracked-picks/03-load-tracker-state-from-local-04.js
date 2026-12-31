/* PART of index.html. */
async function saveTrackerStateToLocal() {
if (g_trackerLocalSaveQueued) return g_trackerLocalSaveQueued;
const task = g_trackerLocalSaveChain.then(() => {
g_trackerLocalSaveQueued = null;
return _saveTrackerStateToLocalUnsafe();
});
g_trackerLocalSaveQueued = task;
g_trackerLocalSaveChain = task.catch(() => {});
return task;
}
