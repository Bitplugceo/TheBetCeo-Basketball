/* PART of index.html. */
function bbSettleGate(pick, competition, allowPartialSettlement) {
if (!pick || !competition) return {
ok: false,
reason: "no data"
};
const _mk = String(pick.marketKey || "").trim().toLowerCase();
const _periodDependent = bbSettleIsH1Market(_mk) || _mk === "h2" || bbQxIsKey(_mk) || /^q1_team_[ab]$/.test(_mk);
const _periods = getLeagueRegulationPeriods(pick.league || "");
const _eligibility = getLeagueMarketEligibility(pick.league || "", _mk);
if (!_eligibility.playable) return {
ok: false,
reason: _eligibility.reason || "market is not eligible for this league"
};
if (_periodDependent && _periods !== 2 && _periods !== 4) return {
ok: false,
reason: "unknown league regulation-period format; period market settlement blocked"
};
if ((bbQxIsKey(_mk) || /^q1_team_[ab]$/.test(_mk)) && _periods !== 4) return {
ok: false,
reason: "quarter market requires four verified regulation periods"
};
const final = bbIsCompetitionFinalStatus(competition);
if (!final && /^(h2|q4|hq|lq)$/.test(_mk)) return {
ok: false,
reason: "official final game status required for H2/Q4/highest-quarter/lowest-quarter settlement"
};
let sumFits = false;
const sc = bbSettleScoresFromCompetition(pick, competition, allowPartialSettlement);
if (!sc) return {
ok: false,
reason: "no competitors"
};
const h1 = bbSettleIsH1Market(pick.marketKey);
const _earlyQ = /^q[1-3]$/.test(_mk) || /^q1_team_[ab]$/.test(_mk);
if (!final && !(allowPartialSettlement && (h1 || _earlyQ))) return {
ok: false,
reason: "not finished"
};
if (_earlyQ && !final) {
const _cc = competition.competitors || [], [ _hh, _aa ] = bbTwoSides(_cc), _qi = Number(_mk.charAt(1)) - 1;
const _g = r => {
const x = r && r.linescores && r.linescores[_qi];
const raw = x && typeof x === "object" ? x.value != null ? x.value : x.displayValue : x;
return bbStrictFinite(raw) ? Number(raw) : NaN;
};
const _qh = _g(_hh), _qa = _g(_aa);
if (!Number.isFinite(_qh) || !Number.isFinite(_qa) || _qh < 0 || _qa < 0 || _qh + _qa <= 0) return {
ok: false,
reason: "quarter score not yet available"
};
return {
ok: true
};
}
if (final && _periodDependent) {
const _reconcile = bbSettleFinalPeriodsReconcile(pick, competition, sc);
if (!_reconcile.ok) return {
ok: false,
reason: "final period reconciliation failed: " + _reconcile.reason
};
sumFits = true;
}
if (sumFits && !(Number.isSafeInteger(sc.ftH) && Number.isSafeInteger(sc.ftA) && sc.ftH >= 0 && sc.ftA >= 0 && sc.ftH !== sc.ftA)) return { ok: false, reason: "impossible final score " + sc.ftH + "-" + sc.ftA };
if (final && !_periodDependent && (_periods === 2 || _periods === 4)) {
const sides = Array.isArray(competition.competitors) ? competition.competitors : [], full = c => c && Array.isArray(c.linescores) && c.linescores.length >= _periods && c.linescores.slice(0, _periods).every(x => bbStrictFinite(x && typeof x === "object" ? x.value != null ? x.value : x.displayValue : x));
if (sides.length === 2 && sides.every(full)) {
const fits = bbSettleFinalPeriodsReconcile(pick, competition, sc);
if (!fits.ok) return { ok: false, reason: "the final score does not fit the periods: " + fits.reason };
sumFits = true;
}
}
if (_mk === "h2" && (!Number.isFinite(sc.h2H) || !Number.isFinite(sc.h2A))) return {
ok: false,
reason: "second-half scores incomplete"
};
if (h1) {
if (!bbSettleH1Plausible(sc.h1H, sc.h1A)) return {
ok: false,
reason: "implausible 1H score " + sc.h1H + "-" + sc.h1A
};
if (!Number.isInteger(sc.ftH) || !Number.isInteger(sc.ftA) || sc.h1H > sc.ftH || sc.h1A > sc.ftA) return {
ok: false,
reason: "1H score exceeds or cannot be reconciled to same-event FT score"
};
if (final && !sumFits && !bbSettleFtPlausible(sc.ftH, sc.ftA)) return {
ok: false,
reason: "implausible FT score " + sc.ftH + "-" + sc.ftA
};
return {
ok: true
};
}
if (bbQxIsKey(pick.marketKey) && !bbQxQuartersFromCompetition(competition)) return {
ok: false,
reason: "quarter scores incomplete (need all four regulation quarters)"
};
if (!sumFits && !bbSettleFtPlausible(sc.ftH, sc.ftA)) return {
ok: false,
reason: "implausible FT score " + sc.ftH + "-" + sc.ftA
};
return {
ok: true
};
}
function settleTrackedPickFromCompetition(pick, competition, allowPartialSettlement = false) {
/* a pick that was NO PLAY when the game started never counts */
if (pick && pick.nowOff === true) return "pending";
if (!bbCompetitionMatchesTrackedPick(pick, competition)) return "pending";
if (pick && competition && bbSettleExplicitVoid(pick, competition)) {
pick.actualScore = "VOID";
pick.voidReason = String(competition.status && competition.status.type && (competition.status.type.description || competition.status.type.name) || "cancelled");
pick.engineResultStatus = "push";
return "push";
}
const _gate = bbSettleGate(pick, competition, allowPartialSettlement);
if (!_gate.ok) {
try {
/* the quarters are not there yet: no fault, the sources are asked again at the next refresh */
trackerDebug(/missing_or_misaligned_final_period_scores/.test(_gate.reason) ? "waiting for the quarter scores of the source (stays pending)" : "settle refused (stays pending)", {
eventId: pick && pick.eventId,
market: pick && pick.marketKey,
reason: _gate.reason
});
} catch (_d) {}
return "pending";
}
const grade = _settleTrackedPickFromCompetitionCore(pick, competition, allowPartialSettlement);
try {
if (grade && grade !== "pending") {
const sl = bbPeriodScorelineForPick(pick, competition, allowPartialSettlement);
if (sl) {
pick.actualScore = sl.text;
pick.scoreOrientation = sl.orientation;
}
}
} catch (_sc) {}
return grade;
}
function bbScNorm(s) {
return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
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
function bbIsCompetitionFinalStatus(competition) {
if (!competition || typeof competition !== "object") return false;
var status = competition.status || {}, isStatusObject = status && typeof status === "object";
var type = isStatusObject && status.type && typeof status.type === "object" ? status.type : {};
if (typeof bbEspnNotPlayed === "function" && bbEspnNotPlayed(status)) return false;
if (competition.completed === true || isStatusObject && status.completed === true || type.completed === true) return true;
var statusText = typeof status === "string" ? status : "";
var state = String(type.state || (isStatusObject ? status.state : "") || statusText).trim().toLowerCase();
var name = String(type.name || (isStatusObject ? status.name : "") || statusText).trim().toLowerCase();
if ([ "post", "final", "finished", "complete", "completed", "ended", "status_final" ].includes(state)) return true;
if ([ "status_final", "final", "finished", "completed", "complete", "ended" ].includes(name)) return true;
if ([ "pre", "in", "live" ].includes(state)) return false;
return [ type.description, type.shortDetail, isStatusObject ? status.description : "", isStatusObject ? status.shortDetail : "", competition.statusDescription, statusText ].some(bbFinalWord);
}
