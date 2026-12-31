/* PART of index.html. */
function validateLines(league, ftLine, h1Line, aLine, bLine, h1aLine = null, h1bLine = null) {
const bands = getLineSanityBands(league);
const checks = [ [ ftLine, "FT Total", bands.ft ], [ h1Line, "1H Total", bands.h1 ], [ aLine, "Team A Total", bands.team ], [ bLine, "Team B Total", bands.team ], [ h1aLine, "1H Team A Total", bands.h1Team ], [ h1bLine, "1H Team B Total", bands.h1Team ] ];
const warnings = [];
checks.forEach(([v, label, band]) => {
if (v == null || v === "" || !bbStrictFinite(v) || !Array.isArray(band)) return;
if (Number(v) < band[0] || Number(v) > band[1]) {
const warning = {
type: "line_sanity",
severity: "warning",
league: String(league || ""),
label: label,
line: Number(v),
expectedRange: band.slice(),
message: `${label} ${Number(v)} is outside the expected ${band[0].toFixed(1)}–${band[1].toFixed(1)} range for this league. Please check it.`
};
warnings.push(warning);
engineDebug("Book line outside sanity band — accepted as authoritative input", warning);
}
});
return warnings;
}
function validateLinesFromExtracted(league, lines = {}) {
return validateLines(league, lines.ftLine, lines.h1Line, lines.aLine, lines.bLine, lines.h1aLine, lines.h1bLine);
}
function getResolvedInputSource(side, contextRoot = null, marketKey = "ft") {
try {
const root = contextRoot || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const mk = String(marketKey || "ft").toLowerCase();
const clean = v => String(v || "").trim().toLowerCase();
const byMarket = clean(root?.[side]?.dataSourceByMarket?.[mk]), metaSource = clean(g_fetchMeta?.[side]?.[mk]?.source);
return byMarket || (metaSource !== "manual" ? metaSource : "") || clean(root?.[side]?.dataSource) || metaSource || "manual";
} catch (_eSource) {
return "manual";
}
}
const BB_FETCHED_PROVIDERS = new Set([ "espn", "sportradar", "euroleague", "korea_kbl" ]);
function isFetchedAuthoritative(side, contextRoot = null, marketKey = "ft") {
const source = getResolvedInputSource(side, contextRoot, marketKey);
return BB_FETCHED_PROVIDERS.has(source);
}
function setTeamInputIntegrityTag(side, stats) {
try {
try {
if (typeof bbRefreshHomeVenueReadouts === "function") bbRefreshHomeVenueReadouts();
} catch (_eHvrTag) {}
if (side !== "A" && side !== "B") return;
const id = side === "A" ? "aIntegrityTag" : "bIntegrityTag";
const el = document.getElementById(id);
if (!el) return;
const q = stats?.inputIntegrity || null;
const count = Math.max(0, Math.min(5, Math.floor(Number(q?.completeOverall) || 0)));
if (q?.ok && count >= 5) {
el.style.display = "inline";
el.style.color = "#2f8f4a";
el.textContent = "· " + count + "/5 aligned";
} else if (q && count > 0) {
el.style.display = "inline";
el.style.color = "#d98a00";
el.textContent = "· " + count + "/5 aligned";
} else {
el.style.display = "none";
}
} catch (_eTag) {}
}
function getOverallSeries(side, limit, contextData = null, manualOverride = null) {
const fieldId = side === "A" ? "aFTScored" : "bFTScored";
const root = contextData || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const ctx = root?.[side]?.overall || null;
if (isFetchedAuthoritative(side, root) && ctx) {
const raw = ctx.ftScored5;
const dates = ctx.ftScoredDates5;
if (Array.isArray(raw) && raw.length && Array.isArray(dates) && dates.length === raw.length) {
const values = raw.slice(0, 5), dateValues = dates.slice(0, 5), tags = bbTagsForSeries(ctx, values, dateValues, "ft");
const selected = bbP3SelectValidatedHistory(values, dateValues, tags, root, 5, "ft", bbP3ResolveTeamId(root, side), bbP3ResolveCompetitionId(root, side));
if (selected.length) return selected;
}
const ledger = typeof bbP3SelectCanonicalLedgerSeries === "function" ? bbP3SelectCanonicalLedgerSeries(side, ctx, root, "ft", "scored", 10) : [];
if (ledger.length) return ledger;
if (typeof engineDebug === "function") engineDebug("P3 overall history refused: L5 canonical history unavailable or identity/cutoff mismatch", {
side: side,
raw: Array.isArray(raw) ? raw.length : 0,
dates: Array.isArray(dates) ? dates.length : 0,
teamId: bbP3ResolveTeamId(root, side),
competitionId: bbP3ResolveCompetitionId(root, side)
});
return [];
}
const manualRaw = Array.isArray(manualOverride) ? manualOverride : readLooseSeries(fieldId);
return manualRaw.filter(v => bbStrictFinite(v) && Number(v) >= 0).slice(0, BB_LIVE_FORM_WINDOW).map(Number);
}
