/* PART of index.html. */
function parseGames(id) {
const el = document.getElementById(id);
const raw = el ? el.value.trim() : "";
if (!raw) return null;
const parts = raw.split(/[,;\s]+/).map(x => x.trim()).filter(Boolean);
if (!parts.length) return null;
if (parts.length > 10) return {
err: "maximum 10 values allowed (newest first)"
};
const out = [];
const _tokRe = /^\d+$/;
for (let i = 0; i < parts.length; i++) {
const tok = String(parts[i]).trim();
if (!_tokRe.test(tok)) return {
err: '"' + parts[i] + '" at position ' + (i + 1) + " is not a strict number"
};
const v = Number(tok);
if (!Number.isFinite(v) || !Number.isInteger(v)) return {
err: '"' + parts[i] + '" at position ' + (i + 1) + " is not a whole-number score"
};
if (v < 0) return {
err: "value at position " + (i + 1) + " out of domain (" + v + ")"
};
if (v > 300) return {
err: "value at position " + (i + 1) + " is too high (" + v + ")"
};
out.push(v);
}
return out;
}
function bbModelCompetitionId(root) {
try {
const d = root || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const selectedLeague = String(document.getElementById("leagueSelect")?.value || "");
const leagueKey = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(selectedLeague) : selectedLeague.toLowerCase();
if ((leagueKey === "ncaa" || leagueKey === "ncaaw") && window.__bbResolvedCompetitionId) return String(window.__bbResolvedCompetitionId);
const f = d.fixtureMeta || d.fixture || d.matchMeta || d.eventMeta || {};
const c = f.competition || f.comp || d.competition || d.comp || {};
const id = f.competitionId || f.competitionID || f.competition_id || c.id || c.uid || c.competitionId || d.competitionId || d.competitionID || d.competition_id;
return id == null || String(id).trim() === "" ? "" : String(id).trim();
} catch (_e) {
return "";
}
}
function bbModelSeasonId(root) {
try {
const d = root || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const f = d.fixtureMeta || d.fixture || d.matchMeta || d.eventMeta || {};
const season = f.season || d.season || {};
const value = f.seasonId || f.seasonID || f.season_id || season.id || season.year || d.seasonId || d.seasonID || d.activeSeasonId;
return value == null || String(value).trim() === "" ? "" : String(value).trim();
} catch (_e) {
return "";
}
}
function bbRecencyBlendLambdaFor(league, market) {
try {
const raw = typeof getTunableParam === "function" ? getTunableParam("recencyBlendLambda", league, market) : null;
const num = raw == null ? NaN : Number(raw);
if (bbStrictFinite(num)) return Math.min(.95, Math.max(0, num));
} catch (_eLam) {}
return .8;
}
function bbLastWindowMode(league, market) {
return bbRecencyBlendLambdaFor(league, market) > 0 ? "last5_recency_blend" : "last5_equal_per_game";
}
function bbL5RecencyBlendMean(values, league, market) {
const clean = Array.isArray(values) ? values.filter(v => bbStrictFinite(v)).map(Number) : [];
return window.BBEvidence.recencyBlendMean(clean, bbRecencyBlendLambdaFor(league, market));
}
