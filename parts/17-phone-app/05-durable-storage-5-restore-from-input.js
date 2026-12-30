/* PART of index.html. Inside bbDurableInstall, piece 5 of 6. */
function restoreFromInput(input) {
var f = input && input.files && input.files[0];
if (!f) return;
if (input.files.length > 1 || /part\d+-?of-?\d+/i.test(f.name || "")) {
var files = Array.prototype.slice.call(input.files);
if (!files.length) return;
if (!confirm("Restore " + files.length + " learner backup part(s) as one atomic import? All parts of a split export must be selected. Existing runs are kept; duplicates are merged.")) {
try {
input.value = "";
} catch (_e) {}
return;
}
let importDone = false;
(async function() {
const parsed = [];
for (const file of files) {
const raw = await new Promise(function(resolve, reject) {
const reader = new FileReader;
reader.onload = function() {
resolve(String(reader.result || ""));
};
reader.onerror = function() {
reject(new Error("Could not read " + String(file.name || "a selected backup part")));
};
reader.readAsText(file);
});
let data;
try {
data = JSON.parse(raw);
} catch (_parse) {
throw new Error("Invalid JSON in " + String(file.name || "a selected backup part"));
}
if (!data || data.format !== "BB_AUTONOMOUS_LEARNER_BACKUP" || !Array.isArray(data.batches)) throw new Error("Invalid learner backup part: " + String(file.name || "unnamed file"));
parsed.push({
file: file,
data: data
});
}
let expectedParts = null;
const partNumbers = new Set;
const combinedRows = [];
const combinedRegistry = Object.create(null);
let combinedLearner = null;
let schemaVersion = null;
parsed.forEach(function(entry) {
const data = entry.data;
const p = Number(data.part), n = Number(data.parts);
if (Number.isInteger(n) && n > 0) {
if (expectedParts == null) expectedParts = n; else if (expectedParts !== n) throw new Error("Selected files belong to different split exports.");
if (!Number.isInteger(p) || p < 1 || p > n) throw new Error("A split backup part has invalid numbering.");
if (partNumbers.has(p)) throw new Error("Duplicate split backup part " + p + ".");
partNumbers.add(p);
}
if (schemaVersion == null) schemaVersion = data.schemaVersion || null;
Object.keys(data.tunableRegistry || {}).forEach(function(key) {
const value = data.tunableRegistry[key];
if (Object.prototype.hasOwnProperty.call(combinedRegistry, key) && JSON.stringify(combinedRegistry[key]) !== JSON.stringify(value)) throw new Error("Conflicting tunable registry entry " + key + ".");
combinedRegistry[key] = value;
});
if (data.learner && typeof data.learner === "object") {
if (!combinedLearner) combinedLearner = Object.assign({}, data.learner); else {
[ "mode", "lastTrainingAt" ].forEach(function(key) {
if (combinedLearner[key] != null && data.learner[key] != null && combinedLearner[key] !== data.learner[key]) throw new Error("Conflicting learner metadata across parts.");
});
[ "thresholdMultipliers", "models" ].forEach(function(key) {
combinedLearner[key] = Object.assign({}, data.learner[key], combinedLearner[key]);
});
const idOf = c => c.id == null ? JSON.stringify(c) : c.id;
const known = new Set((combinedLearner.changes || []).filter(Boolean).map(idOf));
combinedLearner.changes = (combinedLearner.changes || []).concat((data.learner.changes || []).filter(c => c && !known.has(idOf(c))));
Object.keys(data.learner).forEach(function(key) {
const mine = combinedLearner[key], other = data.learner[key];
if (key === "changes" || key === "thresholdMultipliers" || key === "models") return;
if (mine == null) combinedLearner[key] = other; else if (Array.isArray(mine) && Array.isArray(other)) {
const has = new Set(mine.map(x => JSON.stringify(x)));
combinedLearner[key] = mine.concat(other.filter(x => !has.has(JSON.stringify(x))));
} else if (typeof mine === "object" && typeof other === "object" && other && !Array.isArray(mine) && !Array.isArray(other)) combinedLearner[key] = Object.assign({}, other, mine);
});
}
}
data.batches.forEach(function(batch) {
if (!batch || typeof batch !== "object" || !batch.id || !Array.isArray(batch.markets)) throw new Error("A backup part contains an invalid learner run.");
combinedRows.push(batch);
});
});
if (expectedParts != null) {
if (parsed.length !== partNumbers.size) throw new Error("A selected file is not a numbered split backup part. Nothing was imported.");
if (partNumbers.size !== expectedParts) throw new Error("Incomplete split backup: expected " + expectedParts + " parts but received " + partNumbers.size + ". Nothing was imported.");
for (let part = 1; part <= expectedParts; part++) if (!partNumbers.has(part)) throw new Error("Missing split backup part " + part + ". Nothing was imported.");
}
const combined = {
format: "BB_AUTONOMOUS_LEARNER_BACKUP",
schemaVersion: schemaVersion,
exportedAt: (new Date).toISOString(),
tunableRegistry: combinedRegistry,
learner: combinedLearner || {},
batches: combinedRows
};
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
SCREEN_CHARS: SCREEN_CHARS,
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
