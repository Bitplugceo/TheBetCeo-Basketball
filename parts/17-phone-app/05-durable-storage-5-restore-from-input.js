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
