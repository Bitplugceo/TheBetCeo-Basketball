/* PART of index.html. */
if (currentView === "report") {
panel.innerHTML = `\n      <div class="tracker-analytics-shell">\n        <div class="tracker-analytics-topbar">\n          <div class="tracker-analytics-heading">\n            <div class="tracker-analytics-kicker">Engine report</div>\n            <div class="tracker-analytics-title">Tracked results and learning</div>\n            <div class="tracker-analytics-subtitle">Pick record, feedback, and post-checkpoint suggestions live here.</div>\n          </div>\n        </div>\n        ${reportBodyHtml}\n      </div>\n    `;
} else if (currentView === "debug") {
const engineLines = AppState.debug.engineLog.map(line => `<li class="${getDebugSeverityClass(line)}">${safeText(line)}</li>`).join("");
const trackerLines = AppState.debug.trackerLog.map(line => `<li class="${getDebugSeverityClass(line)}">${safeText(line)}</li>`).join("");
panel.innerHTML = `\n      <div class="tracker-analytics-shell">\n        <div class="tracker-analytics-topbar">\n          <div class="tracker-analytics-heading">\n            <div class="tracker-analytics-kicker">System Logs</div>\n            <div class="tracker-analytics-title">Diagnostic Stream</div>\n            <div class="tracker-analytics-subtitle">Live engine execution data and network sync events.</div>\n          </div>\n        </div>\n        <div class="tracker-analytics-card">\n          <div class="tracker-analytics-card-head"><div class="tracker-analytics-card-title">⚙️ Engine Activity</div></div>\n          <div class="tracker-analytics-card-body">\n            <ul class="tracker-debug-log">${engineLines || '<li class="note">No engine logs currently in memory.</li>'}</ul>\n          </div>\n        </div>\n        <div class="tracker-analytics-card">\n          <div class="tracker-analytics-card-head"><div class="tracker-analytics-card-title">📡 Network & Tracker</div></div>\n          <div class="tracker-analytics-card-body">\n            <ul class="tracker-debug-log">${trackerLines || '<li class="note">No tracker logs currently in memory.</li>'}</ul>\n          </div>\n        </div>\n      </div>\n    `;
} else {
panel.innerHTML = "";
}
g_lastRenderedTrackerVersion = bbReportViewKey(currentView);
g_lastRenderedTrackerView = currentView;
updateTrackerInsightsButton();
}
function getEmpiricalPriorWinRate(side, broadPicks) {
const relevant = broadPicks.filter(p => String(p.side || "").toLowerCase() === side && (p.resultStatus === "win" || p.resultStatus === "loss"));
if (relevant.length < 30) return 50;
const wins = relevant.filter(p => p.resultStatus === "win").length;
return Math.min(60, Math.max(40, wins / relevant.length * 100));
}
const TRACKER_SIGNAL_SNAPSHOT_KEY = "BB_TRACKER_SIGNAL_SNAPSHOT_V1";
const TRACKER_SIGNAL_MIN_ELIGIBLE = 40;
const TRACKER_SIGNAL_MIN_VALIDATION = 15;
const TRACKER_SIGNAL_VALIDATION_Z = 1.96;
function loadTrackerSignalSnapshot() {
try {
const parsed = safeLocalStorageJSON(TRACKER_SIGNAL_SNAPSHOT_KEY, null);
if (!parsed || typeof parsed !== "object") return null;
return parsed;
} catch (e) {
engineDebug("loadTrackerSignalSnapshot failed: " + (e?.message || String(e)), {
error: e && (e.message || String(e))
});
return null;
}
}
function saveTrackerSignalSnapshot(snapshot) {
try {
localStorage.setItem(TRACKER_SIGNAL_SNAPSHOT_KEY, JSON.stringify(snapshot));
} catch (e) {
engineDebug("saveTrackerSignalSnapshot failed to persist: " + (e?.message || String(e)), {
error: e
});
}
}
function computeTrackerSignalBuckets(eligiblePicks, priorGames = 12) {
const buckets = {};
const bySideGlobal = {
over: [],
under: []
};
eligiblePicks.forEach(p => {
const side = String(p.side || "").toLowerCase();
if (side === "over" || side === "under") bySideGlobal[side].push(p);
});
const globalPrior = {
over: getEmpiricalPriorWinRate("over", eligiblePicks) / 100,
under: getEmpiricalPriorWinRate("under", eligiblePicks) / 100
};
const byLeagueSide = {};
eligiblePicks.forEach(p => {
const side = String(p.side || "").toLowerCase();
if (side !== "over" && side !== "under") return;
const key = p.league + "|" + side;
if (!byLeagueSide[key]) byLeagueSide[key] = [];
byLeagueSide[key].push(p);
});
const byLeagueMarketSide = {};
eligiblePicks.forEach(p => {
const side = String(p.side || "").toLowerCase();
if (side !== "over" && side !== "under") return;
const key = p.league + "|" + p.marketKey + "|" + side;
if (!byLeagueMarketSide[key]) byLeagueMarketSide[key] = [];
byLeagueMarketSide[key].push(p);
});
Object.keys(byLeagueMarketSide).forEach(key => {
const [league, , side] = key.split("|");
const l3Picks = byLeagueMarketSide[key];
const l2Picks = byLeagueSide[league + "|" + side] || [];
const l2Wins = l2Picks.filter(p => p.resultStatus === "win").length;
const l2Total = l2Picks.length;
const l2Posterior = (l2Wins + priorGames * globalPrior[side]) / (l2Total + priorGames);
const l3Wins = l3Picks.filter(p => p.resultStatus === "win").length;
const l3Total = l3Picks.length;
const posterior = (l3Wins + priorGames * l2Posterior) / (l3Total + priorGames);
buckets[key] = {
posterior: Number(posterior.toFixed(4)),
sampleSize: l3Total
};
});
return buckets;
}
function getTrackerPosteriorWinProbFromSnapshot(league, marketKey, side) {
const snapshot = loadTrackerSignalSnapshot();
if (!snapshot || !snapshot.buckets) return null;
const key = String(league) + "|" + String(marketKey) + "|" + String(side || "").toLowerCase();
const entry = snapshot.buckets[key];
return entry && Number(entry.sampleSize || 0) >= 5 && Number.isFinite(entry.posterior) && entry.posterior >= 0 && entry.posterior <= 1 ? entry.posterior : null;
}
function refreshTrackerSignalSnapshot() {
const allSettled = getAllSettledTrackedPicks().filter(p => p.createdAt).filter(p => { const at = Date.parse(p.createdAt || ""); return Number.isFinite(at) && at <= Date.now(); });
if (allSettled.length < TRACKER_SIGNAL_MIN_ELIGIBLE) {
engineDebug("refreshTrackerSignalSnapshot skipped: need " + TRACKER_SIGNAL_MIN_ELIGIBLE + "+ settled picks", {
have: allSettled.length
});
return null;
}
const stored = loadTrackerSignalSnapshot(), prior = stored && stored.buckets && Number.isFinite(Date.parse(stored.frozenAt || "")) ? stored : null;
const priorFreezeTs = prior ? Date.parse(prior.frozenAt || "") : 0;
const eligible = prior ? allSettled.filter(p => Date.parse(p.createdAt) <= priorFreezeTs) : allSettled;
const validation = prior ? allSettled.filter(p => Date.parse(p.createdAt) > priorFreezeTs) : [];
if (eligible.length < TRACKER_SIGNAL_MIN_ELIGIBLE) {
engineDebug("refreshTrackerSignalSnapshot skipped: eligible slice too small after held-out split", {
eligible: eligible.length,
validation: validation.length
});
return null;
}
const candidateBuckets = computeTrackerSignalBuckets(eligible);
if (!prior) {
const fresh = {
buckets: candidateBuckets,
frozenAt: (new Date).toISOString(),
settledCountAtFreeze: eligible.length
};
saveTrackerSignalSnapshot(fresh);
engineDebug("refreshTrackerSignalSnapshot: initial snapshot frozen (no prior to validate against)", {
eligible: eligible.length
});
return fresh;
}
if (validation.length < TRACKER_SIGNAL_MIN_VALIDATION) {
engineDebug("refreshTrackerSignalSnapshot: not enough held-out picks yet, keeping prior snapshot", {
validation: validation.length,
need: TRACKER_SIGNAL_MIN_VALIDATION
});
return prior;
}
let correctOverBaseline = 0, incorrectOverBaseline = 0;
validation.forEach(p => {
const key = p.league + "|" + p.marketKey + "|" + String(p.side || "").toLowerCase();
const entry = candidateBuckets[key];
if (!entry || entry.sampleSize < 5) return;
const predictedWin = entry.posterior >= .5;
const actualWin = p.resultStatus === "win";
if (predictedWin === actualWin) correctOverBaseline++; else incorrectOverBaseline++;
});
const sigTest = testConfigurationSignificance({
wins: correctOverBaseline,
losses: incorrectOverBaseline
}, {
wins: (correctOverBaseline + incorrectOverBaseline) / 2,
losses: (correctOverBaseline + incorrectOverBaseline) / 2
}, TRACKER_SIGNAL_VALIDATION_Z);
if (sigTest.significant) {
const promoted = {
buckets: computeTrackerSignalBuckets(allSettled),
frozenAt: (new Date).toISOString(),
settledCountAtFreeze: allSettled.length,
validationZ: sigTest.z,
validationN: correctOverBaseline + incorrectOverBaseline
};
saveTrackerSignalSnapshot(promoted);
engineDebug("refreshTrackerSignalSnapshot: new snapshot PROMOTED after held-out validation", {
z: sigTest.z,
validationN: promoted.validationN
});
return promoted;
}
engineDebug("refreshTrackerSignalSnapshot: the current figures were not clearly right on the later games; the snapshot is kept", {
z: sigTest.z,
correctOverBaseline: correctOverBaseline,
incorrectOverBaseline: incorrectOverBaseline
});
return prior;
}
function getAllSettledTrackedPicks() {
return getLearningTrackedPicks().filter(p => {
const status = String(p.resultStatus || "").toLowerCase();
return status === "win" || status === "loss";
});
}
function getPickSideFromText(text) {
const raw = String(text || "").trim().toUpperCase();
const normalized = raw.startsWith("LEAN ") ? raw.slice(5).trim() : raw;
if (/^OVER\b/.test(normalized)) return "over";
if (/^UNDER\b/.test(normalized)) return "under";
if (/^HOME\b/.test(normalized)) return "home";
if (/^AWAY\b/.test(normalized) || /^TEAM B\b/.test(normalized)) return "away";
if (/^TEAM A\b/.test(normalized)) return "home";
return "";
}
function formatMarginPickForDisplay(pickText, marketKey, homeTeamName, awayTeamName, marketLine) {
const mk = String(marketKey || "").toLowerCase();
if (MoreMarkets.has(mk)) return String(pickText || "").replace(/^TEAM A\b/i, () => homeTeamName || "Team A").replace(/^TEAM B\b/i, () => awayTeamName || "Team B").replace(/^BY /i, "").replace(/^YES$/i, "Yes");
if (mk !== "winner" && mk !== "handicap" && mk !== "w_ou") return pickText;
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
