/* PART of index.html. */
function bbRenderTeamMemorySection() {
return `<div class="tracker-analytics-card" style="margin-top:10px;">\n    <div class="tracker-analytics-card-head"><div class="tracker-analytics-card-title">Team memory</div></div>\n    <div class="tracker-analytics-card-body"><div class="note">The scores of your finished picks are kept as team memory. The learner uses them when an old prediction was saved without the last games of a team. They change no pick and no result.</div></div>\n  </div>`;
}
function bbVenueReliabilityShrink(n, league, marketKey) {
const count = Number(n);
if (!bbStrictFinite(count) || count <= 0) return 0;
let k = 5;
try {
const raw = typeof getTunableParam === "function" ? getTunableParam("venueReliabilityK", league, marketKey) : null;
const num = raw == null ? NaN : Number(raw);
if (bbStrictFinite(num)) k = Math.min(20, Math.max(2, num));
} catch (_eK) {}
return count / (count + k);
}
function bbHomeCourtSideAdjustment(side, ctxRoot, league, marketKey, scale = 1) {
const _neutral = {
shift: 0,
role: "",
base: 0,
formAdj: 0,
venueN: 0,
applied: false,
source: "inactive"
};
const _sc = bbStrictFinite(scale) && Number(scale) > 0 ? Number(scale) : 1;
const role = typeof getFixtureSideRole === "function" ? getFixtureSideRole(side) : "";
if (role !== "home" && role !== "away") return {
..._neutral,
source: "venue_role_unknown"
};
const _root = ctxRoot && typeof ctxRoot === "object" ? ctxRoot : {};
const _fm = _root.fixtureMeta || _root.fixture || _root.matchMeta || _root.eventMeta || (typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : {}) || {};
const _neutralFlag = _fm.neutralSite === true || _fm.neutral === true || String(_fm.neutralSite).toLowerCase() === "true" || String(_fm.neutral).toLowerCase() === "true";
const _nonNeutralFlag = _fm.neutralSite === false || _fm.neutral === false || String(_fm.neutralSite).toLowerCase() === "false" || String(_fm.neutral).toLowerCase() === "false";
const _venueKnown = !!String(_fm.venueId || _fm.venueName || _fm.venue || _fm.venueCity || "").trim();
if (_neutralFlag) return {
..._neutral,
role: role,
source: "verified_neutral_site"
};
if (!_nonNeutralFlag || !_venueKnown) return {
..._neutral,
role: role,
source: "venue_or_neutral_status_unverified_fail_closed"
};
const basePts = getTunableParam("homeCourtPoints", league, marketKey);
if (!bbStrictFinite(basePts) || Number(basePts) <= 0) return {
..._neutral,
role: role,
source: "disabled"
};
const baseShift = (role === "home" ? 1 : -1) * (Number(basePts) / 2) * _sc;
let formAdj = 0;
let venueN = 0;
let formSource = "no_venue_sample";
const w = getTunableParam("homeCourtFormWeight", league, marketKey);
const cap = getTunableParam("homeCourtFormMaxPoints", league, marketKey);
if (bbStrictFinite(w) && Number(w) > 0 && bbStrictFinite(cap) && Number(cap) > 0) {
const ctx = _root && _root[side] || {};
const pack = ctx.overall || {};
const cutoff = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, _root) : NaN;
const rawRows = bbPickFirstNonEmptyArray(pack.overallGameRows5, pack.gameRows5, pack.overallGameRows);
if (Number.isFinite(cutoff)) {
const rows = rawRows.filter(r => r && bbEventStrictlyBeforeCutoff(r.date || r.eventDate || r.ts || r.startTime, cutoff) && bbStrictFinite(r.myFT) && Number(r.myFT) >= 0 && r.eventId != null).slice(0, 20);
const _allowedIds = new Set(rows.map(r => String(r.eventId)));
const rawVenueRows = bbPickFirstNonEmptyArray(role === "home" ? pack.homeGameRows5 : pack.awayGameRows5, role === "home" ? pack.homeGameRows : pack.awayGameRows, rows.filter(r => role === "home" ? r.isHome === true : r.isHome === false));
const venueRows = rawVenueRows.filter(r => r && r.eventId != null && _allowedIds.has(String(r.eventId)) && bbEventStrictlyBeforeCutoff(r.date || r.eventDate || r.ts || r.startTime, cutoff) && bbStrictFinite(r.myFT) && Number(r.myFT) >= 0);
const venueVals = venueRows.map(r => Number(r.myFT));
const overallVals = rows.map(r => Number(r.myFT));
if (venueVals.length >= 2 && overallVals.length >= 3) {
const venueAvg = venueVals.reduce((a, v) => a + v, 0) / venueVals.length;
const overallAvg = overallVals.reduce((a, v) => a + v, 0) / overallVals.length;
const shrink = bbVenueReliabilityShrink(venueVals.length, league, marketKey);
venueN = venueVals.length;
formAdj = clampNumber((venueAvg - overallAvg) * Number(w) * shrink * _sc, -Number(cap), Number(cap));
formSource = "canonical_venue_split_asof_aligned";
}
} else formSource = "venue_form_skipped_prediction_cutoff_unavailable";
}
return {
shift: baseShift + formAdj,
role: role,
base: baseShift,
formAdj: formAdj,
venueN: venueN,
applied: true,
source: formSource,
venueId: _fm.venueId || null,
neutralSite: false
};
}
