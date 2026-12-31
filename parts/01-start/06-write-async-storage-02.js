/* PART of index.html. */
function initBBDatabase() {
if (_bbDbPromise) return _bbDbPromise;
const p = (async () => {
let db = null;
let migrated = false;
try {
db = await _bbIdbOpenOnce(1, undefined, true);
} catch (err) {
if (err && err.name === "VersionError") {
db = await _bbIdbOpenOnce(null, undefined, false);
if (!db.objectStoreNames.contains(BB_STORE_NAME)) {
const v = Number(db.version) || 1;
try {
db.close();
} catch (_c0) {}
if (_bbDbHandle === db) _bbDbHandle = null;
db = await _bbIdbOpenOnce(v + 1, undefined, true);
migrated = true;
}
} else throw err;
}
if (db && !db.objectStoreNames.contains(BB_STORE_NAME)) {
const v = Number(db.version) || 1;
try {
db.close();
} catch (_c1) {}
if (_bbDbHandle === db) _bbDbHandle = null;
db = await _bbIdbOpenOnce(v + 1, undefined, true);
migrated = true;
}
if (!db || !db.objectStoreNames.contains(BB_STORE_NAME)) {
throw _bbNoteIdbFailure("schema", new Error("IndexedDB " + BB_STORE_NAME + " store missing after schema migration (db version " + (db && db.version) + ")"));
}
if (migrated) {
engineDebug("IndexedDB schema migration applied: created missing object store without touching existing stores or data", {
db: BB_DB_NAME,
store: BB_STORE_NAME,
version: db.version
});
}
return db;
})();
_bbDbPromise = p;
p.catch(() => {
if (_bbDbPromise === p) _bbDbPromise = null;
});
return p;
}
function _bbIdbTxOnce(mode, work, timeoutMs) {
return initBBDatabase().then(db => new Promise((resolve, reject) => {
let done = false;
let result;
const finish = (fn, v) => {
if (done) return;
done = true;
clearTimeout(t);
fn(v);
};
let tx;
const t = setTimeout(() => {
finish(reject, _bbNoteIdbFailure("tx-timeout", new Error("IndexedDB " + mode + " timeout (" + (timeoutMs || 5e3) + "ms)")));
try {
if (tx) tx.abort();
} catch (_a) {}
_bbResetDb();
}, timeoutMs || 5e3);
try {
tx = db.transaction(BB_STORE_NAME, mode);
} catch (e) {
_bbResetDb();
finish(reject, _bbNoteIdbFailure("tx-create", e));
return;
}
let noted = false;
tx.oncomplete = () => finish(resolve, result);
const failed = (stage, err) => {
if (!done) finish(reject, noted ? err : _bbNoteIdbFailure(stage, err));
};
tx.onabort = () => failed("tx-abort", tx.error || new Error("IndexedDB transaction aborted"));
tx.onerror = () => failed("tx-error", tx.error || new Error("IndexedDB transaction error"));
try {
const req = work(tx.objectStore(BB_STORE_NAME));
if (req) {
req.onsuccess = () => {
result = req.result;
};
req.onerror = () => {
noted = true;
_bbNoteIdbFailure("request", req.error || new Error("IndexedDB request failed"));
};
}
} catch (e) {
finish(reject, _bbNoteIdbFailure("request-throw", e));
try {
tx.abort();
} catch (_a) {}
}
}));
}
