/* PART of index.html. Inside bbDurableInstall, piece 1 of 6. */
function fail() {
if (myP && dbP === myP) dbP = null;
fin(null);
}
try {
rq = indexedDB.open(DB_NAME, DB_VER);
} catch (_e) {
failedSync = true;
fin(null);
return;
}
var to = setTimeout(function() {
try {
if (rq && rq.result) rq.result.close();
} catch (_e) {}
fail();
}, 7e3);
rq.onupgradeneeded = function() {
var d = rq.result;
try {
if (!d.objectStoreNames.contains("ls")) d.createObjectStore("ls");
} catch (_e) {}
try {
if (!d.objectStoreNames.contains("ledger")) d.createObjectStore("ledger", {
keyPath: "id"
});
} catch (_e) {}
try {
if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta");
} catch (_e) {}
};
rq.onsuccess = function() {
clearTimeout(to);
var d = rq.result;
if (done) {
try {
d.close();
} catch (_e) {}
return;
}
d.onversionchange = function() {
try {
d.close();
} catch (_e) {}
if (dbP === myP) dbP = null;
};
d.onclose = function() {
if (dbP === myP) dbP = null;
};
st.idbOk = true;
if (st.error === "IndexedDB open failed") st.error = "";
fin(d);
};
rq.onerror = function() {
clearTimeout(to);
st.error = "IndexedDB open failed";
fail();
};
rq.onblocked = function() {
clearTimeout(to);
fail();
};
});
myP = p;
dbP = p;
if (failedSync) dbP = null;
return p;
}
/* Design: a phone closes this connection now and then; the next save opens it again. */
function tx(storeNames, mode, fn, again) {
return openDb().then(function(db) {
if (!db) return null;
return new Promise(function(res) {
var out = null, t;
try {
t = db.transaction(storeNames, mode);
} catch (_e) {
if (!again && _e && _e.name === "InvalidStateError") {
dbP = null;
res(tx(storeNames, mode, fn, true));
} else res(null);
return;
}
try {
out = fn(t);
} catch (_e) {
res(null);
return;
}
t.oncomplete = function() {
res(out === undefined ? true : out);
};
t.onerror = t.onabort = function() {
res(null);
};
});
});
}
