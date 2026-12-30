/* PART of index.html. */
(function installRegulationOnlyIntegrityLayer() {
if (window.__BB_REGULATION_ONLY_LAYER_V1__) return;
window.__BB_REGULATION_ONLY_LAYER_V1__ = true;
const $ = id => document.getElementById(id);
const SCORE_METRICS = [ "FT", "1H", "2H", "Q1", "Q2", "Q3", "Q4" ];
const CORE_IDS = [];
[ "a", "b" ].forEach(p => {
SCORE_METRICS.forEach(m => [ "Scored", "Allowed" ].forEach(x => CORE_IDS.push(p + m + x)));
});
const parseFive = value => {
const raw = String(value == null ? "" : value).trim();
if (!raw) return [];
return raw.split(/[,;\s]+/).map(x => x.trim()).filter(Boolean).map(x => /^\d{1,3}$/.test(x) && Number(x) <= 300 ? Number(x) : NaN);
};
const validScoreValue = (value, id) => {
if (!Number.isSafeInteger(value) || value < 0) return false;
return !/FT/.test(String(id || "")) || value > 0;
};
const validFive = (value, id) => {
const xs = parseFive(value);
return xs.length === 10 && xs.every(x => validScoreValue(x, id));
};
function requiredSeriesIds(league) {
const periods = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(league) : null;
const ids = [];
[ "a", "b" ].forEach(p => {
[ "FT" ].forEach(m => [ "Scored", "Allowed" ].forEach(x => ids.push(p + m + x)));
if (periods === 2 || periods === 4) {
[ "1H", "2H" ].forEach(m => [ "Scored", "Allowed" ].forEach(x => ids.push(p + m + x)));
}
if (periods === 4) {
[ "Q1", "Q2", "Q3", "Q4" ].forEach(m => [ "Scored", "Allowed" ].forEach(x => ids.push(p + m + x)));
}
});
return {
periods: periods,
ids: ids
};
}
function inspectInputs() {
const league = String(($("leagueSelect") || {}).value || "");
const req = requiredSeriesIds(league);
const issues = [];
const missing = [];
if (req.periods !== 2 && req.periods !== 4) issues.push("Regulation period format is not verified for " + (league || "the selected league") + ".");
req.ids.forEach(id => {
const el = $(id);
const parsed = parseFive(el ? el.value : "");
const count = parsed.filter(v => validScoreValue(v, id)).length;
if (!validFive(el ? el.value : "", id)) {
const side = id.charAt(0) === "a" ? "Team A" : "Team B";
const metric = id.slice(1).replace(/Scored|Allowed/, x => " " + x);
missing.push({
id: id,
label: side + " " + metric,
validDisplayed: Math.min(10, count)
});
}
});
try {
const data = AppState && AppState.context && AppState.context.data;
const fieldMap = {
FTScored: {
rows: "overallGameRows5",
key: "myFT"
},
FTAllowed: {
rows: "overallGameRows5",
key: "oppFT"
},
"1HScored": {
rows: "h1GameRows5",
key: "h1"
},
"1HAllowed": {
rows: "h1GameRows5",
key: "oh1"
},
"2HScored": {
rows: "h2GameRows5",
fallback: "h1GameRows5",
key: "h2"
},
"2HAllowed": {
rows: "h2GameRows5",
fallback: "h1GameRows5",
key: "oh2"
},
Q1Scored: {
rows: "q1GameRows5",
key: "q1"
},
Q1Allowed: {
rows: "q1GameRows5",
key: "oppQ1"
},
Q2Scored: {
rows: "q2GameRows5",
key: "q2"
},
Q2Allowed: {
rows: "q2GameRows5",
key: "oppQ2"
},
Q3Scored: {
rows: "q3GameRows5",
key: "q3"
},
Q3Allowed: {
rows: "q3GameRows5",
key: "oppQ3"
},
Q4Scored: {
rows: "q4GameRows5",
key: "q4"
},
Q4Allowed: {
rows: "q4GameRows5",
key: "oppQ4"
}
};
const verifyRows = (side, metric, rows, teamId) => {
if (!Array.isArray(rows) || !rows.length) return null;
const latest = rows.slice(0, 10), ids = latest.map(r => String(r && (r.eventId || r.id) || "")), dates = latest.map(r => Date.parse(String(r && r.date || "")));
if (ids.some(x => !x) || new Set(ids).size !== latest.length) issues.push("⚠️ Team " + side + " " + metric + ": history contains missing or duplicate event IDs.");
if (dates.some(d => !Number.isFinite(d)) || dates.some((d, i) => i > 0 && d > dates[i - 1])) issues.push("⚠️ Team " + side + " " + metric + ": dates are missing, invalid or not newest first.");
if (latest.some(r => !r || r.regulationScoreVerified !== true)) issues.push("⚠️ Team " + side + " " + metric + ": history lacks verified regulation-score provenance.");
if (teamId && latest.some(r => String(r && r.teamId || "").trim() !== teamId)) issues.push("⚠️ Team " + side + " " + metric + ": history contains a different team ID.");
if (latest.some(r => !r || r.completed !== true || !String(r.provider || "").trim())) issues.push("⚠️ Team " + side + " " + metric + ": a game is not confirmed completed or has no provider identity.");
if (latest.some(r => !r || !Number.isInteger(r.myFT) || !Number.isInteger(r.oppFT) || r.myFT <= 0 || r.oppFT <= 0 || r.regulationScore !== r.myFT || r.opponentRegulationScore !== r.oppFT)) issues.push("⚠️ Team " + side + " " + metric + ": regulation totals do not reconcile to canonical scores.");
if (dates.some(d => Number.isFinite(d) && d > Date.now() + 36e5)) issues.push("⚠️ Team " + side + " " + metric + ": a finished game is dated in the future.");
const adds = (r, keys, total) => { const v = keys.map(k => r[k]); return !v.every(Number.isInteger) || v.reduce((x, y) => x + y, 0) === total; };
if (latest.some(r => r && !(adds(r, [ "q1", "q2", "q3", "q4" ], r.myFT) && adds(r, [ "oppQ1", "oppQ2", "oppQ3", "oppQ4" ], r.oppFT) && adds(r, [ "h1", "h2" ], r.myFT) && adds(r, [ "oh1", "oh2" ], r.oppFT)))) issues.push("⚠️ Team " + side + " " + metric + ": quarters or halves do not add up to the score.");
return latest;
};
[ "A", "B" ].forEach(side => {
const seenRows = new Map, verifyOnce = (metric, rows, teamId) => { if (!seenRows.has(rows)) { const v = verifyRows(side, metric, rows, teamId); seenRows.set(rows, v); seenRows.set(v, v); } return seenRows.get(rows); };
const sideNode = data && data[side], node = sideNode && sideNode.overall, teamId = String(sideNode && sideNode.teamId || "").trim();
const ftRows = node && (node.overallGameRows5 || node.gameRows5 || node.overallGameRows);
const latestFt = verifyOnce("FT", ftRows, teamId);
Object.keys(fieldMap).forEach(metric => {
const id = side.toLowerCase() + metric;
if (!req.ids.includes(id)) return;
const spec = fieldMap[metric];
let rows = node && node[spec.rows];
if ((!Array.isArray(rows) || !rows.length) && spec.fallback) rows = node && node[spec.fallback];
if (!Array.isArray(rows) || !rows.length) {
if (metric.startsWith("1H") || metric.startsWith("2H")) rows = node && (node.periodGameRows5 || node.h1GameRows5) || latestFt; else if (/^Q[1-4]/.test(metric)) rows = latestFt;
}
const latest = verifyOnce(metric, rows, teamId);
if (!latest) return;
const values = latest.map(r => r && r[spec.key]);
const valuesOk = values.length === 10 && values.every(v => Number.isInteger(v) && v >= 0);
if (!valuesOk) {
const displayedManual = parseFive(($(id) || {}).value);
if (!(displayedManual.length === 10 && displayedManual.every(v => validScoreValue(v, id)))) missing.push({
id: id,
label: "Team " + side + " " + metric.replace(/Scored|Allowed/, x => " " + x),
validDisplayed: values.filter(v => Number.isInteger(v) && v >= 0).length
});
return;
}
if (latestFt) {
const ftIdSet = new Set(latestFt.map(r => String(r && (r.eventId || r.id) || "")));
if (latest.some(r => {
const eid = String(r && (r.eventId || r.id) || "");
return !eid || !ftIdSet.has(eid);
})) issues.push("⚠️ Team " + side + " " + metric + ": series contains events outside the FT L10 sample.");
}
const displayed = parseFive(($(id) || {}).value);
if (displayed.length && displayed.length !== values.length || displayed.some((v, i) => v !== values[i])) issues.push("⚠️ Team " + side + " " + metric + ": displayed values/order do not match its canonical L10 ledger.");
});
});
} catch (_ledgerCheck) {
issues.push("⚠️ Canonical game-ledger validation could not be completed.");
}
const seenMissing = new Set;
const uniqueMissing = missing.filter(m => {
const k = String(m && m.id || m && m.label || "");
if (!k || seenMissing.has(k)) return false;
seenMissing.add(k);
return true;
});
return {
ok: issues.length === 0,
periods: req.periods,
issues: issues,
missing: uniqueMissing,
required: req.ids.length
};
}
function clearHistoryBeforeRetry() {
CORE_IDS.forEach(id => {
const el = $(id);
if (el) el.value = "";
});
[ "aAutoTag", "bAutoTag", "h2hAutoTag" ].forEach(tagId => {
const tag = $(tagId);
if (tag) tag.style.display = "none";
});
try {
if (typeof bbRefreshHomeVenueReadouts === "function") bbRefreshHomeVenueReadouts();
} catch (_eHvrClr) {}
const clearMap = map => {
try {
if (map && typeof map.clear === "function") map.clear();
} catch (_e) {}
};
try {
if (typeof _schedCache !== "undefined") clearMap(_schedCache);
if (typeof _summaryCache !== "undefined") clearMap(_summaryCache);
if (typeof _proxyFetchCache !== "undefined") clearMap(_proxyFetchCache);
if (typeof _bbRdInflight !== "undefined") clearMap(_bbRdInflight);
if (typeof __bbPackNet !== "undefined") clearMap(__bbPackNet);
if (typeof __bbPacks !== "undefined") clearMap(__bbPacks);
if (typeof __bbPackPair !== "undefined") clearMap(__bbPackPair);

if (typeof _euroleagueSeasonCache !== "undefined") clearMap(_euroleagueSeasonCache);
if (typeof _kblCache !== "undefined") clearMap(_kblCache);
if (typeof _srCache !== "undefined") clearMap(_srCache);
if (typeof __srRegPeriodsCache !== "undefined") clearMap(__srRegPeriodsCache);
if (typeof window.__bbEuroGameBoxscoreCache !== "undefined") clearMap(window.__bbEuroGameBoxscoreCache);
if (typeof window.__bbEuroPersistentBoxscoreCache !== "undefined") clearMap(window.__bbEuroPersistentBoxscoreCache);
try {
if (typeof BB_EURO_BOXSCORE_CACHE_KEY !== "undefined") localStorage.removeItem(BB_EURO_BOXSCORE_CACHE_KEY);
} catch (_e) {}
try {
if (typeof BB_SR_PERIODS_KEY !== "undefined") localStorage.removeItem(BB_SR_PERIODS_KEY);
} catch (_e) {}
window.__bbEuroGameBoxscoreCache = new Map;
window.__bbEuroPersistentBoxscoreCache = new Map;
window.__bbPrimedSched = null;
window.__bbPrimedH2H = null;
window.__bbAutoH2H = null;
if (typeof clearH2HFields === "function") clearH2HFields();
} catch (_cacheClear) {
try {
if (typeof engineDebug === "function") engineDebug("Fresh retry cache cleanup partially failed", String(_cacheClear && _cacheClear.message || _cacheClear));
} catch (_e) {}
}
try {
if (typeof AppState !== "undefined" && AppState.context && AppState.context.data) {
[ "A", "B" ].forEach(side => {
const n = AppState.context.data[side];
if (!n) return;
n.overall = null;
n.gameRows5 = [];
[ "venue", "homeHistory5", "awayHistory5", "venueHistory5", "venueRole", "venueReliable", "venueDataAvailable" ].forEach(k => {
delete n[k];
});
});
}
} catch (_ctxClear) {}
}
function surfaceIncompleteWarning(report, retried) {
const issues = (report.issues || []).slice();
const prefix = retried ? "⚠️ INPUT VALIDATION FAILED AFTER ONE CLEAN RETRY. " : "⚠️ INPUT VALIDATION FAILED. ";
try {
if (typeof setFetchAuditIssues === "function") setFetchAuditIssues(issues);
if (typeof setStatusHTML === "function") {
setStatusHTML('<div style="font-weight:800;color:#b42318">' + prefix + safeText(issues.join(" ")) + "</div>", "err");
} else if (typeof setStatusText === "function") setStatusText(prefix + issues.join(" "), "err");
const status = $("fetchStatus");
if (status) status.setAttribute("role", "alert");
} catch (_warn) {}
}
function surfaceMissingNotice(report, retried) {
try {
const labels = (report.missing || []).map(m => m && m.label).filter(Boolean);
const venueLabels = [];
[ "a", "b" ].forEach(pre => {
const sideName = pre === "a" ? "Team A" : "Team B";
[ "FT", "1H", "2H", "Q1", "Q2", "Q3", "Q4" ].forEach(mkt => {
[ "Scored", "Allowed" ].forEach(kind => {
[ "Home", "Away" ].forEach(venue => {
const el = document.getElementById(pre + mkt + kind + venue);
if (!el) return;
const n = String(el.value || "").split(/[,;\s]+/).filter(x => x.trim() !== "" && Number.isFinite(Number(x))).length;
if (n > 0 && n < 10) venueLabels.push(sideName + " " + venue + " " + mkt + " " + kind + " " + n + "/10");
});
});
});
});
if (!labels.length && !venueLabels.length) return;
/* the game has its ready prediction on screen: nothing has to be typed in, one short line is enough */
const ready = document.getElementById("bbReadyCard");
if (ready && ready.style.display !== "none" && ready.textContent.trim()) { if (typeof setStatusHTML === "function") setStatusHTML('<div style="font-size:11px;opacity:.7">Statistics could not be loaded just now</div>', ""); return; }
let msg = "⚠️ Provider data incomplete after auto-fetch" + (retried ? " and one clean retry" : "");
const isQuarter = l => /\bQ[1-4]\b|quarter/i.test(l), typed = labels.filter(l => !isQuarter(l));
if (typed.length) msg += ". " + typed.length + " required series need manual entry: " + typed.join(", ") + ".";
if (labels.some(isQuarter)) msg += " Quarter scores are missing, so the quarter markets stay off for this game; typing them in does not help.";
if (venueLabels.length) msg += " Venue series incomplete (auto-filled from the provider pool, read-only): " + venueLabels.join(", ") + ".";
if (typeof setStatusHTML === "function") setStatusHTML('<div style="font-weight:700;color:#b54708">' + safeText(msg) + "</div>", ""); else if (typeof setStatusText === "function") setStatusText(msg, "");
} catch (_warnMissing) {}
}
if (typeof bbQxSetDirect === "function") {
window.bbQxSetDirect = function(side, teamId, stats) {
const pack = st => st && Array.isArray(st.qScored) && Array.isArray(st.qAllowed) && (st.qGames > 0 || st.qHistoryAuthoritative === true) ? {
sc: st.qScored,
al: st.qAllowed,
n: Number(st.qGames) || 0,
ft: Number(st.ftGames) || 0,
authoritative: st.qHistoryAuthoritative === true,
failures: Number(st.qSummaryErrors) || 0
} : null;
const overall = pack(stats);
window.__bbQxDirect = window.__bbQxDirect || {
A: null,
B: null
};
window.__bbQxDirect[side] = overall ? {
id: String(teamId || ""),
overall: overall
} : null;
};
try {
bbQxSetDirect = window.bbQxSetDirect;
} catch (_e) {}
}
if (typeof window.fetchESPN_CORE === "function" && !window.__BB_FETCH_RETRY_WRAPPER_V1__) {
window.__BB_FETCH_RETRY_WRAPPER_V1__ = true;
const originalFetchCore = window.fetchESPN_CORE;
const wrappedFetchCore = async function() {
const args = arguments;
const gen = window.__bbMatchGen || 0;
let result, firstError = null;
try {
result = await originalFetchCore.apply(this, args);
} catch (e) {
firstError = e;
}
if ((window.__bbMatchGen || 0) !== gen) return result;
let report = inspectInputs();
if (!report.issues.length && !firstError) {
window.__bbLastInputIntegrity = {
ok: report.ok,
retried: false,
report: report
};
if (report.missing && report.missing.length) surfaceMissingNotice(report, false);
return result;
}
if (window.__abortSignal && window.__abortSignal.aborted) {
if (firstError) throw firstError;
return result;
}
const button = $("fetchBtn");
if (button) button.disabled = true;
if (typeof setStatusHTML === "function") setStatusHTML('<span class="spinner"></span>Incomplete or inconsistent inputs — performing one clean retry…', "loading");
try {
clearHistoryBeforeRetry();
let secondError = null;
window.__bbFreshHistoryRetry = true;
try {
result = await originalFetchCore.apply(this, args);
} catch (e) {
secondError = e;
} finally {
window.__bbFreshHistoryRetry = false;
}
if ((window.__bbMatchGen || 0) !== gen) return result;
report = inspectInputs();
if (report.issues.length || secondError) {
if (secondError) report.issues.unshift("Retry fetch error: " + String(secondError.message || secondError));
surfaceIncompleteWarning(report, true);
window.__bbLastInputIntegrity = {
ok: false,
retried: true,
report: report
};
} else if (report.missing && report.missing.length) {
window.__bbLastInputIntegrity = {
ok: true,
retried: true,
report: report
};
surfaceMissingNotice(report, true);
} else {
window.__bbLastInputIntegrity = {
ok: true,
retried: true,
report: report
};
if (typeof setStatusHTML === "function") setStatusHTML('<div style="font-weight:800;color:#2e7d32">✅ All required regulation-only input series verified: 10 valid games per required field. One retry was needed.</div>', "ok");
}
return result;
} finally {
setTimeout(function() { if (typeof unlockFetchBtn === "function") unlockFetchBtn(); else if (button) button.disabled = false; }, 2e3);
}
};
wrappedFetchCore.__bbOriginal = originalFetchCore; window.fetchESPN_CORE = wrappedFetchCore;
try {
fetchESPN_CORE = wrappedFetchCore;
} catch (_globalBindError) {}
}
})();
