/* PART of index.html. Inside installBBOmega, piece 4 of 19. */
function bbFactRawHash(str) {
if (str === _fbRawHash.src) return _fbRawHash.hash;
let h = "";
try {
h = String(str.length) + ":" + cyrb53(str);
} catch (_e) {
h = String(str.length);
}
_fbRawHash = {
src: str,
hash: h
};
return h;
}
function loadFacts(force) {
if (window.__bbAutoParlayRunning === true || typeof window.bbBgOk === "function" && !window.bbBgOk()) {
if (FB) return FB;
return {
deferred: true,
key: "deferred-during-foreground-work",
games: [],
byTeam: new Map,
teamTs: new Map,
nameToId: new Map,
teamNames: {},
uts: new Map,
pref: new Map,
sourceCounts: {},
competitionCounts: {},
missingCompetitionIdentity: {
count: 0,
byLeague: {}
},
diagnostics: {
deferred: true
},
builtAt: nowMs(),
rtCache: new Map
};
}
if (FB && !force && FB.checkedAt && Date.now() - FB.checkedAt < 5e3) return FB;
let raw = "", qRaw = "", key = "", qStoreObj = null;
try {
raw = window.bbDurable && window.bbDurable.getBig("BB_TEAM_RESULTS_V1") || localStorage.getItem("BB_TEAM_RESULTS_V1") || "";
const qStore = typeof bbQxStoreLoad === "function" ? bbQxStoreLoad() : null;
qStoreObj = qStore;
qRaw = qStore ? "" : window.bbDurable && window.bbDurable.getBig("BB_QX_STORE_V1") || localStorage.getItem("BB_QX_STORE_V1") || "";
const learnerState = window.bbALGetState && window.bbALGetState();
const ledgerBatches = learnerState && Array.isArray(learnerState.batches) ? learnerState.batches : [];
const ledgerSettled = ledgerBatches.reduce((n, b) => n + (b.markets || []).filter(m => m && m.actualValue != null && m.settledAt).length, 0);
const ledgerLatest = ledgerBatches.reduce((n, b) => Math.max(n, Number(b.capturedAtMs) || 0, ...(b.markets || []).map(m => Date.parse(m && m.settledAt) || 0)), 0);
key = bbFactRawHash(raw) + ":" + raw.length + ":" + raw.slice(-40) + "|Q:" + (qStoreObj ? (Number(window.__bbQxVer) || 0) + ":" + Object.keys(qStoreObj.games || {}).length : qRaw.length + ":" + qRaw.slice(-40) + ":" + bbFactRawHash(qRaw)) + "|L:" + ledgerBatches.length + ":" + ledgerSettled + ":" + ledgerLatest;
} catch (_e) {}
if (FB && !force && FB.key === key) {
FB.checkedAt = Date.now();
return FB;
}
if (qStoreObj) {
try {
qRaw = JSON.stringify(qStoreObj);
} catch (_e) {
qRaw = "";
}
}
let store = {};
let qx = {};
try {
store = JSON.parse(raw || "{}") || {};
} catch (_e) {
store = {};
}
try {
qx = typeof qRaw === "string" ? JSON.parse(qRaw || "{}") || {} : qRaw || {};
} catch (_e) {
qx = {};
}
store.games = store.games || {};
store.teams = store.teams || {};
Object.keys(qx.teams || {}).forEach(id => {
if (!store.teams[id]) store.teams[id] = qx.teams[id];
});
Object.keys(qx.games || {}).forEach(id => {
const g = qx.games[id];
if (!g) return;
const regulation = typeof bbQxRegOnlyRecord === "function" ? bbQxRegOnlyRecord(g, g.league || g.utn || g.ut) : null;
if (!regulation) return;
const h = String(g.hKey || (g.ns ? g.ns + "::" + g.h : g.h || ""));
const a = String(g.aKey || (g.ns ? g.ns + "::" + g.a : g.a || ""));
if (!h || !a) return;
