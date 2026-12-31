/* PART of index.html. Inside bbDurableInstall, piece 5 of 6. */
const blob = new Blob([ JSON.stringify(combined) ], {
type: "application/json"
});
const imported = await window.bbALImportFile({
files: [ blob ],
value: ""
});
if (!imported || imported.ok !== true) throw new Error("Atomic learner import failed: " + String(imported && imported.error || "unknown import failure"));
importDone = true;
const dirtyOk = await flushDirty();
if (dirtyOk !== true) throw new Error("Durable local-state flush failed after import.");
const drained = await drainMainLedger(3e5);
if (drained !== true) throw new Error("Not every imported learner run was confirmed in durable storage.");
const ledgerOk = await flushLedger();
if (ledgerOk !== true) throw new Error("Durable learner-ledger flush failed after import.");
const bigOk = await flushBigStores();
if (bigOk !== true && Object.keys(BIG).some(function(key) {
return bigMem[key] != null;
})) throw new Error("One or more durable big-store writes failed after import.");
alert("Atomic restore finished: " + new Set(combinedRows.map(b => b.id)).size + " runs from " + files.length + " file(s). All selected parts were validated and committed together. The app will reload.");
try {
location.reload();
} catch (_e) {}
})().catch(function(err) {
alert("Atomic restore stopped: " + String(err && err.message || err) + (importDone ? " The learner runs were imported, but saving the rest did not finish." : " Nothing was imported.") + " The page was NOT reloaded.");
}).finally(function() {
try {
input.value = "";
} catch (_e) {}
});
return;
}
var rd = new FileReader;
rd.onerror = function() {
alert("Could not read that backup file.");
};
rd.onload = function() {
var data = null;
try {
data = JSON.parse(String(rd.result || "{}"));
} catch (_e) {}
if (!data) {
alert("That file is not valid JSON.");
return;
}
if (data.format === "BB_AUTONOMOUS_LEARNER_BACKUP") {
if (window.bbALImportFile) window.bbALImportFile({ files: [ f ], value: "" });
return;
}
if (data.format !== "BB_FULL_BACKUP_V1") {
alert("This is not a BB backup file.");
return;
}
var broken = brokenPart(data);
if (broken) {
alert("This backup file is damaged (" + broken + "). Nothing was changed.");
return;
}
var nLs = Object.keys(data.ls || {}).length, nLed = (data.ledger && data.ledger.batches || []).length;
if (!confirm("Restore backup from " + (data.exportedAt || "unknown date") + "?\n" + nLs + " saved items, " + nLed + " learner runs. Team memory and learner runs are merged; saved items are replaced by the backup's copy. Your settings go back to that date. Items that are not in this file stay.")) {
try {
input.value = "";
} catch (_e) {}
return;
}
var fails = 0, failed = [];
Object.keys(data.ls || {}).forEach(function(k) {
if (skipKey(k) || NEVER_IN_FILE.test(k) || OTHER_ENGINE.test(k)) return;
if (typeof data.ls[k] !== "string") {
failed.push(k + " (not text, refused)");
fails++;
return;
}
try {
ls.setItem(k, data.ls[k]);
} catch (_e) {
failed.push(k + (hasOwn.call(overflow, k) ? "" : " (not kept)"));
fails++;
}
});
hydrate().then(async function() {
for (const k of Object.keys(data.big || {})) {
if (!BIG[k]) continue;
var merged = mergeStores([ parse(data.big[k]), parse(getBig(k)) ]);
var serialized = JSON.stringify(merged);
bigMem[k] = serialized;
qxInv(k);
if (k === "BB_TEAM_RESULTS_V1") st.bigGames = Object.keys(merged.games).length; else if (k === "BB_QX_STORE_V1") st.bigQuarterGames = Object.keys(merged.games).length;
const idbSaved = await writeBigIdb(k);
