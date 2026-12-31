/* PART of index.html. Inside installBBOmega, piece 2 of 19. */
function histRecoverySummary(cp) {
cp = cp || {};
return {
recoveryVersion: 3,
status: String(cp.status || "starting").toUpperCase(),
sourceRecords: Number(cp.sourceRecords) || 0,
processed: Number(cp.processed) || 0,
pending: Number(cp.pending) || 0,
eligibleBatches: Number(cp.eligibleBatches) || 0,
verifiedEvents: Number(cp.verifiedEvents) || 0,
recoveredGames: Number(cp.recoveredGames) || 0,
marginBlockedRecords: Number(cp.marginBlockedRecords) || 0,
excluded: Number(cp.excluded) || 0,
exclusionReasons: cp.exclusionReasons || {},
lastProcessedAt: Number(cp.lastProcessedAt) || 0,
completedAt: Number(cp.completedAt) || 0,
lastError: cp.lastError || null
};
}
function histFixtureMeta(b) {
return b && b.fixtureMeta && typeof b.fixtureMeta === "object" ? b.fixtureMeta : {};
}
function histCompetition(b) {
const f = histFixtureMeta(b), c = f.competition || f.comp || f.tournament || f.uniqueTournament || {};
return {
id: (v => v != null && v !== "" ? v : b && b.league && String(b.league).trim().toLowerCase() !== "unknown" ? "lg:" + String(b.league).trim().toLowerCase() : null)(f.competitionId || f.competitionID || f.competition_id || f.tournamentId || f.uniqueTournamentId || c.id || c.uid || c.competitionId || b && (b.competitionId || b.competitionID || b.competition_id || b.tournamentId)),
name: f.competitionName || f.tournamentName || c.name || f.leagueName || b && (b.competitionName || b.tournamentName) || null,
seasonId: f.seasonId || f.seasonCode || f.season && (f.season.id || f.season.code) || b && (b.seasonId || b.seasonCode) || null
};
}
function histStoreRead() {
let raw = "";
try {
raw = window.bbDurable && window.bbDurable.getBig("BB_TEAM_RESULTS_V1") || localStorage.getItem("BB_TEAM_RESULTS_V1") || "";
} catch (_e) {}
try {
const o = JSON.parse(raw || "{}");
if (o && typeof o === "object") {
o.games = o.games || {};
o.teams = o.teams || {};
return o;
}
} catch (_e) {}
return {
games: {},
teams: {}
};
}
async function histStoreWrite(store) {
try {
return await histStoreWriteRaw(store);
} finally {
try {
if (typeof bbQxIndexInvalidate === "function") bbQxIndexInvalidate();
} catch (_inv) {}
}
}
async function histStoreWriteRaw(store) {
if (store && typeof store === "object") store.maxGames = window.bbDurable ? 12e3 : 6e3;
const packed = JSON.stringify(store);
let queued = false;
try {
if (window.bbDurable && typeof window.bbDurable.setBig === "function") queued = window.bbDurable.setBig("BB_TEAM_RESULTS_V1", packed) === true;
} catch (_e) {}
if (queued && window.bbDurable && typeof window.bbDurable.flush === "function") {
try {
if (await window.bbDurable.flush() === true) return "IndexedDB";
} catch (_e) {}
}
try {
localStorage.setItem("BB_TEAM_RESULTS_V1", packed);
return "localStorage fallback";
} catch (_e) {
return "in-memory only; persistent write failed";
}
}
