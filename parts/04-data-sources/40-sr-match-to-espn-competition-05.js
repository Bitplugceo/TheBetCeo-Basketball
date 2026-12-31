/* PART of index.html. */
const __srRegPeriodsCache = new Map;
/* LOCKED INPUT srRegPeriodsForUtid: owner order, do not change. */
function srRegPeriodsForUtid(utid) {
const u = String(utid);
if (__srRegPeriodsCache.has(u)) return __srRegPeriodsCache.get(u);
let out = null;
try {
if (typeof SR_LEAGUES === "object" && typeof getLeagueRegulationPeriods === "function") {
const seen = new Set;
Object.keys(SR_LEAGUES).forEach(k => {
if ((SR_LEAGUES[k].ut || []).some(x => String(x) === u)) seen.add(getLeagueRegulationPeriods(k));
});
out = seen.size === 1 ? Array.from(seen)[0] : null;
}
} catch (_eRp) {
out = null;
}
if (out !== null) __srRegPeriodsCache.set(u, out);
return out;
}
/* END LOCKED INPUT */
