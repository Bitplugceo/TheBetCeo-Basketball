/* PART of index.html. */
/* the calendar that a league's days are counted by; "" = by hours */
function bbRestZone(league) {
return /^(?:nba|wnba|ncaa|gleague|g_league)/.test(String(league || "").toLowerCase()) ? "America/New_York" : "";
}
/* what the check of the last ten found out about one team of the chosen match; null when there is nothing for this match */
function bbL10State(side) {
const v = window.__bbL10Verified, ls = document.getElementById("leagueSelect");
return v && v[side] && ls && ls.value && v.league === ls.value && Number(v.matchGen) === Number(window.__espnCoreFetchGen) ? v[side] : null;
}
function bbL10Note(side, name) {
const s = bbL10State(side); if (!s) return "";
/* LOCKED NOTE #32: chosen by the owner, see LOCKED-NOTES.md. */
if (s.season != null && s.season < 10) return safeText(name) + ": " + s.season + "/10 games of this season so far ⚠ NO PLAY until 10/10";
/* LOCKED NOTE #35: chosen by the owner, see LOCKED-NOTES.md. */
if (s.whole != null && s.whole < 10) return safeText(name) + ": " + (10 - s.whole) + " of the last ten games " + (s.whole === 9 ? "has" : "have") + " no period scores yet ⚠ NO PLAY until complete";
return "";
}
/* the small list of the games behind the numbers */
function bbShowGamesUsed() {
try {
if (window.__bbShadowRun === true || typeof GamesUsed !== "object") return;
const under = document.getElementById("h2hSection"), root = AppState.context.data, known = window.__bbTeamGames, fx = typeof getSelectedFixtureOption === "function" ? getSelectedFixtureOption() : null;
if (!root || !known || !fx || !fx.value || known.event !== String(fx.value)) return void GamesUsed.show(under, null);
const nameOf = id => known.names[id] || "", ms = r => Date.parse(String(r.date || "")), num = v => bbStrictFinite(v) ? Number(v) : null;
const sides = [ "A", "B" ].map(side => {
const sd = root[side] || {}, ov = sd.overall || {}, all = ov.overallGameRows5 || ov.overallGameRows || [], st = bbL10State(side), season = st && st.seasonId || "", used = new Set(all.slice(0, 10).map(r => String(r.eventId)));
const rows = all.slice(0, 10).map(r => ({ t: ms(r), home: r.isHome === true ? true : r.isHome === false ? false : null, opp: nameOf(r.opponentId), my: num(r.myFT), their: num(r.oppFT), extra: r.overtime === true, old: !!season && !!r.seasonId && String(r.seasonId) !== season }));
const oldest = rows.length ? rows[rows.length - 1].t : 0, games = known[side] || [], notes = [];
if (st && st.season != null && st.season < 10) notes.push(st.season + " of 10 games of this season so far: NO PLAY until there are ten.");
games.filter(g => g.done && !g.other && g.t > oldest && !used.has(g.id) && rows.length).forEach(g => notes.push("Not in the list: " + GamesUsed.day(g.t) + " v " + (g.opp || "unknown") + ", its period scores are not complete."));
games.filter(g => g.done && g.other).slice(0, 5).forEach(g => notes.push("Other competition, only for the rest days: " + GamesUsed.day(g.t) + " v " + (g.opp || "unknown") + "."));
if (bbStrictFinite(sd.restDays) && sd.restVerified !== true) notes.push("Rest days count this league only: other competitions could not be checked.");
return { name: String((document.getElementById("team" + side + "Name") || {}).value || "Team " + side), rest: bbStrictFinite(sd.restDays) ? Number(sd.restDays) : null, rows: rows, notes: notes };
});
const d = window.__bbAutoH2H || null, met = d && d.games || [], hn = [];
if (d) {
if (!met.length) hn.push((d.sameCompetitionCount || 0) + " meeting(s) in this competition: at least 2 since 2024 are needed, so the last ten games decide alone.");
if (d.leftOlder) hn.push(d.leftOlder + " meeting(s) before 2024 left out.");
if (d.leftOther) hn.push(d.leftOther + " meeting(s) in another competition left out.");
}
const idA = String(root.A && root.A.teamId || selectedTeamIds.A || "");
GamesUsed.show(under, { about: "Only games of this league count. Scores are after regulation time: overtime is left out.", sides: sides, h2h: { rows: met.map(g => { const a = String(g.teamAId) === idA; return { t: h2hGameTimeMs(g), home: null, opp: sides[0].name + " v " + sides[1].name, my: num(a ? g.scoreA : g.scoreB), their: num(a ? g.scoreB : g.scoreA) }; }), notes: hn } });
} catch (e) { logDebug("bbShowGamesUsed failed", e); }
}
window.__h2hEntryCache = [];
window.__h2hGateRows = [];
window.__fixtureTournamentId = null;
function getFixtureTournamentId() {
if (window.__fixtureTournamentId != null && String(window.__fixtureTournamentId) !== "") return String(window.__fixtureTournamentId);
return null;
}
function bbPickFirstNonEmptyArray() {
for (let i = 0; i < arguments.length; i++) {
const value = arguments[i];
if (Array.isArray(value) && value.length > 0) return value;
}
return [];
}
