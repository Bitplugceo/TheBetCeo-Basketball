/* PART of index.html. Inside installBBOmega, piece 1 of 19. */
let S = function() {
try {
const o = JSON.parse(localStorage.getItem(LS_KEY) || "null");
if (o && o.v === 1) {
const d = defaults();
const m = Object.assign(d, o);
m.cfg = Object.assign(d.cfg, o.cfg || {});
m.core = Object.assign(d.core, o.core || {});
m.lab = Object.assign(d.lab, o.lab || {});
m.tunerAuto = Object.assign(d.tunerAuto, o.tunerAuto || {});
m.settle = Object.assign(d.settle, o.settle || {});
if (!m.settle.tries) m.settle.tries = {};
[ [ m, "log" ], [ m, "findings" ], [ m, "cfgChanges" ], [ m, "eras" ], [ m.core, "history" ], [ m.lab, "history" ] ].forEach(t => { if (!Array.isArray(t[0][t[1]])) t[0][t[1]] = []; });
return m;
}
} catch (_e) {}
return defaults();
}();
let saveTimer = null;
function save() {
if (saveTimer) return;
saveTimer = setTimeout(() => {
saveTimer = null;
saveNow();
}, 400);
}
function saveNow() {
try {
S.log = S.log.slice(0, 40);
S.findings = S.findings.slice(0, 60);
S.cfgChanges = S.cfgChanges.slice(0, 40);
S.core.history = (S.core.history || []).slice(0, 30);
localStorage.setItem(LS_KEY, JSON.stringify(S));
} catch (_e) {
try {
S.log = S.log.slice(0, 5);
S.eras = S.eras.slice(-4);
localStorage.setItem(LS_KEY, JSON.stringify(S));
} catch (_e2) {}
}
}
function log(t) {
S.log.unshift((new Date).toLocaleString() + " · " + t);
S.log.length = Math.min(S.log.length, 40);
save();
}
let kvDb = null, kvReady = null;
function kvOpen() {
if (kvReady) return kvReady;
const p = new Promise(res => {
try {
if (typeof indexedDB === "undefined") return res(null);
const rq = indexedDB.open(KV_DB, 1);
rq.onupgradeneeded = () => {
try {
rq.result.createObjectStore(KV_STORE);
} catch (_e) {}
};
rq.onsuccess = () => {
kvDb = rq.result;
kvDb.onclose = () => { kvDb = null; kvReady = null; };
res(kvDb);
};
rq.onerror = () => res(null);
rq.onblocked = () => res(null);
} catch (_e) {
res(null);
}
});
kvReady = p;
p.then(db => {
if (!db && kvReady === p) kvReady = null;
}).catch(() => {
if (kvReady === p) kvReady = null;
});
return p;
}
async function kvWriteDb(db, key, val) {
return new Promise(res => {
try {
const tx = db.transaction([ KV_STORE ], "readwrite");
tx.objectStore(KV_STORE).put(val, key);
tx.oncomplete = () => res(true);
tx.onerror = tx.onabort = () => res(false);
} catch (_e) {
res(false);
}
});
}
