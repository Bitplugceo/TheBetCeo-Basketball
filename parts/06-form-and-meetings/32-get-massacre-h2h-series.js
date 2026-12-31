/* PART of index.html. */
const BB_H2H_TIME_DECAY_HALF_LIFE_DAYS = 730;
function bbH2HTemporalDecayProfile(rows, referenceMs) {
var ref = Number(referenceMs), halfLife = BB_H2H_TIME_DECAY_HALF_LIFE_DAYS;
var weights = (Array.isArray(rows) ? rows : []).map(function(row) {
var ms = bbStrictFinite(row) ? Number(row) : row && bbStrictFinite(row.ms) ? Number(row.ms) : NaN;
if (!(Number.isFinite(ms) && ms > 0 && Number.isFinite(ref) && ms < ref)) return NaN;
return Math.pow(.5, Math.max(0, (ref - ms) / 864e5) / halfLife);
});
var valid = weights.filter(function(w) {
return Number.isFinite(w) && w > 0;
});
return {
weights: weights,
temporalFactor: valid.length ? valid.reduce(function(a, b) {
return a + b;
}, 0) / valid.length : 0,
halfLifeDays: halfLife,
datedCount: valid.length,
contextContinuityFactor: 1,
contextContinuityStatus: "NOT_SUPPLIED_BY_CURRENT_HISTORY_FEEDS"
};
}
function bbValidatedH2HFallback(marketKey, context) {
try {
const ctx = context || {}, cut = Number.isFinite(Number(ctx.asOfMs)) ? Number(ctx.asOfMs) : bbLast5CutoffMs(), from = bbLast5H2HFromMs();
const targetPair = ctx.targetPair && ctx.targetPair.verified ? ctx.targetPair : null;
const targetCompetition = String(ctx.competitionId || "").trim();
const asOfScoped = Number.isFinite(Number(ctx.asOfMs));
const excluded = ctx.excludeEventIds instanceof Set ? ctx.excludeEventIds : new Set;
if (!Number.isFinite(cut) || !Number.isFinite(from) || context && !targetPair || asOfScoped && (!targetPair || !targetCompetition)) return {
A: [],
B: [],
weights: null,
temporalFactor: 0,
competitionVerified: false,
reason: "asof_fallback_requires_exact_cutoff_team_pair_and_competition"
};
const rows = window.__h2hGateRows, srcRows = Array.isArray(rows) && rows.length ? rows : window.__h2hEntryCache || [], seen = new Set, seenIds = new Set, picked = [];
srcRows.forEach(function(e) {
if (!e || e.id == null || seen.has(String(e.id)) || seenIds.has(String(e.id)) || !bbH2HGateRowCompetitionVerified(e)) return;
const eventId = bbH2HCleanId(e.id), providerEventId = bbH2HCleanId(e.eventId);
if (eventId && excluded.has(eventId) || providerEventId && excluded.has(providerEventId)) return;
if (targetPair && !bbH2HExactTeamPair(e, targetPair.teamAId, targetPair.teamBId)) return;
const eventCompetition = String(bbH2HEventCompetitionId(e) || "").trim();
if (targetCompetition && eventCompetition !== targetCompetition) return;
if (asOfScoped && (!targetPair || !targetCompetition || !eventCompetition)) return;
const ms = bbParseEventTimeMs(e.ts);
if (!(Number.isFinite(ms) && ms >= from && ms < cut) || !bbEventStrictlyBeforeCutoff(e.ts, cut)) return;
const status = String(e.eventStatus || "").toLowerCase();
if (/void|cancel|abandon|postpon|walkover|retired|suspend|not.?played|in.?progress|live/.test(status)) return;
if (marketKey === "h1" && !e.hasH1) return;
const a = marketKey === "h1" ? e.aH1 : e.aFT, b = marketKey === "h1" ? e.bH1 : e.bFT;
if (!Number.isSafeInteger(bbH2HStrictScoreInt(a)) || !Number.isSafeInteger(bbH2HStrictScoreInt(b))) return;
const fp = bbH2HCanonicalGameFingerprint(e) || String(e.id);
if (bbH2HSeenTwin(seen, fp)) return;
seen.add(fp);
seenIds.add(String(e.id));
picked.push({
ms: ms,
a: Number(a),
b: Number(b)
});
});
picked.sort(function(a, b) {
return b.ms - a.ms;
});
const top = picked.slice(0, BB_H2H_WINDOW), profile = bbH2HTemporalDecayProfile(top.map(function(x) {
return x.ms;
}), cut);
return {
A: top.map(function(x) {
return x.a;
}),
B: top.map(function(x) {
return x.b;
}),
weights: top.length ? profile.weights : null,
temporalFactor: profile.temporalFactor,
halfLifeDays: profile.halfLifeDays,
contextContinuityFactor: 1,
contextContinuityStatus: profile.contextContinuityStatus,
competitionVerified: top.length >= BB_H2H_MIN_MEETINGS,
selectedCompetitionId: targetCompetition || null,
asOfMs: cut
};
} catch (_eVal) {
return {
A: [],
B: [],
weights: null,
temporalFactor: 0,
competitionVerified: false
};
}
}
