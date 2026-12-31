/* PART of index.html. */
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
const picked = Array.from(byEvent.values()).filter(r => !conflicts.has(r.eventKey)).sort((a, b) => b.ms - a.ms || a.index - b.index).slice(0, 5);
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
