/* PART of index.html. Inside bbDurableInstall, piece 5 of 6. */
function panelHtml(esc) {
esc = esc || function(s) {
return String(s);
};
var last = st.lastBackup || Number(lsGet("BB_DUR_LAST_BACKUP")) || 0, g = null;
try {
g = window.bbALGetState && window.bbALGetState();
} catch (_e) {}
var row = function(a, b) {
return '<div class="row"><span>' + a + "</span><span>" + b + "</span></div>";
};
var h = row("Durable copy (IndexedDB)", st.idbOk ? "ON · " + st.bigGames + " team games · " + st.bigQuarterGames + " quarter games · " + st.lsKeysMirrored + " saved items" : '<b style="color:#f59e0b">unavailable</b>');
h += row("Ledger mirror", st.idbOk ? st.ledgerMirror + " runs" + (st.ledgerRecovered ? " · recovered " + st.ledgerRecovered : "") : "NaN");
try {
const v = g && g.vault ? g.vault : null;
if (v) {
let lc = "";
try {
const gst = window.bbALGetState ? window.bbALGetState() : null;
if (gst && Array.isArray(gst.batches)) lc = " · local " + gst.batches.length;
} catch (_le) {}
h += row("Vault sync (Safari ↔ PWA)", esc(String(v.status || "idle")) + (Number.isFinite(Number(v.lastVaultCount)) ? " · vault " + v.lastVaultCount + (v.vaultTruncated ? "+" : "") : "") + lc + (Number(v.lastRestoredCount) ? " · restored " + v.lastRestoredCount : "") + (Number(v.lastMergedBatches) ? " · merged " + v.lastMergedBatches : "") + (Number(v.lastRemovedRows) ? " · removed " + v.lastRemovedRows : "") + (v.lastRestoreAt ? " · " + esc(fmt(Date.parse(v.lastRestoreAt))) : ""));
if (v.lastError) h += '<div class="muted">' + esc(String(v.lastError)) + "</div>";
}
} catch (_ve) {}
h += row("Browser protection", st.persisted === true ? "Granted" : st.persisted === false ? "Not granted" : "Checking…");
h += row("Small storage, longest first", esc(spaceByKey(8).map(function(x) {
return x[0].slice(0, 40) + " " + Math.round(x[1] / 1024) + " KB";
}).join(" · ")) + (st.madeRoom ? " · made room: " + st.madeRoom + " items moved or cleared" : "") + (Object.keys(overflow).length ? " · in the large storage only: " + Object.keys(overflow).length : ""));
h += row("Last backup", esc(fmt(last)));
if (st.restored.length) h += row("Recovered at start", st.restored.length + " items");
if (st.error) h += '<div class="muted">' + esc(st.error) + "</div>";
h += '<div style="margin-top:8px"><button type="button" onclick="window.bbDurable.backupNow()">Back up now</button> <button type="button" onclick="window.bbALVaultRestore && window.bbALVaultRestore(true)">Sync learner now</button> <button type="button" onclick="document.getElementById(\'bbDurFile\').click()">Restore backup</button><input id="bbDurFile" type="file" multiple accept=".json,application/json" style="display:none" onchange="window.bbDurable.restoreFromInput(this)"></div>';
h += '<div class="muted" style="margin-top:6px">Saves to Files/iCloud via the share sheet. Restoring also accepts the old learner backup file.</div>';
return h;
}
document.addEventListener("visibilitychange", function() {
if (document.visibilityState === "hidden") {
flushDirty();
flushLedger();
if (st.hydrated) flushBigStores();
}
});
window.addEventListener("pagehide", function() {
flushDirty();
flushLedger();
if (st.hydrated) flushBigStores();
});
tx([ "meta" ], "readonly", function(t) {
return reqP(t.objectStore("meta").get("lastBackup"));
}).then(function(p) {
return p;
}).then(function(v) {
if (v && Number(v) > st.lastBackup) st.lastBackup = Number(v);
}).catch(function() {});
hydrate();
window.bbDurable = {
getBig: getBig,
setBig: setBig,
mirrorBatch: mirrorBatch,
deleteBatches: deleteBatches,
mirrorMeta: mirrorMeta,
syncLedger: syncLedger,
backupNow: backupNow,
restoreFromInput: restoreFromInput,
panelHtml: panelHtml,
status: function() {
return st;
},
spaceByKey: spaceByKey,
ready: hydrate,
flushBig: flushBigStores,
flush: function() {
return Promise.all([ flushDirty(), flushLedger() ]).then(function(rs) {
var ok = rs.every(Boolean), any = Object.keys(BIG).some(function(k) { return bigMem[k] != null; });
return any ? flushBigStores().then(function(b) { return b && ok; }) : ok;
});
}
};
})();
