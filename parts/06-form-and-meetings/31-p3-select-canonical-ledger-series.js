/* PART of index.html. */
function filterEventsAsOf(events, predictionDate) {
if (!Array.isArray(events) || !events.length) return [];
if (predictionDate == null || predictionDate === "") return [];
const cutoff = normalizeAsOfCutoff(predictionDate);
if (!Number.isFinite(cutoff)) {
try {
if (typeof reportSoftFailure === "function") reportSoftFailure("asOf-invalid", String(predictionDate));
var ban = document.getElementById("bbAsOfBanner");
if (!ban) {
ban = document.createElement("div");
ban.id = "bbAsOfBanner";
ban.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99997;background:#8b1a1a;color:#fff;padding:8px 12px;font-weight:800;text-align:center";
ban.textContent = "⚠ Invalid asOf/predictionDate — temporal filter refused (fail closed)";
(document.body || document.documentElement).appendChild(ban);
window.__BB_ASOF_INVALID = true;
}
} catch (_b) {}
return [];
}
/* the date is right again: the warning goes */
if (window.__BB_ASOF_INVALID) { window.__BB_ASOF_INVALID = false; const old = document.getElementById("bbAsOfBanner"); if (old) old.remove(); }
let currentEventId = "";
try {
const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
currentEventId = String(fm && (fm.eventId || fm.id) || "");
} catch (_eCur) {}
return events.filter(function(ev) {
if (ev == null) return false;
if (currentEventId) {
const evId = String(ev.id || ev.eventId || "");
if (evId && evId === currentEventId) return false;
}
if (typeof ev === "number") return bbEventStrictlyBeforeCutoff(ev, cutoff);
const d = [ ev.startTimestamp, ev.eventDate, ev.date, ev.gameDate, ev.playedAt, ev.ts, ev.timestamp ].find(v => v != null && v !== "");
return bbEventStrictlyBeforeCutoff(d, cutoff);
});
}
function resolvePredictionAsOf(explicit, contextData) {
if (explicit != null && explicit !== "") return explicit;
try {
if (contextData) {
const fm = contextData.fixtureMeta || {};
const v = contextData.predictionDate || fm.predictionDate || contextData.asOf || fm.asOf || fm.startTime || fm.tipoff || fm.gameDateTime || fm.eventDate || contextData.eventDate || fm.date || null;
if (v) return v;
}
} catch (_e) {}
try {
if (typeof AppState !== "undefined") {
const m = AppState.meta || AppState.context && AppState.context.meta || {};
if (m.predictionDate || m.asOf || m.eventDate) return m.predictionDate || m.asOf || m.eventDate;
if (AppState.eventDate) return AppState.eventDate;
}
} catch (_e2) {}
return null;
}
function bbTagsForSeries(ctx, arr, dates, marketKey) {
if (!ctx || !Array.isArray(arr) || !arr.length || !Array.isArray(dates) || dates.length !== arr.length) return null;
const rows = bbP3RowsForSeries(ctx, marketKey || "ft");
const tags = rows.length ? rows : Array.isArray(ctx.competitionTags5) && ctx.competitionTags5.length ? ctx.competitionTags5 : ctx.competitionTags;
if (!Array.isArray(tags) || tags.length < arr.length) return null;
const league = (typeof AppState !== "undefined" ? AppState.context?.data?.league || AppState.context?.data?.leagueKey : "") || (typeof bb710LeagueKey === "function" ? bb710LeagueKey() : "");
const enrich = r => r ? {
eventId: String(r.eventId || r.id || ""),
date: r.date || null,
competitionId: String(r.competitionId || (typeof bbPaceAuditCompetitionIdentity === "function" ? bbPaceAuditCompetitionIdentity(r, league) : "") || ""),
completed: r.completed === true,
seasonId: r.seasonId || r.seasonYear || null,
provider: r.provider || null,
canonicalEventKey: r.canonicalEventKey || r.eventKey || null,
teamId: r.teamId == null ? null : String(r.teamId),
opponentId: r.opponentId == null ? null : String(r.opponentId)
} : null;
const aligned = tags.slice(0, arr.length).map(enrich);
return aligned.every((t, i) => t && t.eventId && t.competitionId && t.teamId && t.opponentId && t.teamId !== t.opponentId && t.completed === true && bbP3SameEventTime(t.date, dates[i])) ? aligned : null;
}
function bbP3SelectCanonicalLedgerSeries(side, ctx, root, marketKey, metric, limit) {
const rows = bbP3RowsForSeries(ctx, marketKey);
const teamId = String(bbP3ResolveTeamId(root, side) || "").trim();
const competitionId = String(bbP3ResolveCompetitionId(root, side) || "").trim();
const cutoff = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, root) : NaN;
if (!Array.isArray(rows) || !rows.length || !teamId || !competitionId || !Number.isFinite(cutoff)) return [];
const mk = String(marketKey || "ft").toLowerCase();
const key = mk === "ft" ? metric === "allowed" ? "oppFT" : "myFT" : mk === "h1" ? metric === "allowed" ? "oh1" : "h1" : mk === "h2" ? metric === "allowed" ? "oh2" : "h2" : /^q[1-4]$/.test(mk) ? metric === "allowed" ? "opp" + mk.toUpperCase() : mk : "";
if (!key) return [];
const currentMeta = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
const currentEventId = String(currentMeta && (currentMeta.eventId || currentMeta.id) || "");
const acceptedProviders = new Set([ "espn", "sportradar", "kbl", "euroleague", "ncaa-api" ]);
const resolvedHistorySource = String(typeof getResolvedInputSource === "function" ? getResolvedInputSource(side, root, mk) : "").trim().toLowerCase();
const byEvent = new Map, conflicts = new Set;
rows.forEach((row, index) => {
if (!row || row.completed !== true) return;
const id = String(row.eventId || row.id || "").trim();
const date = row.date;
const ms = bbParseEventTimeMs(date);
const provider = String(row.provider || "").trim().toLowerCase();
const rowTeam = String(row.teamId || "").trim();
const opponent = String(row.opponentId || "").trim();
const comp = String(row.competitionId || (typeof bbPaceAuditCompetitionIdentity === "function" ? bbPaceAuditCompetitionIdentity(row, root.league) : "") || "").trim();
const value = row[key];
const providerAllowed = typeof bbP3HistoryProviderAllowed === "function" ? bbP3HistoryProviderAllowed(provider, resolvedHistorySource) : acceptedProviders.has(provider);
if (!id || id === currentEventId || !Number.isFinite(ms) || ms >= cutoff || !providerAllowed || rowTeam !== teamId || !opponent || opponent === teamId || comp !== competitionId || !bbStrictFinite(value) || !Number.isInteger(Number(value)) || Number(value) < 0 || mk === "ft" && Number(value) <= 0) return;
if (mk === "ft" && row.regulationScoreVerified === true && (!Number.isInteger(row.regulationScore) || !Number.isInteger(row.opponentRegulationScore) || row.regulationScore > row.myFT || row.opponentRegulationScore > row.oppFT)) return;
const signature = [ ms, comp, rowTeam, opponent, Number(value), provider ].join("|");
const eventKey = provider + "|" + id, all = {}, had = byEvent.get(eventKey);
[ "myFT", "oppFT", "h1", "oh1", "h2", "oh2", "q1", "q2", "q3", "q4", "oppQ1", "oppQ2", "oppQ3", "oppQ4" ].forEach(f => { if (bbStrictFinite(row[f])) all[f] = Number(row[f]); });
if (had && Object.keys(all).some(f => f in had.all && had.all[f] !== all[f])) conflicts.add(eventKey);
if (had) had.all = Object.assign({}, all, had.all);
if (!byEvent.has(eventKey)) byEvent.set(eventKey, {
all: all,
id: id,
eventKey: eventKey,
date: new Date(ms).toISOString(),
ms: ms,
value: Number(value),
signature: signature,
index: index,
row: row
}); else if (byEvent.get(eventKey).signature !== signature) conflicts.add(eventKey);
});
const picked = Array.from(byEvent.values()).filter(r => !conflicts.has(r.eventKey)).sort((a, b) => b.ms - a.ms || a.index - b.index).slice(0, 10);
const out = picked.map(r => r.value);
out.__bbDates = picked.map(r => r.date);
out.__bbEventIds = picked.map(r => r.id);
out.__bbEventKeys = picked.map(r => r.eventKey);
out.__bbCompetitionTags = picked.map(r => ({
eventId: r.id,
date: r.date,
competitionId: competitionId,
completed: true,
provider: String(r.row.provider),
teamId: teamId,
opponentId: String(r.row.opponentId)
}));
out.__bbP3Eligible = true;
out.__bbP3Meta = {
selection: "canonical_event_ledger",
marketKey: mk,
metric: metric,
count: out.length,
cutoffMs: cutoff,
competitionId: competitionId,
teamId: teamId,
duplicateConflicts: Array.from(conflicts)
};
return out;
}
function bbP3HistoryProviderAllowed(provider, inputSource) {
const p = String(provider || "").trim().toLowerCase();
const source = String(inputSource || "").trim().toLowerCase();
if (p === "sofascore") return source === "sofascore";
return [ "espn", "sportradar", "kbl", "euroleague", "ncaa-api" ].includes(p);
}
/* LOCKED INPUT getFetchedSeries: owner order, do not change. */
function getFetchedSeries(side, scope, marketKey, metric, contextData = null, limit = 5) {
const root = contextData || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const ctx = root?.[side]?.[scope];
if (!ctx) return [];
const suffix = metric === "allowed" ? "Allowed" : "Scored";
const candidates = [ "5" ];
let arr = null, dates = null;
for (const horizon of candidates) {
const candidate = ctx?.[marketKey + suffix + horizon];
const candidateDates = ctx?.[marketKey + suffix + "Dates" + horizon] || (metric === "allowed" ? ctx?.[marketKey + "ScoredDates" + horizon] : null);
if (Array.isArray(candidate) && candidate.length && Array.isArray(candidateDates) && candidateDates.length === candidate.length) {
arr = candidate;
dates = candidateDates;
break;
}
}
if (!Array.isArray(arr)) arr = metric === "allowed" ? ctx?.[marketKey + "Allowed"] : ctx?.[marketKey + "Scored"] || ctx?.scored5 || ctx?.scored;
if (!Array.isArray(dates)) dates = ctx?.[marketKey + (metric === "allowed" ? "AllowedDates" : "ScoredDates")] || (metric === "scored" ? ctx?.scoredDates : null);
if (!Array.isArray(arr) || !arr.length || !Array.isArray(dates) || dates.length !== arr.length) {
const fallback = bbP3SelectCanonicalLedgerSeries(side, ctx, root, marketKey, metric, 10);
return fallback.length ? fallback : [];
}
const values = arr.slice(0, 10), dateValues = dates.slice(0, 10), tags = bbTagsForSeries(ctx, values, dateValues, marketKey);
let out = bbP3SelectValidatedHistory(values, dateValues, tags, root, 10, marketKey, bbP3ResolveTeamId(root, side), bbP3ResolveCompetitionId(root, side));
if (!out.length) {
const ledger = bbP3SelectCanonicalLedgerSeries(side, ctx, root, marketKey, metric, 10);
if (ledger.length) out = ledger;
}
if (!out.length && typeof engineDebug === "function") engineDebug("P3 fetched history refused: L10 cutoff, exact competition, completed-event identity or aligned source metadata missing", {
side: side,
scope: scope,
marketKey: marketKey,
metric: metric,
values: values.length,
dates: dateValues.length
});
return out;
}
/* END LOCKED INPUT */
function getManualSeries(side, marketKey, parsed, contextRoot = null, _league = null, limit = 5) {
return getManualSeries_RAW(side, marketKey, parsed, contextRoot, limit);
}
function getManualAllowedSeries(side, marketKey, parsed, contextRoot = null, _league = null, limit = 5) {
return getManualAllowedSeries_RAW(side, marketKey, parsed, contextRoot, limit);
}
function bbCleanManualSeries(a) {
const v = (Array.isArray(a) ? a : []).slice(0, 10);
return v.every(x => bbStrictFinite(x) && Number.isInteger(Number(x)) && Number(x) >= 0 && Number(x) <= 300) ? v.map(Number) : [];
}
function getManualSeries_RAW(side, marketKey, parsed, contextRoot = null, limit = 5) {
const root = contextRoot || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
if (isFetchedAuthoritative(side, root, marketKey)) return getFetchedSeries(side, "overall", marketKey, "scored", root, 5);
const prefix = side === "A" ? "a" : "b", marketIds = {
ft: "FT",
h1: "1H",
h2: "2H",
q1: "Q1",
q2: "Q2",
q3: "Q3",
q4: "Q4"
};
const key = prefix + (marketIds[String(marketKey || "ft").toLowerCase()] || "FT") + "Scored";
const manual = Array.isArray(parsed?.[key]) ? parsed[key] : null;
if (manual) {
const out = bbCleanManualSeries(manual);
out.__bbManualSource = true;
return out;
}
const ctx = root?.[side] || {};
if (marketKey === "ft") return (ctx.manualFTScored || ctx.overall?.ftScored5 || []).filter(bbStrictFinite).slice(0, 10).map(Number);
if (marketKey === "h1") return (ctx.h1Scored || ctx.overall?.h1Scored5 || []).filter(bbStrictFinite).slice(0, 10).map(Number);
return [];
}
function getManualAllowedSeries_RAW(side, marketKey, parsed, contextRoot = null, limit = 5) {
const root = contextRoot || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
if (isFetchedAuthoritative(side, root, marketKey)) return getFetchedSeries(side, "overall", marketKey, "allowed", root, 5);
const prefix = side === "A" ? "a" : "b", marketIds = {
ft: "FT",
h1: "1H",
h2: "2H",
q1: "Q1",
q2: "Q2",
q3: "Q3",
q4: "Q4"
};
const key = prefix + (marketIds[String(marketKey || "ft").toLowerCase()] || "FT") + "Allowed";
const manual = Array.isArray(parsed?.[key]) ? parsed[key] : null;
if (manual) {
const out = bbCleanManualSeries(manual);
out.__bbManualSource = true;
return out;
}
const ctx = root?.[side] || {};
if (marketKey === "ft") return (ctx.overall?.ftAllowed5 || []).filter(bbStrictFinite).slice(0, 10).map(Number);
if (marketKey === "h1") return (ctx.h1Allowed || ctx.overall?.h1Allowed5 || []).filter(bbStrictFinite).slice(0, 10).map(Number);
return [];
}
function getH2HSeries(side, marketKey, parsed, contextRoot = null) {
if (!parsed) return [];
let asOfOn = false;
try {
const root = contextRoot || (typeof AppState !== "undefined" ? AppState.context?.data : null);
asOfOn = !!(typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, root));
} catch (_e) {}
if (asOfOn) {
try {
const root = contextRoot || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const safe = getMassacreH2HSeries(marketKey, root.fixtureMeta || (typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null), parsed, root);
return (side === "A" ? safeArr(safe?.A) : safeArr(safe?.B)).slice(0, BB_H2H_WINDOW);
} catch (_safeH2H) {
return [];
}
}
if (side === "A" && marketKey === "ft") return (safeArr(parsed.aFTH2H) || []).slice(0, BB_H2H_WINDOW);
if (side === "B" && marketKey === "ft") return (safeArr(parsed.bFTH2H) || []).slice(0, BB_H2H_WINDOW);
if (side === "A" && marketKey === "h1") return (safeArr(parsed.a1HH2H) || []).slice(0, BB_H2H_WINDOW);
if (side === "B" && marketKey === "h1") return (safeArr(parsed.b1HH2H) || []).slice(0, BB_H2H_WINDOW);
if (side === "A" && marketKey === "h2") return safeArr(parsed.a2HH2H).slice(0, BB_H2H_WINDOW);
if (side === "B" && marketKey === "h2") return safeArr(parsed.b2HH2H).slice(0, BB_H2H_WINDOW);
return [];
}
function getPredictionClass(pick, recommendationTier = "") {
if (!pick || pick === "NO PLAY") return "pred-noplay";
const side = getPickSideFromText(pick);
if (side === "home") return "pred-home";
if (side === "away") return "pred-away";
if (side === "under") return "pred-under";
return "pred-over";
}
function humanizeNoPlayReason(p) {
if (!p) return "No play was issued.";
const raw = String(p.noPlayReason || p.whyPick || p.hardBlockReason || p.note || "").trim();
const _n = v => bbStrictFinite(v) ? Number(v) : NaN;
const edgeVal = bbStrictFinite(p.edge) ? Number(p.edge) : _n(p.displayEdge);
const lineVal = bbStrictFinite(p.line) ? Number(p.line) : _n(p.displayLineUsed);
if (!raw || /^NO PLAY(?: gate)?$/i.test(raw)) {
if (!Number.isFinite(lineVal) && typeof window !== "undefined" && window.__bbLineReason) return window.__bbLineReason;
if (Number.isFinite(edgeVal) && Number.isFinite(lineVal)) {
return "Edge " + (edgeVal > 0 ? "+" : "") + edgeVal.toFixed(2) + " vs the " + displayLine(lineVal) + " line did not clear this market's play threshold.";
}
return Number.isFinite(_n(p.projection)) || Number.isFinite(_n(p.proj)) ? "The model computed a projection but did not issue a graded pick." : "Nothing was computed for this market" + (Number.isFinite(lineVal) ? "." : ": it has no line.");
}
const _gap = /^(.*?)required_full_statistics_unavailable:? ?(.*)$/i.exec(raw);
if (_gap) return "Not enough past games, so nothing was computed. " + (_gap[2] ? "Missing: " + _gap[2] + "." : "The full scores of the last games are missing.");
if (/^edge /i.test(raw) && raw.indexOf("< threshold") >= 0) {
return "Blocked by the point-threshold gate: " + raw + ".";
}
if (/insufficient/i.test(raw)) {
return "Blocked by sample-size: " + raw + ".";
}
if (/validation error/i.test(raw)) {
return "Blocked by final integrity: " + raw;
}
if (/invariant/i.test(raw)) {
return "Blocked by an invariant safety gate: " + raw;
}
return raw;
}
const BB_MARGIN_MARKETS_FOR_DISPLAY = new Set([ "winner" ]);
function getDisplayedEdgeThreshold(p) {
if (!p) return NaN;
if (p.effectiveThreshold != null) {
const propagated = Number(p.effectiveThreshold);
if (Number.isFinite(propagated) && propagated > 0) return propagated;
}
const league = p.league || document.getElementById("leagueSelect")?.value || "";
const base = Number(getLeagueEdgePointThreshold(league, p.marketKey));
if (!Number.isFinite(base)) return NaN;
if (BB_MARGIN_MARKETS_FOR_DISPLAY.has(p.marketKey)) return base;
const signedEdge = bbStrictFinite(p.edge) ? Number(p.edge) : Number(p.displayEdge);
if (!Number.isFinite(signedEdge)) return base;
const eff = Number(computeEffectivePointThreshold(league, p.marketKey, signedEdge, {}).effective);
return Number.isFinite(eff) && eff > 0 ? eff : base;
}
function bbWhyPickFormH2HFactor(p) {
try {
const _mkLower = String(p.marketKey || "").toLowerCase();
const _formBits = [];
let _h2hBits = "";
const _labelA = String(p.teamAName || "Team A");
const _labelB = String(p.teamBName || "Team B");
let _fw = p.formWindowDiagnostics;
if (!(_fw && _fw.A && _fw.B && _fw.A.last5 && _fw.B.last5) && !/^(winner|handicap)$/.test(_mkLower)) {
try {
const _fwLine = Number(p.line != null ? p.line : p.displayLineUsed);
const _fwBuilt = bb710BuildFormWindowDiagnostics(_mkLower, _fwLine, p.pick, bb710FormSeries(_mkLower, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10)));
if (_fwBuilt && _fwBuilt.A && _fwBuilt.B && _fwBuilt.A.last5 && _fwBuilt.A.last5.used > 0 && _fwBuilt.B.last5 && _fwBuilt.B.last5.used > 0) _fw = _fwBuilt;
} catch (_fwBuildErr) { _fw = p.formWindowDiagnostics; }
}
const _summarize = side => {
const l5 = side && side.last5;
const used = Number(l5 && l5.used);
const mean = Number(l5 && l5.mean);
return Number.isFinite(used) && used > 0 && Number.isFinite(mean) ? "avg " + mean.toFixed(1) + " over " + used + " game" + (used === 1 ? "" : "s") : null;
};
if (_fw && _fw.A && _fw.B && _fw.A.last5 && _fw.B.last5) {
const _a = _summarize(_fw.A), _b = _summarize(_fw.B);
if (_mkLower === "team_a") { if (_a) _formBits.push(_labelA + " Last-10: " + _a); }
else if (_mkLower === "team_b") { if (_b) _formBits.push(_labelB + " Last-10: " + _b); }
else {
if (_a) _formBits.push(_labelA + " Last-10: " + _a);
if (_b) _formBits.push(_labelB + " Last-10: " + _b);
}
}
const _st = p.sevenTen;
if (_st && _st.h2h && Number(_st.h2h.used) > 0 && [ _st.h2h.hits, _st.h2h.requiredHits ].every(x => bbStrictFinite(x))) {
_h2hBits = "same-market H2H " + Number(_st.h2h.hits) + "/" + Number(_st.h2h.used) + " qualifying meetings (needed " + Number(_st.h2h.requiredHits) + ", pushes excluded)" + (_st.h2h.status === "FAIL" ? " — did not qualify" : "");
} else if (p.hasH2H === true && !(_st && _st.h2h)) {
_h2hBits = "head-to-head series qualified and was blended into the projection";
} else {
_h2hBits = "no qualified head-to-head series — projection leans on recent form only";
}
if (_formBits.length) return "FORM & H2H: " + _formBits.join(" · ") + "; " + _h2hBits + ".";
return "FORM & H2H: Last-10 form series unavailable for this market; " + _h2hBits + ".";
} catch (_fwErr) {
return "FORM & H2H: unavailable for this pick.";
}
}
