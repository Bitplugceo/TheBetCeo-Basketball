/* PART of index.html. Inside installBBOmega, piece 11 of 19. */
function bbALMemoryCompetitionFor(e) {
try {
const b0 = e && Array.isArray(e.batches) ? e.batches[0] : null;
if (!b0) return null;
const F = loadFacts();
if (!F || F.deferred || !Array.isArray(F.games) || !F.games.length) return null;
const expected = String(typeof bbALBatchCompetitionId === "function" ? bbALBatchCompetitionId(b0) || "" : "");
const wantA = bbALNormalizeName(b0.teamAName || ""), wantB = bbALNormalizeName(b0.teamBName || "");
if (!wantA || !wantB) return null;
const glg = factLeague(b0.league || e.league || "?");
const tLo = Number(e.t) - 3 * 36e5, tHi = Number(e.t) + 3 * 36e5;
const cands = [];
F.games.forEach(g => {
if (!g || !g.c || !g.c.ft || !Number.isFinite(Number(g.c.ft[0])) || !Number.isFinite(Number(g.c.ft[1]))) return;
if (!(Number(g.t) >= tLo && Number(g.t) <= tHi)) return;
const gut = String(g.ut || "").toLowerCase();
if (glg && gut && gut !== glg) return;
cands.push(g);
});
if (!cands.length) return null;
let use = null;


{
const byName = cands.filter(g => {
const hn = bbALNormalizeName(F.teamNames && F.teamNames[g.h] || ""), an = bbALNormalizeName(F.teamNames && F.teamNames[g.a] || "");
if (!hn || !an) return false;
return hn === wantA && an === wantB || hn === wantB && an === wantA;
});
if (byName.length === 1) use = byName[0];
}
if (!use) return null;
if (expected && use.competitionId != null && String(use.competitionId) !== expected && String(use.competitionId) !== "UNVERIFIED") return null;
const lines = side => ((side ? use.apAll : use.hpAll) || []).map(Number).filter(Number.isFinite);
const nm = id => String(F.teamNames && F.teamNames[id] || "");
return {
competitionId: use.competitionId != null && String(use.competitionId) !== "UNVERIFIED" ? String(use.competitionId) : expected,
fromMemory: true,
status: {
type: {
completed: true,
state: "post",
name: "STATUS_FINAL",
description: "Final"
}
},
competitors: [ {
id: String(use.h),
homeAway: "home",
name: nm(use.h),
score: Number(use.official[0]),
linescores: lines(0)
}, {
id: String(use.a),
homeAway: "away",
name: nm(use.a),
score: Number(use.official[1]),
linescores: lines(1)
} ]
};
} catch (_eMem) {
return null;
}
}
async function fetchCompetitionFor(lg, id) {
let comp = null;
try {
if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(lg) && typeof fetchIncrowdEuroCompetitionForEvent === "function") comp = await fetchIncrowdEuroCompetitionForEvent(lg, id); else if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(lg) && typeof fetchKblCompetitionForEvent === "function") comp = await fetchKblCompetitionForEvent(lg, id); else if ((typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(lg) || typeof bbIsGenericSrFallbackLeague === "function" && bbIsGenericSrFallbackLeague(lg)) && /^\d+$/.test(id) && typeof fetchSportradarCompetitionForEvent === "function") comp = await fetchSportradarCompetitionForEvent(lg, id); else {
const base = typeof getTrackedLeagueApiBase === "function" ? getTrackedLeagueApiBase(lg) : null;
if (base && /^\d+$/.test(id)) {
const ctl = new AbortController, tm = setTimeout(() => ctl.abort(), 8e3);
try {
const r = await fetch(base + "/summary?event=" + id + "&_=" + nowMs(), {
cache: "no-store",
mode: "cors",
signal: ctl.signal
});
if (r.ok) {
const d = await r.json();
comp = d && d.header && d.header.competitions && d.header.competitions[0] || null;
}
} finally {
clearTimeout(tm);
}
}
}
} catch (_e) {
comp = null;
}
return comp;
}
/* Design: Results are looked up from 2 hours after tip-off, around the clock. */
const SETTLE_GRACE_MS = 2 * MS_H;
const sleepMs = ms => new Promise(r => setTimeout(r, ms));
