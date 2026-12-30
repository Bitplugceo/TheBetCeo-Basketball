/* PART of index.html. Inside installBBOmega, piece 2 of 19. */
async function kvSet(key, val) {
const db = await kvOpen();
if (val == null) {
try { localStorage.removeItem("BB_OMEGA_KV2_" + key); localStorage.removeItem("BB_OMEGA_KV_" + key); } catch (_e) {}
if (!db || await kvWriteDb(db, key, null)) return true;
try { localStorage.setItem("BB_OMEGA_KV2_" + key, JSON.stringify({ __gone: 1 })); return true; } catch (_e) { return false; }
}
if (db && await kvWriteDb(db, key, val)) {
try {
localStorage.removeItem("BB_OMEGA_KV2_" + key);
localStorage.removeItem("BB_OMEGA_KV_" + key);
} catch (_e) {}
return true;
}
try {
/* a value the big storage refused is the newest one: it is kept under its own name and read first */
localStorage.setItem((db ? "BB_OMEGA_KV2_" : "BB_OMEGA_KV_") + key, JSON.stringify(val));
return true;
} catch (_e) {
return false;
}
}
async function kvGet(key) {
const db = await kvOpen();
const lsKey = "BB_OMEGA_KV_" + key;
try {
const late = JSON.parse(localStorage.getItem("BB_OMEGA_KV2_" + key) || "null");
if (late != null && late.__gone === 1) {
if (db && await kvWriteDb(db, key, null)) localStorage.removeItem("BB_OMEGA_KV2_" + key);
return null;
}
if (late != null) {
if (db && await kvWriteDb(db, key, late)) localStorage.removeItem("BB_OMEGA_KV2_" + key);
return late;
}
} catch (_e) {}
if (db) {
const v = await new Promise(res => {
try {
const rq = db.transaction([ KV_STORE ], "readonly").objectStore(KV_STORE).get(key);
rq.onsuccess = () => res(rq.result == null ? null : rq.result);
rq.onerror = () => res(null);
} catch (_e) {
res(null);
}
});
if (v != null) return v;
let fb = null;
try {
fb = JSON.parse(localStorage.getItem(lsKey) || "null");
} catch (_e) {
fb = null;
}
if (fb == null) return null;
await kvWriteDb(db, key, fb);
return fb;
}
try {
return JSON.parse(localStorage.getItem(lsKey) || "null");
} catch (_e) {
return null;
}
}
const HIST_RECOVERY_KEY = "verifiedHistoricalRecoveryV3";
async function histCpSave(cp) {
return await kvSet(HIST_RECOVERY_KEY, cp);
}
async function histCpLoad() {
return await kvGet(HIST_RECOVERY_KEY);
}
const HIST_RECOVERY_CHUNK = 40;
let histRecoveryBusy = false, histRecoveryPromise = null;
const histValidScore = v => bbStrictFinite(v) && Number(v) >= 0 && Number(v) <= 200 && Math.abs(Number(v) - Math.round(Number(v))) < 1e-6;
const histValidTotal = v => bbStrictFinite(v) && Number(v) >= 0 && Number(v) <= 400 && Math.abs(Number(v) - Math.round(Number(v))) < 1e-6;
const histValidMargin = v => bbStrictFinite(v) && Math.abs(Number(v)) <= 200 && Math.abs(Number(v) - Math.round(Number(v))) < 1e-6;
const histListsOk = l => !!(l && Array.isArray(l.a) && Array.isArray(l.b) && l.a.length === l.b.length && l.a.concat(l.b).every(v => typeof v === "number" && histValidScore(v)));
const histNorm = v => norm(v).replace(/\s+/g, " ").trim();
function histBatchId(b) {
return String(b && b.id || "legacy:" + cyrb53(JSON.stringify([ b && b.eventId, b && b.eventDateMs, b && b.capturedAtMs, b && b.eventKey, b && b.teamAName, b && b.teamBName ])));
}
function histBatchKey(b) {
const settled = (b && Array.isArray(b.markets) ? b.markets : []).map(m => [ String(m && m.marketKey || "").toLowerCase(), m && m.actualValue != null ? Number(m.actualValue) : null, m && m.settledAt || null, String(m && m.result || "").toUpperCase() ]).sort((a, c) => String(a[0]).localeCompare(String(c[0])));
return histBatchId(b) + ":" + cyrb53(JSON.stringify(settled));
}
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
function histEventRow(ev) {
const get = k => ev.markets && ev.markets[k] ? Number(ev.markets[k].value) : null;
let scoreA = get("team_a"), scoreB = get("team_b"), scoreSource = "verified-team-totals";
const total = get("ft"), signedMarginA = get("winner");
if ((!histValidScore(scoreA) || !histValidScore(scoreB)) && histValidTotal(total) && histValidMargin(signedMarginA)) {
const x = (total + signedMarginA) / 2, y = (total - signedMarginA) / 2;
if (histValidScore(x) && histValidScore(y)) {
scoreA = x;
scoreB = y;
scoreSource = "verified-total-plus-team-A-margin";
}
}
if (!histValidScore(scoreA) || !histValidScore(scoreB)) return {
row: null,
reason: "NO_VERIFIED_TEAM_SCORE_PAIR"
};
if (histValidTotal(total) && histValidMargin(signedMarginA)) {
const x = (total + signedMarginA) / 2, y = (total - signedMarginA) / 2;
if (histValidScore(x) && histValidScore(y) && (Math.abs(x - scoreA) > .01 || Math.abs(y - scoreB) > .01)) return {
row: null,
reason: "FT_SCORE_RECONCILIATION_CONFLICT"
};
}
const teamAName = String(ev.teamA || "").trim(), teamBName = String(ev.teamB || "").trim();
const a = histNorm(teamAName), b = histNorm(teamBName);
if (!a || !b || a === b) return {
row: null,
reason: "TEAM_IDENTITY_CONFLICT"
};
let roleA = ev.roleA === "home" || ev.roleA === "away" ? ev.roleA : "";
const fm = ev.fixtureMeta || {};
if (!roleA) {
const home = histNorm(fm.homeTeam || fm.homeTeamName || fm.home && (fm.home.name || fm.home.displayName) || "");
const away = histNorm(fm.awayTeam || fm.awayTeamName || fm.away && (fm.away.name || fm.away.displayName) || "");
if (home && away && home !== away) roleA = a === home && b === away ? "home" : a === away && b === home ? "away" : "";
}
const teamAId = "learner:" + a.replace(/[^a-z0-9]+/g, "_");
const teamBId = "learner:" + b.replace(/[^a-z0-9]+/g, "_");
const homeKnown = !!roleA, homeIsA = roleA === "home";
const homeId = homeKnown ? homeIsA ? teamAId : teamBId : teamAId;
const awayId = homeKnown ? homeIsA ? teamBId : teamAId : teamBId;
const orient = (x, y) => x == null || y == null ? {
h: null,
a: null
} : {
h: homeKnown ? homeIsA ? x : y : x,
a: homeKnown ? homeIsA ? y : x : y
};
const validPair = (k1, k2) => histValidScore(get(k1)) && histValidScore(get(k2)) ? orient(get(k1), get(k2)) : {
h: null,
a: null
};
const emptyPair = () => ({
h: null,
a: null
});
let h1 = validPair("h1_team_a", "h1_team_b"), h2 = emptyPair();
const expectedH = homeKnown ? homeIsA ? scoreA : scoreB : scoreA, expectedA = homeKnown ? homeIsA ? scoreB : scoreA : scoreB;
if (h1.h != null && (h1.h > expectedH || h1.a > expectedA)) h1 = emptyPair();
const q = [ validPair("q1_team_a", "q1_team_b"), emptyPair(), emptyPair(), emptyPair() ];
if (q[0].h != null && (q[0].h > expectedH || q[0].a > expectedA)) q[0] = emptyPair();
let rp = null;
try {
const r = typeof getLeagueRegulationPeriods === "function" ? Number(getLeagueRegulationPeriods(ev.league)) : NaN;
if (r === 2 || r === 4) rp = r;
} catch (_e) {}
const lists = ev.finalPeriods;
if (rp && histListsOk(lists) && lists.a.length >= rp) {
const part = idx => orient(idx.reduce((s, i) => s + Number(lists.a[i]), 0), idx.reduce((s, i) => s + Number(lists.b[i]), 0));
if (h1.h == null) h1 = part(rp === 4 ? [ 0, 1 ] : [ 0 ]);
h2 = part(rp === 4 ? [ 2, 3 ] : [ 1 ]);
if (rp === 4) q.forEach((x, i) => { if (x.h == null) q[i] = part([ i ]); });
}
const h = expectedH, aw = expectedA;
const c = ev.competition || {};
const h1A = h1.h == null ? null : homeKnown ? homeIsA ? h1.h : h1.a : h1.h, h1B = h1.h == null ? null : homeKnown ? homeIsA ? h1.a : h1.h : h1.a;
const h2A = h2.h == null ? null : homeKnown ? homeIsA ? h2.h : h2.a : h2.h, h2B = h2.h == null ? null : homeKnown ? homeIsA ? h2.a : h2.h : h2.a;
const qA = q.map(x => x.h == null ? null : homeKnown ? homeIsA ? x.h : x.a : x.h), qB = q.map(x => x.h == null ? null : homeKnown ? homeIsA ? x.a : x.h : x.a);
const fp = ev.finalPeriods, need = rp || 0, periodsOk = !!(need && histListsOk(fp) && fp.a.length >= need);
if (!periodsOk) return { row: null, reason: "NO_PERIOD_SCORES" };
const aIsHome = !homeKnown || homeIsA, sumOf = x => x.reduce((s, v) => s + Number(v), 0);
if (sumOf(fp.a) !== scoreA || sumOf(fp.b) !== scoreB) return { row: null, reason: "PERIODS_DO_NOT_ADD_UP" };
const row = {
t: Math.floor(Number(ev.eventDateMs) / 1e3),
ut: ev.league,
h: homeId,
a: awayId,
hr: h,
ar: aw,
eventId: String(ev.eventId),
competitionId: c.id == null ? null : String(c.id),
competitionName: c.name || null,
seasonId: c.seasonId == null ? null : String(c.seasonId),
sourceProvenance: "verified-pregame-ledger",
sourceBatches: (ev.sourceBatchIds || []).slice(-20),
roleA: roleA || "unknown",
homeKnown: homeKnown,
h1h: h1.h,
h1a: h1.a,
h2h: h2.h,
h2a: h2.a,
q1h: q[0].h,
q1a: q[0].a,
q2h: q[1].h,
q2a: q[1].a,
q3h: q[2].h,
q3a: q[2].a,
q4h: q[3].h,
q4a: q[3].a,
teamScores: {
[teamAId]: {
ft: [ scoreA, scoreB ],
h1: h1A == null ? null : [ h1A, h1B ],
h2: h2A == null ? null : [ h2A, h2B ],
q1: qA[0] == null ? null : [ qA[0], qB[0] ],
q2: qA[1] == null ? null : [ qA[1], qB[1] ],
q3: qA[2] == null ? null : [ qA[2], qB[2] ],
q4: qA[3] == null ? null : [ qA[3], qB[3] ]
},
[teamBId]: {
ft: [ scoreB, scoreA ],
h1: h1A == null ? null : [ h1B, h1A ],
h2: h2A == null ? null : [ h2B, h2A ],
q1: qA[0] == null ? null : [ qB[0], qA[0] ],
q2: qA[1] == null ? null : [ qB[1], qA[1] ],
q3: qA[2] == null ? null : [ qB[2], qA[2] ],
q4: qA[3] == null ? null : [ qB[3], qA[3] ]
}
},
hp: (aIsHome ? fp.a : fp.b).slice(),
ap: (aIsHome ? fp.b : fp.a).slice(),
rp: rp,
fr: false,
ot: fp.a.length > need,
src: scoreSource,
eventIdentityVerified: true,
finalScoreVerified: true,
periodDataStatus: [ h1.h != null ? "H1" : "H1_MISSING", h2.h != null ? "H2" : "H2_MISSING" ].concat(q.map((x, i) => x.h != null ? "Q" + (i + 1) : "Q" + (i + 1) + "_MISSING"))
};
if (!Number.isFinite(row.t) || row.t <= 0) return {
row: null,
reason: "INVALID_EVENT_DATE"
};
return {
row: row,
reason: null
};
}
