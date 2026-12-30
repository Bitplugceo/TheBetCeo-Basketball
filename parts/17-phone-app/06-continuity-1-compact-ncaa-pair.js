/* PART of index.html. Inside bbPwaContinuityInstall, piece 1 of 3. */
(function bbPwaContinuityInstall() {
"use strict";
if (window.__bbPwaContinuityInstalled) return;
window.__bbPwaContinuityInstalled = true;
var VERSION = 2;
var LS_KEY = "BB_PWA_WORKSPACE_V2";
var LEGACY_KEY = "BB_PWA_CONTINUITY_V1";
var DB_NAME = "BB_PWA_WORKSPACE_V2";
var DB_VERSION = 1;
var saveTimer = null;
var restoring = false;
var lastStateText = "";
var pendingSelects = [];
var selectObserver = null;
var resultObserver = null;
var dbPromise = null;
var startupState = null;
var userInteracted = false;
var startupTimers = [];
/* Design: The whole screen is kept in the large storage; the small one, which every other save needs, gets only the fields when the screen is long. */
var maxLocalChars = window.bbDurable && window.bbDurable.SCREEN_CHARS || 2e5;
var dirty = false, firstDirtyAt = 0, lastFp = "", dirtySeq = 0, saveFailStreak = 0;
function quickFingerprint() {
var parts = [], nodes = document.querySelectorAll("input, select, textarea");
for (var i = 0; i < nodes.length; i++) {
var el = nodes[i];
if (!isPersistableControl(el)) continue;
parts.push((el.id || el.name || i) + "" + (el.type === "checkbox" || el.type === "radio" ? el.checked ? "1" : "0" : String(el.value == null ? "" : el.value)));
}
var t = document.getElementById("results");
if (t) parts.push("#results" + t.getElementsByTagName("*").length + ":" + (t.textContent || "").length + ":" + t.className + ":" + (t.style && t.style.display));
parts.push("#y" + Math.round(Number(window.scrollY || 0) / 40));
return parts.join("");
}
function safeParse(raw) {
try {
return JSON.parse(raw || "null", function(key, value) {
if (value && typeof value === "object" && value.__bbPwaNumber === "NaN") return NaN;
if (value && typeof value === "object" && value.__bbPwaNumber === "Infinity") return Infinity;
if (value && typeof value === "object" && value.__bbPwaNumber === "-Infinity") return -Infinity;
return value;
});
} catch (_e) {
return null;
}
}
function safeStringify(value) {
return JSON.stringify(value, function(key, v) {
if (typeof v === "number" && !Number.isFinite(v)) {
return {
__bbPwaNumber: Number.isNaN(v) ? "NaN" : v > 0 ? "Infinity" : "-Infinity"
};
}
if (typeof v === "function" || typeof v === "undefined") return undefined;
if (v instanceof Error) return {
name: v.name,
message: v.message
};
return v;
});
}
function cloneSafe(value) {
try {
var raw = safeStringify(value);
return raw ? safeParse(raw) : null;
} catch (_e) {
return null;
}
}
function openDb() {
if (dbPromise) return dbPromise;
var myP = null, failedSync = false;
var p = new Promise(function(resolve) {
if (!window.indexedDB) {
resolve(null);
return;
}
var request;
try {
request = indexedDB.open(DB_NAME, DB_VERSION);
} catch (_e) {
failedSync = true;
resolve(null);
return;
}
request.onupgradeneeded = function() {
var db = request.result;
if (!db.objectStoreNames.contains("workspace")) db.createObjectStore("workspace");
};
request.onsuccess = function() {
var db = request.result;
db.onversionchange = function() {
try {
db.close();
} catch (_e) {}
if (dbPromise === myP) dbPromise = null;
};
db.onclose = function() {
if (dbPromise === myP) dbPromise = null;
};
resolve(db);
};
request.onerror = request.onblocked = function() {
if (dbPromise === myP) dbPromise = null;
resolve(null);
};
});
myP = p;
dbPromise = p;
if (failedSync) dbPromise = null;
return p;
}
function idbPut(state) {
return openDb().then(function(db) {
if (!db) return false;
return new Promise(function(resolve) {
try {
var tx = db.transaction([ "workspace" ], "readwrite");
tx.objectStore("workspace").put(state, "latest");
tx.oncomplete = function() {
resolve(true);
};
tx.onerror = tx.onabort = function() {
resolve(false);
};
} catch (_e) {
resolve(false);
}
});
});
}
function idbGet() {
return openDb().then(function(db) {
if (!db) return null;
return new Promise(function(resolve) {
try {
var tx = db.transaction([ "workspace" ], "readonly");
var request = tx.objectStore("workspace").get("latest");
request.onsuccess = function() {
resolve(request.result || null);
};
request.onerror = function() {
resolve(null);
};
} catch (_e) {
resolve(null);
}
});
});
}
function controlLocator(el, index) {
return {
id: el.id || "",
name: el.name || "",
index: index
};
}
function isPersistableControl(el) {
if (!el || el.closest && el.closest("[data-bb-pwa-exclude], #trackerModal, [role='dialog']")) return false;
var tag = String(el.tagName || "").toUpperCase();
if (tag !== "INPUT" && tag !== "SELECT" && tag !== "TEXTAREA") return false;
var type = String(el.type || "").toLowerCase();
return [ "password", "file", "button", "submit", "reset", "image" ].indexOf(type) < 0;
}
var WORK_GLOBALS = [ "__bbResolvedCompetitionId", "__bbResolvedSeasonType", "__bbQxActiveNamespace", "__bbQxEspnIds", "__h2hEntryCache", "__h2hGateRows", "__bbAutoH2H", "__bbAutoH2H1H", "__autoFetchEventMeta", "__lastRunParsed", "__lastRunFinalPicks", "__lastRunFinalLines", "__lastRunLeague", "__lastRunFixtureMeta", "__bbCrossLeague", "__bbMarketLineLookup", "__bbHandicapLookup", "__bbAutoH2HMeta", "__bbFetchStatsMeta", "__bbCurrentMatchMeta", "__bbL10Verified", "__bbL10StoreState" ];
function collectControls() {
var out = [], nodes = document.querySelectorAll("input, select, textarea"), nameCounts = {};
for (var i = 0; i < nodes.length; i++) {
var el = nodes[i];
if (!isPersistableControl(el)) continue;
var tag = String(el.tagName || "").toUpperCase();
var type = String(el.type || "").toLowerCase();
var name = String(el.name || "");
var nameIndex = name ? nameCounts[name] || 0 : 0;
if (name) nameCounts[name] = nameIndex + 1;
var row = Object.assign(controlLocator(el, nameIndex), {
tag: tag,
type: type,
disabled: !!el.disabled,
readOnly: !!el.readOnly,
value: String(el.value == null ? "" : el.value).slice(0, 1e5)
});
if (type === "checkbox" || type === "radio") row.checked = !!el.checked;
if (tag === "SELECT") {
row.multiple = !!el.multiple;
row.selectedValues = Array.prototype.filter.call(el.options || [], function(o) {
return !!o.selected;
}).map(function(o) {
return String(o.value);
});
var selected = el.options && el.selectedIndex >= 0 ? el.options[el.selectedIndex] : null;
if (selected) {
row.selectedOption = {
value: String(selected.value),
text: String(selected.textContent || ""),
disabled: !!selected.disabled,
data: {}
};
Array.prototype.forEach.call(selected.attributes || [], function(a) {
if (a.name.indexOf("data-") === 0) row.selectedOption.data[a.name] = String(a.value);
});
}
}
out.push(row);
}
return out;
}
function collectSectionState() {
var out = [];
document.querySelectorAll(".section[id], details[id], [aria-expanded][id]").forEach(function(el) {
var row = {
id: el.id,
tag: String(el.tagName || "").toUpperCase(),
className: String(el.className || "")
};
if (row.tag === "DETAILS") row.open = !!el.open;
if (el.hasAttribute("aria-expanded")) row.ariaExpanded = el.getAttribute("aria-expanded");
out.push(row);
});
return out;
}
function collectResultState() {
var table = document.getElementById("results");
if (!table) return null;
var detailState = [];
table.querySelectorAll("details").forEach(function(el, i) {
detailState.push({
index: i,
open: !!el.open
});
});
return {
html: String(table.innerHTML || ""),
visible: table.style.display !== "none",
className: String(table.className || ""),
ariaBusy: table.getAttribute("aria-busy"),
details: detailState
};
}
function liteNcaaPair(pair) {
try {
if (!pair || typeof pair !== "object" || pair.verified !== true) return null;
var A = pair.A || {}, B = pair.B || {};
if (!A.id || !B.id) return null;
var side = function(t) {
return {
id: String(t.id || ""),
division: String(t.division || ""),
canonicalName: String(t.canonicalName || t.name || ""),
competitionId: String(t.competitionId || ""),
appearances: t.appearances || 0,
score: t.score || 0
};
};
return {
verified: true,
lite: true,
sport: pair.sport || "",
asOf: pair.asOf || null,
leagueKey: pair.leagueKey || "",
pairCompetitionId: pair.pairCompetitionId || "",
requestedNames: cloneSafe(pair.requestedNames || {}),
bundle: null,
A: side(A),
B: side(B)
};
} catch (_liteErr) {
return null;
}
}
function compactNcaaPair(pair) {
if (!pair || typeof pair !== "object") return null;
var A = pair.A || {}, B = pair.B || {}, sourceBundle = pair.bundle || null, compactBundle = null;
if (sourceBundle && typeof sourceBundle === "object") {
var keepDivisions = Array.from(new Set([ String(A.division || ""), String(B.division || "") ].filter(Boolean)));
var byDivision = {};
keepDivisions.forEach(function(division) {
var rows = sourceBundle.byDivision && sourceBundle.byDivision[division];
if (Array.isArray(rows)) byDivision[division] = cloneSafe(rows);
});
compactBundle = {
sport: sourceBundle.sport || pair.sport || "",
years: cloneSafe(sourceBundle.years || []),
byDivision: byDivision,
errors: cloneSafe(sourceBundle.errors || []),
requests: cloneSafe(sourceBundle.requests || []),
availableDivisions: keepDivisions,
loadingStrategy: sourceBundle.loadingStrategy || "restored-workspace-snapshot",
at: sourceBundle.at || null
};
}
return {
verified: pair.verified === true,
sport: pair.sport || "",
asOf: pair.asOf || null,
leagueKey: pair.leagueKey || "",
pairCompetitionId: pair.pairCompetitionId || "",
requestedNames: cloneSafe(pair.requestedNames || {}),
bundle: compactBundle,
A: pair.A ? {
id: A.id || "",
division: A.division || "",
canonicalName: A.canonicalName || A.name || "",
competitionId: A.competitionId || "",
appearances: A.appearances || 0,
score: A.score || 0
} : null,
B: pair.B ? {
id: B.id || "",
division: B.division || "",
canonicalName: B.canonicalName || B.name || "",
competitionId: B.competitionId || "",
appearances: B.appearances || 0,
score: B.score || 0
} : null
};
}
