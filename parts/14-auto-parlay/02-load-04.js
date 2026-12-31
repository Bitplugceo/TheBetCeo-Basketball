/* PART of index.html. Inside , piece 1 of 15. */
function idbGet() {
return idbOpen().then(function(db) {
return new Promise(function(res, rej) {
var rq = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(LS_KEY);
rq.onsuccess = function() {
res(rq.result == null ? null : rq.result);
};
rq.onerror = function() {
rej(rq.error);
};
});
});
}
var _idbDirty = false, _idbTries = 0;
function idbFlush() {
_idbT = null;
var json = _idbLatest;
if (json == null) return;
idbPut(json).then(function() {
if (json === _idbLatest) _idbDirty = false;
_idbTries = 0;
if (_lsFailed && ctx.lastErr === "Could not save memory (storage full?)") ctx.lastErr = "";
}, function() {
if (_lsFailed) ctx.lastErr = "Could not save memory (storage full?)";
if (!_idbT) _idbT = setTimeout(idbFlush, Math.min(6e4, 2e3 * Math.pow(2, _idbTries++)));
});
}
