/* PART of index.html. Inside bbEdgeLabModule, piece 2 of 5. */
var scopeCache = {
sig: "",
at: 0,
map: new Map
};
var asyncRefresher = null;
function scopes(force) {
var s = alState(), sig = scopeSig(), now = Date.now();
if (!force && scopeCache.sig === sig && now - scopeCache.at < 9e4) return scopeCache.map;
var had = parseInt(scopeCache.sig, 10) || 0, has = parseInt(sig, 10) || 0;
if (!force && scopeCache.at && asyncRefresher && had * 10 >= has * 9) {
try {
asyncRefresher();
} catch (_e) {}
return scopeCache.map;
}
var map = new Map;
try {
map = computeScopes(ledgerRows(s), now);
} catch (e) {
try {
console.warn("edge-lab scopes failed", e);
} catch (_e) {}
scopeCache = { sig: "", at: 0, map: scopeCache.good ? scopeCache.map : new Map, good: scopeCache.good === true, error: true };
return scopeCache.map;
}
scopeCache = {
sig: sig,
at: now,
map: map,
good: true
};
return map;
}
function pauseFor(league, market) {
/* Design: as long as the learner's records are not there yet, nobody knows which league or market is on hold, so nothing is given out as a pick. The run waits for them, and the storage gives up after 7 seconds, so this never lasts. */
var ls = alState();
if (!ls || ls.dbStatus === "opening") return {
paused: true,
scope: "learner-not-loaded",
label: "Learner records",
reason: "not loaded yet: picks are held as NO PLAY (shadow) until the learner's records arrive, so a paused league or market cannot give a real pick before they load"
};
var mk = lc(market), lg = lc(league) || "unknown", map = scopes(false);
if (scopeCache.error && !scopeCache.good) return {
paused: true,
scope: "unknown",
label: "Auto-pause",
reason: "it could not be worked out, so picks are held as NO PLAY until it can"
};
var lm = map.get("lm|" + lg + "|" + mk), gm = map.get("gm||" + mk), lgs = map.get("lg|" + lg + "|"), young = typeof window === "object" && window.bbNewLeagues ? window.bbNewLeagues.hold(lg, lgs && lgs.decidedTotal) : null;
if (young) return { paused: true, scope: "lg|" + lg + "|", label: "This league", reason: young };
if (lm && lm.status === "PAUSED") return {
paused: true,
scope: lm.key,
label: lm.label,
reason: lm.reason
};
if (lgs && lgs.status === "PAUSED") return {
paused: true,
scope: lgs.key,
label: lgs.label,
reason: lgs.reason
};
if (gm && gm.status === "PAUSED" && !(lm && lm.decidedTotal >= CFG.lm.min && lm.status === "ACTIVE")) return {
paused: true,
scope: gm.key,
label: gm.label,
reason: gm.reason
};
return {
paused: false
};
}
/* Design: Auto-pause stays live: a paused league or market is still predicted, and its picks are published as NO PLAY. */
