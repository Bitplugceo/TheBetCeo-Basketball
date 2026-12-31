/* PART of index.html. */
let text = String(pickText || "").trim();
const upper = text.toUpperCase();
if (upper === "NO PLAY" || upper === "NAN" || !upper) return pickText;
if (mk === "w_ou") {
const _wl = Number(marketLine), _wls = Number.isFinite(_wl) && _wl > 0 ? " " + (Number.isInteger(_wl) ? String(_wl) : String(Number(_wl.toFixed(3)))) : "";
const _wm = text.match(/^(TEAM A|TEAM B|HOME|AWAY)\s*&\s*(OVER|UNDER)\b/i);
if (!_wm) return pickText;
const _wa = /^(TEAM A|HOME)$/i.test(_wm[1]), _wn = _wa ? homeTeamName || "Team A" : awayTeamName || "Team B";
return _wn + " & " + _wm[2].charAt(0).toUpperCase() + _wm[2].slice(1).toLowerCase() + _wls;
}
if (mk === "winner") {
if (/^HOME\b/.test(upper) || /^TEAM A\b/.test(upper)) return homeTeamName || bbSideWord("HOME") || "Home";
if (/^AWAY\b/.test(upper) || /^TEAM B\b/.test(upper)) return awayTeamName || bbSideWord("AWAY") || "Away";
return pickText;
}
text = text.replace(/^(TEAM [AB]|HOME|AWAY)\s+\d+$/i, "$1");
if (/^TEAM A\b/.test(upper)) return bbMarginPickEnsureLine(text.replace(/^TEAM A/i, homeTeamName || "Team A"), marketLine, false);
if (/^TEAM B\b/.test(upper)) return bbMarginPickEnsureLine(text.replace(/^TEAM B/i, awayTeamName || "Team B"), marketLine, true);
if (/^HOME\b/.test(upper)) return bbMarginPickEnsureLine(text.replace(/^HOME/i, homeTeamName || bbSideWord("HOME") || "Home"), marketLine, false);
if (/^AWAY\b/.test(upper)) return bbMarginPickEnsureLine(text.replace(/^AWAY/i, awayTeamName || bbSideWord("AWAY") || "Away"), marketLine, true);
return pickText;
}
function bbMarginPickEnsureLine(text, marketLine, negate) {
const t = String(text || "").trim();
if (marketLine == null || marketLine === "") return t;
let line = Number(marketLine);
if (!t || !Number.isFinite(line)) return t;
if (negate) line = -line;
if (/\s[+-]\d+(?:\.\d+)?$/.test(t) || /\s\d+\.\d+$/.test(t)) return t;
return t + " " + (line > 0 ? "+" : "") + (Number.isInteger(line) ? String(line) : String(Number(line.toFixed(3))));
}
function formatTotalsPickWithLine(pickText, marketKey, marketLine) {
var mk = String(marketKey || "").trim().toLowerCase();
var supported = /^(ft|h1|h2|q[1-4]|hq|lq|team_a|team_b|h1_team_[ab]|q1_team_[ab])$/;
if (!supported.test(mk)) return pickText;
var text = String(pickText == null ? "" : pickText).trim();
if (!text || /^(NO PLAY|NAN)$/i.test(text)) return pickText;
var line = Number(marketLine);
if (!Number.isFinite(line) || line <= 0) return text;
var match = text.match(/^((?:LEAN\s+)?(?:(?:TEAM\s+[AB]|HOME|AWAY)\s+)?(?:OVER|UNDER))(?:\s*[-+]?\d+(?:\.\d+)?)?(.*)$/i);
if (!match) return text;
var shownLine = Number.isInteger(line) ? String(line) : String(Number(line.toFixed(3)));
return match[1] + " " + shownLine + String(match[2] || "");
}
function applySoftTrackerInfluenceToPicks(picks) {
if (!TRACKER_SOFT_EFFECTS.enabled || !Array.isArray(picks) || !picks.length) return;
const derived = AppState.tracker.derived || defaultTrackerDerivedState();
const settled = Number(derived?.settledPicks || 0);
if (settled < Number(TRACKER_SOFT_EFFECTS.minSettled || 20)) return;
const totalSettledPicks = getLearningTrackedPicks().filter(p => {
const status = typeof bbTrackerStatusCategory === "function" ? bbTrackerStatusCategory(p) : String(p?.resultStatus || "").toLowerCase();
return status === "win" || status === "loss" || status === "push";
}).length;
if (totalSettledPicks === 0) return;
const mildMode = settled < Number(TRACKER_SOFT_EFFECTS.minSettledFull || 100);
picks.forEach(p => {
if (!p || p.pick === "NO PLAY" || p.note) return;
if (!bbStrictFinite(p.edge) || !bbStrictFinite(p.line) || Math.abs(Number(p.line)) <= 0) return;
const side = getPickSideFromText(p.pick);
if (!side || !p.marketKey) return;
const edgePct = Math.abs(Number(p.edge) / Math.abs(Number(p.line)));
const reasons = [];
const posteriorWinProb = getTrackerPosteriorWinProbFromSnapshot(p.league, p.marketKey, side);
if (!bbStrictFinite(posteriorWinProb)) return;
if (posteriorWinProb >= .62) {
reasons.push("tracker strong market");
} else if (posteriorWinProb <= .44) {
reasons.push("tracker weak market");
}
if (!mildMode && posteriorWinProb <= .4 && edgePct < Number(TRACKER_SOFT_EFFECTS.weakEdgeNoPlayPct || .055)) reasons.push("tracker no-play block");
/* Design: The tracker's soft block is shadow only; it never removes the live lock. */
if (reasons.length) p.trackerSoftInfluence = {
applied: true,
action: "soft_grade_only",
lockRestricted: false,
reasons: reasons
};
});
}
function bbIsGenericSrFallbackLeague(league) {
try {
const k = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
if (!k || k === "unknown" || k === "default") return false;
if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(k)) return false;
if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(k)) return false;
if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(k)) return false;
if (typeof isEspnAutoFetchLeague === "function" && isEspnAutoFetchLeague(k)) return false;
return !getTrackedLeagueApiBase(k);
} catch (_genericSrErr) {
return false;
}
}
