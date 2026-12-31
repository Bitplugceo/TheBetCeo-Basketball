/* PART of index.html. Inside installBBAutonomousLearner, piece 13 of 26. */
function bbALVenueBackfillFromQxStore() {
try {
const st = g_bbAL;
if (!st || !Array.isArray(st.batches) || !st.batches.length) return 0;
const changed = [];
st.batches.forEach(b => {
if (!b || !b.eventId || !b.league) return;
const cur = String(b.roleA || "").toLowerCase();
if (cur === "home" || cur === "away") return;
const comp = bbALQxSyntheticCompetition(b.league, bbALQxStoreMatches(b.league, b.eventId));
if (!comp || comp.eventMs == null) return;
if (Number.isFinite(Number(b.eventDateMs)) && Math.abs(Number(b.eventDateMs) - comp.eventMs) >= 48 * 36e5) return;
const home = String(comp.competitors && comp.competitors[0] && comp.competitors[0].name || "").trim();
const away = String(comp.competitors && comp.competitors[1] && comp.competitors[1].name || "").trim();
if (!home || !away || home === away) return;
const fA = b.fixtureMeta || {};
const _sides = bbGameSides(b.teamAName || fA.teamAName || fA.homeTeamName || b.homeTeam || "", b.teamBName || fA.teamBName || fA.awayTeamName || b.awayTeam || "", 0, home, away, 0);
const roleA = _sides === "direct" ? "home" : _sides === "reverse" ? "away" : "";
if (!roleA) return;
b.roleA = roleA;
b.venueRoleSource = "qx-store";
changed.push(b);
});
if (!changed.length) return 0;
changed.forEach(b => bbALSaveBatch(b));
g_bbAL.lastNotice = "Venue roles backfilled for " + changed.length + " saved prediction run(s) from the verified game store (home/away only; no market data touched).";
bbALSaveMeta();
bbALNotify();
return changed.length;
} catch (_e) {
return 0;
}
}
