/* PART of index.html. Inside installBBAutonomousLearner, piece 1 of 26. */
(function installBBAutonomousLearner() {
"use strict";
if (window.__bbAutonomousLearnerInstalled) return;
window.__bbAutonomousLearnerInstalled = true;
let BB_AL_HARDCODED_DEFAULTS = {
thresholdMultipliers: {},
projectionModels: {}
};
const BB_AL_DB_NAME = "BB_AUTONOMOUS_LEARNER_DB_V1";
/* no number = the one the phone already has; it goes up only to make a missing list */
let BB_AL_DB_VERSION;
function bbALStores(db) {
if (!db.objectStoreNames.contains("batches")) {
const store = db.createObjectStore("batches", {
keyPath: "id"
});
store.createIndex("eventId", "eventId", {
unique: false
});
store.createIndex("capturedAtMs", "capturedAtMs", {
unique: false
});
}
if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", {
keyPath: "key"
});
}
const BB_AL_SCHEMA_VERSION = 1;
const BB_AL_MAX_VISIBLE_ROWS = 40;
const BB_AL_MAX_CHANGE_LOG = 300;
const BB_AL_MIN_NEW_SETTLED = 12;
const BB_AL_MIN_THRESHOLD_EVENTS = 120;
const BB_AL_THRESHOLD_MULT_MIN = .8;
const BB_AL_THRESHOLD_MULT_MAX = 1.2;
const BB_AL_MARKETS = new Set([ "ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "q1", "q2", "q3", "q4", "q1_team_a", "q1_team_b", "hq", "lq", "winner", "handicap" ]);
const BB_AL_TOTAL_MARKETS = new Set([ "ft", "h1", "h2", "hq", "lq", "q1", "q2", "q3", "q4" ]);
const BB_AL_TEAM_MARKETS = new Set([ "team_a", "team_b", "h1_team_a", "h1_team_b", "q1_team_a", "q1_team_b" ]);
const BB_AL_SETTLE_ONLY_MARKETS = new Set([ "w_ou" ].concat(MoreMarkets.LIST.map(d => d.k)));
let bbALDB = null;
let bbALInitPromise = null;
let bbALInitGen = 0;
let bbALPendingWrites = [];
let bbALLastTrainingTimer = null;
let bbALTrainingBusy = false;
let bbALTrainingRerunRequested = false, bbALTrainingRerunForce = false, bbALTrainingNextForce = false;
let bbALWriteChain = Promise.resolve();
let bbALPutQueue = [], bbALPutScheduled = false;
let bbALFallbackBatchWriteTimer = null;
let bbALFallbackWriteRetries = 0;
let bbALFallbackBatchWriteQueue = new Map;
let bbALFallbackBatchWriteResolvers = [];
let bbALMarketRowsCache = null;
let bbALSettledGateIndexCache = null;
let bbALForecastErrorRowsCache = new Map;
let bbALForecastErrorProfileCache = new Map;
let bbALTrainingRowsCache = new Map;
let bbALThresholdEventsCache = new Map;
let bbALInsightsCache = null;
let bbALSizeEstimateDirty = true;
let bbALApproxBytesById = new Map;
const g_bbAL = {
schemaVersion: BB_AL_SCHEMA_VERSION,
mode: "GUARD",
dbStatus: "opening",
researchOverrides: {},
fallbackWarning: "",
thresholdMultipliers: Object.assign({}, BB_AL_HARDCODED_DEFAULTS.thresholdMultipliers || {}),
models: Object.assign({}, BB_AL_HARDCODED_DEFAULTS.projectionModels || {}),
changes: [],
canaries: [],
lastTrainingAt: null,
lastTrainingBatchCount: 0,
lastTrainingSettledKeys: 0,
lastTrainingSummary: {},
lastNotice: "Booting autonomous ledger",
batches: [],
storageBytesEstimate: 0,
legacyTrackerImported: 0,
legacyShadowImported: 0,
legacyMigrationStatus: "NOT STARTED",
legacyTrackerScanned: false,
legacyShadowScanned: false
};
try {
window.__bbALState = g_bbAL;
} catch (_eALState) {}
function bbALNowIso() {
return (new Date).toISOString();
}
function bbALYieldToBrowser() {
return new Promise(resolve => setTimeout(resolve, 12));
}
