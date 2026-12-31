/* PART of index.html. Inside installBBOmega, piece 8 of 19. */
function bbOmegaQxSeriesFor(b, mk) {
try {
const evMs = Number(b && b.eventDateMs);
if (!Number.isFinite(evMs) || evMs <= 0) return null;
const capMs = Number(b.capturedAtMs);
const cutoff = Number.isFinite(capMs) && capMs > 0 ? Math.min(evMs, capMs - 3.5 * MS_H) : evMs;
const fA = b.fixtureMeta || {};
const nameA = b.teamAName || fA.teamAName || fA.homeTeamName || b.homeTeam || "";
const nameB = b.teamBName || fA.teamBName || fA.awayTeamName || b.awayTeam || "";
const an = bbOmegaNormTeamName(nameA), bn = bbOmegaNormTeamName(nameB);
if (!an || !bn || an === bn) return null;
const lg = String(b.league || "").trim().toLowerCase();
const idx = bbOmegaQxSeriesIndex();
const side = team => {
const arr = [];
idx.games.forEach(e => {
if (e.t >= cutoff) return;
if (lg && e.lg && e.lg !== lg) return;
let pts = null, opp = null;
if (e.hn === team) {
pts = bbOmegaQxPeriodPts(e, "h", mk);
opp = bbOmegaQxPeriodPts(e, "a", mk);
} else if (e.an === team) {
pts = bbOmegaQxPeriodPts(e, "a", mk);
opp = bbOmegaQxPeriodPts(e, "h", mk);
}
if (pts == null || opp == null) return;
arr.push({
t: e.t,
pts: pts,
opp: opp
});
});
arr.sort((x, y) => y.t - x.t);
return arr.slice(0, typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5);
};
const A = side(an), B = side(bn);
if (A.length < 3 || B.length < 3) return null;
return {
aS: A.map(x => x.pts),
aA: A.map(x => x.opp),
bS: B.map(x => x.pts),
bA: B.map(x => x.opp),
aH: [],
bH: [],
src: "qx-store"
};
} catch (_e) {
return null;
}
}
