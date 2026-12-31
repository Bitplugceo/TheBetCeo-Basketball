/* PART of index.html. */
/* LOCKED INPUT bbEuroRefreshCurrentAdvancedRows: owner order, do not change. */
function bbEuroRefreshCurrentAdvancedRows(game, league) {
try {
const root = typeof AppState !== "undefined" ? AppState.context?.data : null;
if (!root || String(root.league || root.leagueKey || "").toLowerCase() !== String(league || "").toLowerCase()) return;
const id = String(game.id || game.identifier || "");
if (!id) return;
[ "A", "B" ].forEach(side => {
const data = root[side], overall = data && data.overall;
if (!overall || !Array.isArray(overall.overallGameRows)) return;
let changed = false;
const targetPools = [ overall.overallGameRows, overall.overallGameRows5 ].filter(Array.isArray);
targetPools.forEach(pool => pool.forEach(row => {
if (String(row.eventId || "") !== id) return;
const code = String(row.teamId || "").toUpperCase();
const audit = game.__bbPaceAuditByClub && game.__bbPaceAuditByClub[code];
if (audit) {
row.paceAudit = audit;
changed = true;
}
}));
if (changed) {
const source5 = Array.isArray(overall.overallGameRows5) && overall.overallGameRows5.length ? overall.overallGameRows5 : overall.overallGameRows;
overall.paceAuditRows = source5.map(r => r.paceAudit).filter(Boolean);
data.ortg5 = overall.overallGameRows.filter(r => r.paceAudit?.status === "available").map(r => r.paceAudit.metrics.ortg).slice(0, 20);
data.drtg5 = overall.overallGameRows.filter(r => r.paceAudit?.status === "available").map(r => r.paceAudit.metrics.drtg).slice(0, 20);
data.pace5 = overall.overallGameRows.filter(r => r.paceAudit?.status === "available").map(r => r.paceAudit.metrics.pacePer48).slice(0, 20);
}
});
} catch (_e) {}
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroScheduleHistoryBoxscores: owner order, do not change. */
function bbEuroScheduleHistoryBoxscores(jobs, onSettled) {
const state = window.__bbEuroBoxscoreQueue || (window.__bbEuroBoxscoreQueue = {
jobs: [],
keys: new Set,
retryAfter: new Map,
running: false,
lastRequestAt: 0,
requests: 0,
completed: 0,
failed: 0
});
if (!state.retryAfter) state.retryAfter = new Map;
(jobs || []).forEach(job => {
const key = bbEuroBoxscoreCacheKey(job.game, job.competition);
const retryAt = state.retryAfter.get(key) || 0;
if (!key || state.keys.has(key) || retryAt > Date.now() || bbEuroReadCachedGameBoxscore(job.game, job.competition)) return;
state.keys.add(key);
state.jobs.push({
...job,
key: key,
onSettled: onSettled
});
});
if (state.running || !state.jobs.length) return state;
const pump = async () => {
if (state.running) return;
state.running = true;
try {
while (state.jobs.length) {
const job = state.jobs.shift();
const wait = Math.max(0, 650 - (Date.now() - state.lastRequestAt));
if (wait) await new Promise(resolve => setTimeout(resolve, wait));
let _okLog = false;
try {
const box = await bbEuroFetchGameBoxscore(job.game, job.competition);
state.lastRequestAt = Date.now();
state.requests++;
if (box.ok && bbEuroApplyHistoryBoxscore(job.game, box, job.league)) {
state.completed++;
state.retryAfter.delete(job.key);
try {
if (typeof job.onSettled === "function") job.onSettled();
} catch (_onSettledErr) {}
} else {
state.failed++;
state.retryAfter.set(job.key, Date.now() + 5 * 60 * 1e3);
}
_okLog = !!box.ok;
} catch (_jobErr) {
state.failed++;
try {
if (typeof engineDebug === "function") engineDebug("EuroLeague boxscore job threw", {
key: job.key,
error: String(_jobErr && _jobErr.message || _jobErr)
});
} catch (_e) {}
} finally {
state.keys.delete(job.key);
}
try {
if (typeof engineDebug === "function") engineDebug("EuroLeague background boxscore enrichment", {
key: job.key,
ok: _okLog,
completed: state.completed,
failed: state.failed,
queued: state.jobs.length
});
