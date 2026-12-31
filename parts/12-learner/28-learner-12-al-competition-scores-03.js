/* PART of index.html. Inside installBBAutonomousLearner, piece 12 of 26. */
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
