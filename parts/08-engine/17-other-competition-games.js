/* PART of index.html. */
/* Design: every game of a team that a source named in the last three weeks and the next two, finished or not, in any competition. The last ten stay games of this league and this season;
   these are only used for the rest days, for the list of used games and to see whether a team has played since the numbers were saved. */
const _bbKnownGames = new Map, _bbKnownNames = new Map;
function bbKnowGame(league, team, g) {
const id = String(team || "").trim(), t = Number(g && g.t), now = Date.now();
if (!id || !(t > 0)) return;
if (g.oppId && g.opp) _bbKnownNames.set(league + "|" + g.oppId, String(g.opp));
if (t < now - 21 * 864e5 || t > now + 15 * 864e5) return;
const k = league + "|" + id;
if (_bbKnownGames.size > 600 && !_bbKnownGames.has(k)) _bbKnownGames.clear();
const m = _bbKnownGames.get(k) || new Map, had = m.get(String(g.id || t));
m.set(String(g.id || t), { id: String(g.id || t), t: t, done: g.done === true || !!had && had.done === true, opp: String(g.opp || ""), other: g.other === true });
_bbKnownGames.set(k, m);
}
/* a game in the form the Sportradar, Korean and EuroLeague readers use */
function bbKnowBoth(league, g, home, away, done, other) {
const h = String(home && (home.code || home.id) || ""), a = String(away && (away.code || away.id) || ""), t = Date.parse(String(g && (g.date || g.gameDate) || "")), nm = x => String(x && (x.name || x.shortName || x.code) || "");
bbKnowGame(league, h, { id: g.id, t: t, done: done, oppId: a, opp: nm(away), other: other });
bbKnowGame(league, a, { id: g.id, t: t, done: done, oppId: h, opp: nm(home), other: other });
}
/* Design: the EuroLeague and the Korean league name only their own games. Where the bookmaker's list gives the game's Sportradar number, the last games of both clubs in every competition are asked there.
   No answer in eight seconds: only the league's own games count, as before. */
async function bbOtherCompetitionGames(fx, league) {
const none = { A: [], B: [], covered: false }, d = fx && fx.dataset || {}, id = (/^(?:sr:match:)?(\d{1,12})$/.exec(String(d.srMatchId || d.sbEventId || "")) || [])[1];
if (!id) return none;
const work = (async () => {
const got = await srGet("match_info/" + id, 6e5), m = got && (got.match || got), t = m && m.teams || {}, ids = [ t.home, t.away ].map(x => x ? String(x.uid ?? x._id ?? "") : "");
if (!ids[0] || !ids[1]) return none;
const _ownKey = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim(), _ownUts = new Set((((typeof SR_LEAGUES === "object" && SR_LEAGUES[_ownKey]) || {}).ut || []).map(String));
const score = (x, n) => window.BBTeams && x && n ? window.BBTeams.teamScore(String(x.name || x.mediumname || ""), String(n)) : 0;
if (score(t.home, d.away) > score(t.home, d.home) && score(t.away, d.home) > score(t.away, d.away)) ids.reverse();
let _answered = 0;
const lists = await Promise.all(ids.map(x => srGet("stats_team_lastx/" + x + "/5", 36e5).then(r => (r && Array.isArray(r.matches) && ++_answered, r && r.matches || []).map(q => {
const g = srNormalizeMatch(q, league), home = g && String(g.home && g.home.code) === x, o = g && (home ? g.away : g.home);
return g && g.status === "result" ? { id: "sr" + g.id, t: Date.parse(g.date), done: true, opp: String(o && o.name || ""), other: !(g.utid != null && _ownUts.has(String(g.utid))) } : null;
}).filter(x => x && x.t > 0), () => [])));
return { A: lists[0], B: lists[1], covered: _answered === 2 };
})().catch(() => none);
return Promise.race([ work, new Promise(r => setTimeout(() => r(none), 8e3)) ]);
}
/* Design: the server's packed history of an ESPN team holds finished games only. The background run saves its numbers for many hours, so it also asks when the team plays next. */
async function bbEspnNextGames(base, league, ids) {
if (window.__bbShadowRun !== true) return;
const work = Promise.all(ids.map(id => proxyFetch(base + "/teams/" + id, 6e3).then(d => (d && d.team && d.team.nextEvent || []).forEach(ev => {
const c = ev && ev.competitions && ev.competitions[0], x = c && c.status && c.status.type || {}, them = (c && c.competitors || []).find(q => String(q && q.team && q.team.id || q && q.id || "") !== String(id));
if (c && !bbEspnNotPlayed(c.status)) bbKnowGame(league, id, { id: ev.id, t: Date.parse(ev.date || ""), done: x.completed === true, opp: them && them.team && (them.team.displayName || them.team.name) || "" });
})).catch(() => {})));
await Promise.race([ work, new Promise(r => setTimeout(r, 7e3)) ]);
}
/* the known games of both teams of the chosen match, kept with its numbers, and the rest days that follow from them */
function bbNoteTeamGames(league, idA, idB, extra) {
try {
const root = AppState.context.data, fx = typeof getSelectedFixtureOption === "function" ? getSelectedFixtureOption() : null;
if (!root) return;
const start = Date.parse(String(root.eventDate || fx && fx.dataset && fx.dataset.eventDate || "")), out = { event: String(fx && fx.value || ""), start: start > 0 ? start : null, names: {} };
[ [ "A", idA ], [ "B", idB ] ].forEach(([ side, id ]) => {
const own = Array.from((_bbKnownGames.get(league + "|" + id) || new Map).values()), more = (extra && extra[side] || []).filter(x => !own.some(y => Math.abs(y.t - x.t) < 108e5));
out[side] = own.concat(more).filter(g => !(start > 0) || g.t < start + 108e5).sort((x, y) => y.t - x.t);
const sd = root[side]; if (!sd) return;
const ov = sd.overall || {};
(ov.overallGameRows5 || ov.overallGameRows || []).slice(0, 10).forEach(r => { const n = _bbKnownNames.get(league + "|" + r.opponentId); if (n) out.names[r.opponentId] = n; });
/* LOCKED NOTE #36: chosen by the owner, see LOCKED-NOTES.md. */
if (start > 0) sd.restDays = GamesUsed.rest(out[side].concat({ t: Date.parse(sd.lastGameDate || ""), done: true }), start, bbRestZone(league));
sd.restVerified = !!(extra && extra.covered);
});
[ idA, idB ].forEach(id => { const n = _bbKnownNames.get(league + "|" + id); if (n) out.names[id] = n; });
window.__bbTeamGames = out;
bbShowGamesUsed();
} catch (e) { logDebug("bbNoteTeamGames failed", e); }
}
