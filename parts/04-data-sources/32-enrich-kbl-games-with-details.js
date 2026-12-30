/* PART of index.html. */
function kblIsDomesticRegular(g) {
const cat = String(g?.seasonCategory || "").toUpperCase();
if (cat === "R" || cat === "P" || cat === "PO" || cat === "PS") return true;
return false;
}
/* LOCKED INPUT loadKblGamesForStats: owner order, do not change. */
async function loadKblGamesForStats() {
const teamMap = await fetchKblTeamMap();
const now = new Date;
const from = new Date(now.getTime());
from.setFullYear(from.getFullYear() - 3);
const to = new Date(now.getTime());
to.setDate(to.getDate() + 7);
const rows = await fetchKblMatchList(kblYmd(from), kblYmd(to), "all", {
seasonGrade: 1,
maxAgeMs: 15 * 60 * 1e3
});
const seen = new Set;
const out = [];
(rows || []).forEach(raw => {
if (!kblIsDomesticRegular(raw)) return;
const n = kblNormalizeGame(raw, teamMap);
if (!n || !n.id || seen.has(n.id)) return;
n.feedScopeVerified = true;
n.feedScopeProvider = "kbl-official-domestic-regular";
n.feedScopeKey = "kbl:domestic-regular";
n.provider = "kbl";
seen.add(n.id);
out.push(n);
});
return out;
}
/* END LOCKED INPUT */
/* a record that answers without what is needed counts as missing the first three times; after that it is taken as it is, so one old game never blocks two teams for good */
function bbStillMissing(id) {
try {
const K = "BB_MISSING_TRIES_V1", o = JSON.parse(localStorage.getItem(K) || "{}"), m = o && typeof o === "object" && !Array.isArray(o) ? o : {}, now = Date.now();
let [ n, at ] = Array.isArray(m[id]) ? m[id].map(Number) : [ 0, 0 ];
/* asked again within ten minutes is the same try */
if (!(now - at >= 0 && now - at < 6e5)) {
n = (n || 0) + 1;
delete m[id]; m[id] = [ n, now ];
const keys = Object.keys(m); keys.slice(0, Math.max(0, keys.length - 400)).forEach(k => { delete m[k]; });
localStorage.setItem(K, JSON.stringify(m));
}
return n <= 3;
} catch (_e) {}
return true;
}
async function enrichKblGamesWithDetails(games, limit) {
const list = (games || []).slice(0, Math.max(0, limit == null ? 12 : Number(limit) || 0));
const results = [];
const batchSize = 8;
for (let i = 0; i < list.length; i += batchSize) {
if (window.__abortSignal && window.__abortSignal.aborted) break;
const batch = list.slice(i, i + batchSize);
const batchResults = await Promise.all(batch.map(async g => {
const detail = await fetchKblMatchDetail(g.id, {
maxAgeMs: 30 * 60 * 1e3
});
if (!detail) return Object.assign({}, g, { detailFailed: true });
const out = kblApplyDetailScoreStatus(Object.assign({}, g, { detailAsked: true, home: Object.assign({}, g.home), away: Object.assign({}, g.away) }), detail);
if (out && kblGameIsPlayed(out) && !(bbQuartersOf(out.home) && bbQuartersOf(out.away)) && bbStillMissing("kbl:" + g.id)) out.detailFailed = true;
return out;
}));
results.push(...batchResults);
}
/* the quarters are in now: only here the games can be kept for the quarter picks */
try { bbQxIngestRows(results, "korea_kbl", "kbl"); } catch (_qx) {}
const byId = new Map(results.map(g => [ String(g.id), g ]));
return (games || []).map(g => byId.get(String(g.id)) || g);
}
