/* PART of index.html. Inside bbDurableInstall, piece 5 of 6. */
const fallbackSaved = writeBigLs(k);
if (!idbSaved && !fallbackSaved) throw new Error("Big-store restore could not be durably committed for " + k);
}
if ((nLed || Object.keys(data.ledger && data.ledger.learner || {}).length) && window.bbALImportFile) {
var blob = new Blob([ JSON.stringify({
format: "BB_AUTONOMOUS_LEARNER_BACKUP",
tunableRegistry: (data.ledger && data.ledger.tunableRegistry) || {},
learner: data.ledger.learner || {},
batches: data.ledger.batches || []
}) ], {
type: "application/json"
});
const imported = await window.bbALImportFile({
files: [ blob ],
value: ""
});
if (!imported || imported.ok !== true) throw new Error("Learner backup import did not commit: " + String(imported && imported.error || "unknown import failure"));
}
await trackerBack(data.tracker);
await importIdbStores(data.idb);
}).then(async function() {
const dirtyOk = await flushDirty();
if (dirtyOk !== true) throw new Error("Durable local-state flush failed.");
const drained = await drainMainLedger(3e5);
if (!drained) throw new Error("The durable learner store did not finish saving every restored run.");
const ledgerOk = await flushLedger();
if (ledgerOk !== true) throw new Error("Durable learner-ledger flush failed.");
const hasRestoredBigStores = Object.keys(data.big || {}).some(function(key) {
return !!BIG[key];
});
if (hasRestoredBigStores && window.bbDurable && typeof window.bbDurable.flushBig === "function") {
const durableOk = await window.bbDurable.flushBig();
if (durableOk !== true) throw new Error("One or more durable big-store writes did not complete.");
}
alert("Backup restored" + (fails ? " (" + fails + (fails === 1 ? " item" : " items") + " not restored into browser storage: " + failed.join(", ") + ")" : "") + ". The app will reload.");
/* Design: the running page wrote its own learner table and Auto Parlay settings over the restored ones, so these two are written last. */
[ "BB_OMEGA_STATE_V1", "BB_AUTOPARLAY_V1" ].forEach(function(k) {
var o = parse(data.ls && data.ls[k]);
if (!o) return;
if (k === "BB_AUTOPARLAY_V1") o.savedAt = now();
try {
ls.setItem(k, JSON.stringify(o));
} catch (_e) { if (typeof trackerDebug === "function") trackerDebug("swallowed: backupRestoreWrite", { error: String(_e && _e.message || _e).slice(0, 200) }); }
});
try {
location.reload();
} catch (_e) {}
}).catch(function(err) {
alert("Restore did not complete: " + String(err && err.message || err) + " Anything already saved stays recoverable — retry the restore. The page was NOT reloaded.");
});
};
rd.readAsText(f);
try {
input.value = "";
} catch (_e) {}
}
function fmt(t) {
return t ? new Date(t).toLocaleString() : "never";
}
