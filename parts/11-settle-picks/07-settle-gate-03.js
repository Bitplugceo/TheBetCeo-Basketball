/* PART of index.html. */
function bbScNameMatch(pickName, comp) {
const p = bbScNorm(pickName);
if (!p || !comp) return false;
const t = comp.team || {};
const raw = [ t.displayName, t.shortDisplayName, t.name, t.nickname, t.abbreviation, comp.name, comp.displayName ].filter(Boolean);
return raw.map(bbScNorm).some(n => n === p) || !!(window.BBTeams && window.BBTeams.teamScore(pickName, [ t.displayName, comp.displayName, comp.name ].filter(Boolean)) >= .9);
}
function bbScPeriodOfMarket(mk) {
const key = String(mk || "").trim().toLowerCase();
if (key === "h1" || key.startsWith("h1_")) return "h1";
if (key === "h2") return "h2";
return "ft";
}
function bbPeriodScorelineForPick(pick, competition, allowPartialSettlement = false) {
if (typeof bbQxIsKey === "function" && bbQxIsKey(pick && pick.marketKey) || /^q1_team_[ab]$/.test(String(pick && pick.marketKey || "").toLowerCase())) return null;
const comps = competition && competition.competitors || [];
const [ home, away ] = bbTwoSides(comps);
if (!home || !away) return null;
const val = v => bbWholeScore(v);
const lsH = Array.isArray(home.linescores) ? home.linescores : [];
const lsA = Array.isArray(away.linescores) ? away.linescores : [];
const per = bbScPeriodOfMarket(pick.marketKey);
const sumIdx = (ls, idx) => idx.reduce((s, i) => s + val(ls[i]), 0);
let h = NaN, a = NaN;
if (per === "ft") {
h = val(home.score);
a = val(away.score);
} else if (per === "h2") {
const authoritative = typeof bbSettleScoresFromCompetition === "function" ? bbSettleScoresFromCompetition(pick, competition, false) : null;
if (authoritative && authoritative.final && Number.isFinite(authoritative.h2H) && Number.isFinite(authoritative.h2A)) {
h = authoritative.h2H;
a = authoritative.h2A;
}
} else if (per === "h1" && lsH.length === lsA.length) {
const authoritative = typeof bbSettleScoresFromCompetition === "function" ? bbSettleScoresFromCompetition(pick, competition, !!allowPartialSettlement) : null;
if (authoritative && Number.isFinite(authoritative.h1H) && Number.isFinite(authoritative.h1A)) {
h = authoritative.h1H;
a = authoritative.h1A;
} else if (typeof bbSettleScoresFromCompetition !== "function") {
const regP = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(pick && pick.league) : null;
if (regP === 2) {
h = val(lsH[0]);
a = val(lsA[0]);
} else if (regP === 4 && lsH.length >= 4) {
h = sumIdx(lsH, [ 0, 1 ]);
a = sumIdx(lsA, [ 0, 1 ]);
}
}
}
if (!Number.isFinite(h) || !Number.isFinite(a)) return null;
let aIsHome = null, orientation = "unresolved";
const hid = String(pick.homeId || pick.teamAId || "");
if (hid && String(home.id ?? "") === hid) {
aIsHome = true;
orientation = "id";
} else if (hid && String(away.id ?? "") === hid) {
aIsHome = false;
orientation = "id";
} else {
const teamAName = String(pick.homeTeam || pick.teamAName || pick.teamA || "").trim();
const teamBName = String(pick.awayTeam || pick.teamBName || pick.teamB || "").trim();
const aHome = !!teamAName && bbScNameMatch(teamAName, home), aAway = !!teamAName && bbScNameMatch(teamAName, away);
const bHome = !!teamBName && bbScNameMatch(teamBName, home), bAway = !!teamBName && bbScNameMatch(teamBName, away);
const direct = aHome && bAway && !aAway && !bHome;
const reversed = aAway && bHome && !aHome && !bAway;
if (direct !== reversed) {
aIsHome = direct;
orientation = "name";
} else if (!teamBName && !!teamAName && aHome !== aAway) {
aIsHome = aHome;
orientation = "name";
} else if (!teamAName && !!teamBName && bHome !== bAway) {
aIsHome = bAway;
orientation = "name";
}
}
if (aIsHome === null) return null;
const ta = aIsHome ? h : a, tb = aIsHome ? a : h;
return {
a: ta,
b: tb,
period: per,
orientation: orientation,
text: ta + " - " + tb
};
}
/* a text that says "it is over" and nothing else: Final, Ended, Final/OT, Finished after overtime */
function bbFinalWord(v) {
return /^(?:final|finished|completed?|ended)(?:[^a-z0-9]*(?:after |in )?(?:\d*\s*ot|aot|overtime)[^a-z0-9]*)?$/i.test(String(v || "").trim());
}
