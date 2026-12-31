/* PART of index.html. Inside installBBAutonomousLearner, piece 13 of 26. */
function bbALQxStoreMatches(league, eventId) {
try {
if (typeof bbQxStoreLoad !== "function") return [];
const store = bbQxStoreLoad();
if (!store || !store.games) return [];
const lg = String(league || "").trim().toLowerCase(), eid = String(eventId || "").trim();
if (!lg || !eid || !/^\d+$/.test(eid)) return [];
const suffix = ":" + lg + ":" + eid;
const out = [];
/* the keys of the store by their last part, the number of the game */
let _by = bbALQxStoreMatches.by;
if (!_by || _by.of !== store.games || _by.ver !== window.__bbQxVer) {
_by = bbALQxStoreMatches.by = { of: store.games, ver: window.__bbQxVer, map: new Map };
Object.keys(store.games).forEach(k => { const id = k.slice(k.lastIndexOf(":") + 1); if (!_by.map.has(id)) _by.map.set(id, []); _by.map.get(id).push(k); });
}
(_by.map.get(eid) || []).forEach(k => {
if (!k.endsWith(suffix)) return;
const g = store.games[k];
if (!g || g.rv !== true) return;
const gut = String(g.utn != null ? g.utn : "").trim().toLowerCase();
if (gut && gut !== lg) return;
out.push({
key: k,
game: g
});
});
return out;
} catch (_e) {
return [];
}
}
function bbALQxSyntheticCompetition(league, matches) {
try {
if (!matches || !matches.length) return null;
const _fin = v => v != null && typeof v !== "boolean" && String(v).trim() !== "" && Number.isFinite(Number(v));
let pick = null;
for (let i = 0; i < matches.length; i++) {
const g = matches[i] && matches[i].game;
if (!g || !_fin(g.hr) || !_fin(g.ar) || Number(g.hr) < 0 || Number(g.ar) < 0) return null;
if (!pick) pick = {
key: matches[i].key,
game: g,
hr: Number(g.hr),
ar: Number(g.ar)
}; else {
if (Number(g.hr) !== pick.hr || Number(g.ar) !== pick.ar) return null;
const parts = x => [ x.hp, x.ap ].every(l => Array.isArray(l) && l.length) ? JSON.stringify([ x.hp.map(Number), x.ap.map(Number) ]) : "";
if (parts(g) && parts(pick.game) && parts(g) !== parts(pick.game)) return null;
if (parts(g) && !parts(pick.game)) { pick.key = matches[i].key; pick.game = g; }
}
}
if (!pick) return null;
const g = pick.game;
const store = typeof bbQxStoreLoad === "function" ? bbQxStoreLoad() : null;
const nm = id => String(store && store.teams && (store.teams[id] != null ? store.teams[id] : "") || "");
return {
competitionId: g.competitionId != null && String(g.competitionId) !== "" ? String(g.competitionId) : null,
league: String(league || ""),
qxKey: pick.key,
eventMs: Number(g.t) > 0 ? Number(g.t) * 1e3 : null,
status: {
type: {
completed: true,
state: "post",
name: "STATUS_FINAL",
description: "Final"
}
},
competitors: [ {
id: String(g.h || ""),
homeAway: "home",
name: nm(g.hKey) || nm(g.h),
score: pick.hr,
linescores: Array.isArray(g.hp) ? g.hp.map(Number) : []
}, {
id: String(g.a || ""),
homeAway: "away",
name: nm(g.aKey) || nm(g.a),
score: pick.ar,
linescores: Array.isArray(g.ap) ? g.ap.map(Number) : []
} ]
};
} catch (_e) {
return null;
}
}
