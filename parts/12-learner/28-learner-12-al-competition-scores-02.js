/* PART of index.html. Inside installBBAutonomousLearner, piece 12 of 26. */
const quarterTotals = has4 ? [ 0, 1, 2, 3 ].map(i => lh[i] + la[i]) : null;
return {
home: home,
away: away,
homeScore: h,
awayScore: a,
linesHome: lh,
linesAway: la,
has4: has4,
has2: has2,
regulationPeriods: regulationPeriods,
roleA: aRole,
teamAScore: teamA,
teamBScore: teamB,
teamAMargin: teamA - teamB,
fullTotal: h + a,
regulationVerified: regulationVerified,
overtimeObserved: overtimeObserved,
regulationHome: regulationHome,
regulationAway: regulationAway,
regulationTotal: regulationVerified ? regulationHome + regulationAway : NaN,
regulationTeamAScore: regTeamA,
regulationTeamBScore: regTeamB,
regulationTeamAMargin: regTeamA - regTeamB,
h1Total: hasHalfLines ? h1Home + h1Away : NaN,
h2Total: hasHalfLines ? h2Home + h2Away : NaN,
teamAH1: hasHalfLines ? ofA(h1Home, h1Away) : NaN,
teamBH1: hasHalfLines ? ofB(h1Home, h1Away) : NaN,
teamAH2: hasHalfLines ? ofA(h2Home, h2Away) : NaN,
teamBH2: hasHalfLines ? ofB(h2Home, h2Away) : NaN,
teamAQ1: has4 ? ofA(lh[0], la[0]) : NaN,
teamBQ1: has4 ? ofB(lh[0], la[0]) : NaN,
quarterTotals: quarterTotals
};
}
/* the game as shared/more-markets.js reads it, Team A first */
function bbALMoreGame(scores, eventId) {
if (!scores || scores.roleA === "unknown") return { stat: scores && window.bbSpecials && window.bbSpecials.ended ? window.bbSpecials.ended(eventId) : null };
return bbMoreGameOf(scores.linesHome, scores.linesAway, scores.homeScore, scores.awayScore, scores.roleA === "away", scores.regulationVerified ? scores.regulationPeriods : 0, eventId);
}
function bbALActualForMarket(m, scores, competition) {
const mk = String(m && m.marketKey || "").toLowerCase();
if (!scores) return null;
const scope = String(m && m.marketSettlementScope || "").trim().toLowerCase();
const scopeSensitive = [ "ft", "team_a", "team_b", "winner", "handicap", "w_ou" ];
let _otOfficial = false;
if (scopeSensitive.includes(mk) && scope !== "regulation_only" && scope !== "overtime_included") {
const _scopeUnknown = !scope || scope === "unknown";
const _regEndVerified = !!(scores.regulationVerified && !scores.overtimeObserved);
if (!_scopeUnknown) return null;
/* LOCKED NOTE #72: chosen by the owner, see LOCKED-NOTES.md. */
/* Design: Games that went to overtime count toward the learner like every other game. */
if (_regEndVerified) { try { m.scopeResolvedBy = "no_ot_verified"; } catch (_sE) {} }
else {
if (!Number.isFinite(scores.fullTotal)) return null;
_otOfficial = true;
try { m.scopeResolvedBy = "sportybet_incl_overtime"; if (scores.overtimeObserved) m.overtimePlayed = true; } catch (_sE) {}
}
}
const useOT = scope === "overtime_included" || _otOfficial;
if (_otOfficial && scores.regulationVerified) { try { m.actualValueRegulation = mk === "ft" || mk === "w_ou" ? scores.regulationTotal : mk === "team_a" ? (scores.regulationTeamAScore) : mk === "team_b" ? (scores.regulationTeamBScore)  : scores.regulationTeamAMargin; } catch (_rv) {} }
if (mk === "ft") return useOT ? scores.fullTotal : scores.regulationVerified ? scores.regulationTotal : null;
if (MoreMarkets.has(mk)) { const _n = MoreMarkets.value(mk, bbALMoreGame(scores, scores.eventId)); return Number.isFinite(_n) ? _n : null; }
if (mk === "h1") return scores.h1Total;
if (mk === "h2") return scores.h2Total;
if ([ "team_a", "team_b", "h1_team_a", "h1_team_b", "q1_team_a", "q1_team_b", "winner", "handicap", "w_ou" ].includes(mk) && scores.roleA === "unknown") return null;
const ta = useOT ? scores.teamAScore : scores.regulationVerified ? scores.regulationTeamAScore : null;
const tb = useOT ? scores.teamBScore : scores.regulationVerified ? scores.regulationTeamBScore : null;
const margin = useOT ? scores.teamAMargin : scores.regulationVerified ? scores.regulationTeamAMargin : null;
if (mk === "team_a") return ta;
if (mk === "team_b") return tb;
if (mk === "h1_team_a") return scores.teamAH1;
if (mk === "h1_team_b") return scores.teamBH1;
if (mk === "q1_team_a") return scores.teamAQ1;
if (mk === "q1_team_b") return scores.teamBQ1;
if (mk === "w_ou") return useOT ? scores.fullTotal : scores.regulationVerified ? scores.regulationTotal : null;
if (mk === "winner" || mk === "handicap") return margin;
if (/^q[1-4]$/.test(mk)) return scores.quarterTotals ? scores.quarterTotals[Number(mk.slice(1)) - 1] : null;
if (mk === "hq" || mk === "lq") {
if (!scores.quarterTotals || !scores.quarterTotals.length) return null;
return mk === "hq" ? Math.max.apply(null, scores.quarterTotals) : Math.min.apply(null, scores.quarterTotals);
}
return null;
}
function bbALWouLegs(frozen) {
const mt = /^(TEAM\s*A|TEAM\s*B)\s*&\s*(OVER|UNDER)$/.exec(String(frozen && frozen.pick || "").trim().toUpperCase());
return mt ? {
teamA: /A$/.test(mt[1]),
over: mt[2] === "OVER"
} : null;
}
function bbALScoreWinnerTotal(frozen, line, total, teamAMargin) {
const legs = bbALWouLegs(frozen);
if (!legs || line == null || !Number.isFinite(total) || !Number.isFinite(teamAMargin)) return null;
const winnerWin = teamAMargin !== 0 && teamAMargin > 0 === legs.teamA;
if (Math.abs(teamAMargin) < 1e-9) return Math.abs(total - line) < 1e-9 || total > line === legs.over ? "PUSH" : "LOSS";
if (Math.abs(total - line) < 1e-9) return winnerWin ? "PUSH" : "LOSS";
const won = winnerWin && total > line === legs.over;
return won ? "WIN" : "LOSS";
}
