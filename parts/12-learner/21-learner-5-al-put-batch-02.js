/* PART of index.html. Inside installBBAutonomousLearner, piece 5 of 26. */
function bbIRLoadState() {
try {
const s = JSON.parse(localStorage.getItem(BB_INPUT_REPAIR_STATE_KEY) || "null");
if (s && typeof s === "object" && !Array.isArray(s)) return s;
} catch (_e) {}
return {
phase: "idle",
cursor: 0,
counts: {},
version: 0
};
}
function bbIRPersistState(state) {
try {
state.lastPersistAt = Date.now();
localStorage.setItem(BB_INPUT_REPAIR_STATE_KEY, JSON.stringify(state));
} catch (_e) {}
}
function bbIRNormLg(lg) {
return typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(lg || "unknown") : String(lg || "unknown").toLowerCase().trim();
}
function bbIRTeamKey(league, id, name) {
try {
if (typeof bbTeamKey === "function") return bbTeamKey(league, id, name, null);
} catch (_e) {}
const lg = bbIRNormLg(league);
const cid = id == null ? "" : String(id).trim();
if (/^\d+$/.test(cid)) return lg + ":id:" + cid.replace(/^0+(?=\d)/, "");
const nm = String(name || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "");
return nm ? lg + ":n:" + nm : "";
}
function bbIRPushGame(idx, lg, key, game) {
if (!key || !Number.isFinite(game.ts) || !Number.isFinite(game.scored) || !Number.isFinite(game.allowed)) return;
let list = idx.get(key);
if (!list) idx.set(key, list = []);
list.push(game);
}
function bbIRAddBatchGames(idx, batch) {
if (!batch || !batch.league) return;
const lg = bbIRNormLg(batch.league);
const ts = Number(batch.eventDateMs);
if (!Number.isFinite(ts)) return;
const keyA = bbIRTeamKey(batch.league, batch.teamAId, batch.teamAName);
const keyB = bbIRTeamKey(batch.league, batch.teamBId, batch.teamBName);
if (!keyA || !keyB || keyA === keyB) return;
let actA = NaN, actB = NaN, total = NaN, clash = false;
(Array.isArray(batch.markets) ? batch.markets : []).forEach(m => {
const mk = String(m && m.marketKey || "").toLowerCase();
const v = bbALNum(m && m.actualValue);
if (v == null) return;
const had = mk === "team_a" ? actA : mk === "team_b" ? actB : mk === "ft" ? total : v;
if (Number.isFinite(had) && had !== v) clash = true;
if (mk === "team_a") actA = v;
else if (mk === "team_b") actB = v;
else if (mk === "ft") total = v;
});
if (!Number.isFinite(actA) && Number.isFinite(actB) && Number.isFinite(total)) actA = total - actB;
if (!Number.isFinite(actB) && Number.isFinite(actA) && Number.isFinite(total)) actB = total - actA;
if (clash || ![ actA, actB ].every(v => Number.isInteger(v) && v >= 0) || Number.isFinite(total) && Math.abs(actA + actB - total) > 0.5) return;
const gid = lg + "|" + String(batch.eventId || batch.eventKey || keyA + "|" + keyB + "|" + ts);
bbIRPushGame(idx, lg, keyA, {
ts: ts,
scored: actA,
allowed: actB,
eventId: gid,
lg: lg
});
bbIRPushGame(idx, lg, keyB, {
ts: ts,
scored: actB,
allowed: actA,
eventId: gid,
lg: lg
});
}
