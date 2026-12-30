/* PART of index.html. Inside installBBAutonomousLearner, piece 12 of 26. */
function bbALResolveTeamARole(batch, competition) {
const _snap = batch && batch.originalPredictionSnapshot;
if (_snap) {
if (!bbALSnapshotHashValid(_snap)) return "unknown";
if (String(_snap.teamAName || "") !== String(batch.teamAName || "") || String(_snap.teamBName || "") !== String(batch.teamBName || "")) return "unknown";
if (typeof _snap.teamAId === "string" && typeof _snap.teamBId === "string" && typeof _snap.roleA === "string" && (_snap.teamAId !== String(batch.teamAId || "") || _snap.teamBId !== String(batch.teamBId || "") || !bbALRoleKept(_snap, batch))) return "unknown";
}
const comps = competition && Array.isArray(competition.competitors) ? competition.competitors : [];
if (!batch || comps.length < 2) return "unknown";
const [ home, away ] = bbALSides(comps) || [];
if (!home || !away) return "unknown";
const ids = c => [ String(c && c.id || ""), String(c && c.team && c.team.id || "") ].filter(Boolean);
const aid = String(batch.teamAId || batch.metaTeamAId || ""), bid = String(batch.teamBId || "");
const homeIds = ids(home), awayIds = ids(away);
const name = c => c && (c.team?.displayName || c.team?.name || c.displayName || c.name || "");
/* Design: the names decide with the engine's one name rule ("BKN Nets" is "Brooklyn Nets"); equal team numbers decide too, unless the names say the opposite.
   Numbers of two different sources do not match and prove nothing. */
const _at = Number(batch.eventDateMs) || 0, sides = bbGameSides(batch.teamAName || "", batch.teamBName || "", _at, name(home), name(away), Date.parse(String(competition.date || "")) || _at);
if (aid && bid) {
const direct = homeIds.includes(aid) && awayIds.includes(bid);
const reverse = awayIds.includes(aid) && homeIds.includes(bid);
if (direct !== reverse) {
if (sides && sides !== (direct ? "direct" : "reverse")) return "unknown";
const other = window.BBTeams && Math.max(window.BBTeams.teamScore(batch.teamAName, name(direct ? home : away)), window.BBTeams.teamScore(batch.teamBName, name(direct ? away : home))) < 0;
return other ? "unknown" : direct ? "home" : "away";
}
}
return sides === "direct" ? "home" : sides === "reverse" ? "away" : "unknown";
}
/* home and away of a game: the named ones first, the place in the list only for one without a name; null = not clear */
function bbALSides(comps) {
const list = (Array.isArray(comps) ? comps : []).filter(Boolean), h = list.filter(c => c.homeAway === "home"), a = list.filter(c => c.homeAway === "away");
if (h.length > 1 || a.length > 1) return null;
const home = h[0] || list.find(c => c !== a[0]), away = a[0] || list.find(c => c !== home);
return home && away && home !== away ? [ home, away ] : null;
}
function bbALCompetitionScores(batch, competition) {
const comps = Array.isArray(competition && competition.competitors) ? competition.competitors : [];
const [ home, away ] = bbALSides(comps) || [];
if (!home || !away) return null;
const n = v => { const x = typeof v === "boolean" ? NaN : bbSettleNum(v); return x >= 0 ? x : NaN; };
const h = n(home.score), a = n(away.score);
if (!bbSettleFtPlausible(h, a)) return null;
const lh = (home.linescores || []).map(n), la = (away.linescores || []).map(n);
const aRole = bbALResolveTeamARole(batch, competition), teamAIsHome = aRole === "home", known = aRole === "home" || aRole === "away";
let regulationPeriods = null;
try {
regulationPeriods = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(batch.league || "") : null;
} catch (_e) {}
const hasRegSegments = Number.isInteger(regulationPeriods) && regulationPeriods > 0 && lh.length >= regulationPeriods && la.length >= regulationPeriods && lh.slice(0, regulationPeriods).every(Number.isFinite) && la.slice(0, regulationPeriods).every(Number.isFinite);
const sum = (arr, i, j) => arr.slice(i, j).reduce((x, y) => x + y, 0);
const homeAllValid = lh.length > 0 && lh.every(Number.isFinite), awayAllValid = la.length > 0 && la.every(Number.isFinite);
const lineTotalsAgree = homeAllValid && awayAllValid && Math.abs(sum(lh, 0, lh.length) - h) <= 1e-9 && Math.abs(sum(la, 0, la.length) - a) <= 1e-9;
const regulationHome = hasRegSegments ? sum(lh, 0, regulationPeriods) : NaN;
const regulationAway = hasRegSegments ? sum(la, 0, regulationPeriods) : NaN;
const regulationVerified = !!(hasRegSegments && lineTotalsAgree && (lh.length <= regulationPeriods || regulationHome === regulationAway));
const overtimeObserved = !!(regulationVerified && (lh.length > regulationPeriods || la.length > regulationPeriods));
const ofA = (x, y) => !known ? NaN : teamAIsHome ? x : y, ofB = (x, y) => ofA(y, x);
const regTeamA = ofA(regulationHome, regulationAway), regTeamB = ofB(regulationHome, regulationAway);
const teamA = ofA(h, a), teamB = ofB(h, a);
const firstHalfPeriods = regulationPeriods === 2 ? 1 : regulationPeriods === 4 ? 2 : NaN;
const hasHalfLines = regulationVerified && Number.isInteger(firstHalfPeriods);
const h1Home = hasHalfLines ? sum(lh, 0, firstHalfPeriods) : NaN;
const h1Away = hasHalfLines ? sum(la, 0, firstHalfPeriods) : NaN;
const h2Home = hasHalfLines ? regulationHome - h1Home : NaN;
const h2Away = hasHalfLines ? regulationAway - h1Away : NaN;
const has4 = regulationPeriods === 4 && regulationVerified;
const has2 = regulationPeriods === 2 && regulationVerified;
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
function bbALScoreResult(m, actualValue) {
const side = String(m && m.side || "").toUpperCase();
const line = bbALNum(m && m.line);
if (actualValue == null || !Number.isFinite(Number(actualValue))) return null;
if (side === "OVER" || side === "UNDER") {
if (line == null) return null;
if (Math.abs(Number(actualValue) - line) < 1e-9) return "PUSH";
const overWins = Number(actualValue) > line;
return side === "OVER" === overWins ? "WIN" : "LOSS";
}
if (side === "TEAM_A" || side === "TEAM_B") {
const mk = String(m.marketKey || "").toLowerCase();
if (mk === "winner" || mk === "handicap") {
if (mk === "handicap" && line == null) return null;
const judgedMargin = mk === "handicap" ? Number(actualValue) + (line == null ? 0 : line) : Number(actualValue);
if (Math.abs(judgedMargin) < 1e-9) return "PUSH";
const aWins = judgedMargin > 0;
return side === "TEAM_A" === aWins ? "WIN" : "LOSS";
}
}
return null;
}
function bbALEarlyActual(m, batch, competition, final) {
try {
const mk = String(m && m.marketKey || "").toLowerCase();
if (!/^(h1|h2|h1_team_[ab]|q[1-4]|q1_team_[ab])$/.test(mk)) return null;
const st = competition.status || {}, period = Number(st.period || 0);
const text = [ st.type && st.type.name, st.type && st.type.description, st.type && st.type.shortDetail ].filter(Boolean).join(" ");
const half = typeof isEspnCompetitionLive === "function" ? !!isEspnCompetitionLive(st).half : /HALF/i.test(text);
const regP = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(batch.league || "") : 4;
if (final && /^q[1-4]$/.test(mk)) return null;
if (!final && (mk === "h2" || mk === "q4")) return null;
if (!isPickPeriodComplete(mk, period, half, !!final, regP, st.displayClock, text)) return null;
if (!final && !bbEarlySure(batch.eventId, mk, competition, batch.league)) return null;
const [ home, away ] = bbALSides(competition.competitors) || [];
if (!home || !away) return null;
const n = v => {
if (v == null || v === "") return NaN;
const r = typeof v === "object" ? v.value != null ? v.value : v.displayValue : v;
return r == null || typeof r === "boolean" || String(r).trim() === "" ? NaN : Number(r);
};
const lh = (home.linescores || []).map(n), la = (away.linescores || []).map(n);
const isQ = /^q[1-4]/.test(mk), isH2 = mk === "h2";
const idx = isQ ? [ Number(mk.charAt(1)) - 1 ] : isH2 ? regP === 2 ? [ 1 ] : [ 2, 3 ] : regP === 2 ? [ 0 ] : [ 0, 1 ];
if (idx.some(i => !Number.isFinite(lh[i]) || !Number.isFinite(la[i]) || lh[i] < 0 || la[i] < 0)) return null;
const sH = idx.reduce((a, i) => a + lh[i], 0), sA = idx.reduce((a, i) => a + la[i], 0);
if (sH + sA <= 0) return null;
if (mk === "h1" || mk === "h2" || /^q[1-4]$/.test(mk)) return sH + sA;
const role = bbALResolveTeamARole(batch, competition);
if (role !== "home" && role !== "away") return null;
return /team_a$/.test(mk) === (role === "home") ? sH : sA;
} catch (_e) {
return null;
}
}
function bbALMarkSettleBlock(m, reason) {
if (!m || m.result || m.settlementNote) return false;
const r = String(reason || "");
if (!r || String(m.settleBlockReason || "") === r) return false;
m.settleBlockReason = r;
m.settleBlockCount = (Number(m.settleBlockCount) || 0) + 1;
m.settleBlockAt = typeof bbALNowIso === "function" ? bbALNowIso() : new Date().toISOString();
return true;
}
function bbALExplicitVoid(competition, batch) {
const kind = bbNotPlayedKind(competition && competition.status);
if (kind !== "wait") return kind === "now";
const start = Number(batch && batch.eventDateMs);
return start > 0 && Date.now() - start > BB_SETTLE_POSTPONE_VOID_MS;
}
/* Design: A final result is accepted when the event id matches and both teams resolve to the record's own sides. */
function bbALFeedIdentityOk(batch, competition, sourceCompetitionId) {
return bbALResolveTeamARole(batch, competition) !== "unknown";
}
const bbALRecheckable = m => !!m && m.forecastErrorFinalVerified === true && !!m.result && m.manualSettlement !== true && m.settlementSource !== "manual" && !/manually/i.test(String(m.settlementNote || "")) && !(m.corrections >= 3) && bbInRecheck(m.settledAt);
window.bbALRecheckable = bbALRecheckable;
