/* PART of index.html. Inside installBBAutonomousLearner, piece 5 of 26. */
function bbIRFactsTeamGames(fx, league, teamName) {
const nm = bbIRNormTeam(teamName);
const ids = nm && fx.byName.get(nm);
if (!ids || !ids.size) return {
status: "NO_FACTS_HISTORY",
games: []
};
const lg = bbIRNormLg(league);
const scoped = [];
ids.forEach((idxs, id) => {
const games = idxs.map(i => fx.games[i]).filter(g => g && g.ut && (bbIRNormLg(g.ut) === lg || String(g.ut).toLowerCase() === String(lg).toLowerCase()));
if (games.length) scoped.push({
id: id,
games: games
});
});
if (!scoped.length) return {
status: "NO_FACTS_HISTORY_IN_LEAGUE",
games: []
};
if (scoped.length > 1) return {
status: "AMBIGUOUS_TEAM_IDENTITY",
games: []
};
const id = scoped[0].id;
return {
status: "OK",
teamId: id,
games: scoped[0].games.map(g => {
const home = g.h === id;
const per = {};
[ "h1", "h2", "q1", "q2", "q3", "q4" ].forEach(k => {
const c = g.c && g.c[k];
if (c) per[k] = home ? [ c[0], c[1] ] : [ c[1], c[0] ];
});
return {
id: String(g.id),
final: true,
scheduledAt: Number(g.t),
competitionId: g.competitionId == null ? null : String(g.competitionId),
scored: home ? g.c.ft[0] : g.c.ft[1],
allowed: home ? g.c.ft[1] : g.c.ft[0],
periods: per
};
})
};
}
