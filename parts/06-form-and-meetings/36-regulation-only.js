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
return xs.length === 5 && xs.every(x => validScoreValue(x, id));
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
