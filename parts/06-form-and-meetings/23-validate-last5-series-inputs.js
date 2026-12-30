/* PART of index.html. */
function last5SeriesFieldIds() {
const ids = [];
[ "a", "b" ].forEach(p => [ "FT", "1H", "2H", "Q1", "Q2", "Q3", "Q4" ].forEach(m => ids.push(p + m + "Scored", p + m + "Allowed")));
ids.push("aFTH2H", "bFTH2H", "a1HH2H", "b1HH2H", "a2HH2H", "b2HH2H");
ids.push.apply(ids, Array.isArray(BB_H2H_Q_IDS) ? BB_H2H_Q_IDS : []);
return Array.from(new Set(ids));
}
const LAST10_MAX_GAMES = 10;
function countLast5Values(raw) {
return String(raw == null ? "" : raw).split(/[,;\s]+/).map(x => x.trim()).filter(x => /^\d+(?:\.\d+)?$/.test(x)).length;
}
function validateLast5SeriesInputs() {
const issues = [], counts = {}, ids = last5SeriesFieldIds();
ids.forEach(function(id) {
const el = document.getElementById(id);
if (!el) return;
const tokens = String(el.value || "").split(/[,;\s]+/).map(x => x.trim()).filter(Boolean);
if (tokens.length > LAST10_MAX_GAMES && el.__bbTyped !== el.value) el.value = tokens.slice(0, LAST10_MAX_GAMES).join(","); else if (tokens.length > LAST10_MAX_GAMES) issues.push(id + " has " + tokens.length + " numbers; only the first " + LAST10_MAX_GAMES + " count.");
const odd = tokens.filter(x => !/^\d+(?:\.\d+)?$/.test(x));
if (odd.length) issues.push(id + ": " + odd.slice(0, 3).join(", ") + " is no score.");
counts[id] = countLast5Values(el.value || "");
});
const pairs = [];
[ "a", "b" ].forEach(p => [ "FT", "1H", "2H", "Q1", "Q2", "Q3", "Q4" ].forEach(m => pairs.push([ p + m + "Scored", p + m + "Allowed" ])));
pairs.push([ "aFTH2H", "bFTH2H" ], [ "a1HH2H", "b1HH2H" ], [ "a2HH2H", "b2HH2H" ]);
for (let q = 1; q <= 4; q++) pairs.push([ "aQ" + q + "H2H", "bQ" + q + "H2H" ]);
pairs.forEach(function(pair) {
const a = document.getElementById(pair[0]), b = document.getElementById(pair[1]);
if (!a || !b) return;
const na = countLast5Values(a.value), nb = countLast5Values(b.value);
if ((na || nb) && na !== nb) issues.push(pair[0] + " and " + pair[1] + " must contain the same number of Last 10 entries.");
});
return issues;
}
function bbNoDataResultsHtml(reason, league) {
const esc = t => String(t).replace(/[&<>"]/g, c => ({
"&": "&amp;",
"<": "&lt;",
">": "&gt;",
'"': "&quot;"
}[c]));
const marketRows = [ [ "FT Total", "ft" ], [ "1H Total", "h1" ], [ "2H Total", "h2" ], [ "FT Handicap", "handicap" ], [ "Winner & Total", "w_ou" ], [ "Team A Total", "team_a" ], [ "Team B Total", "team_b" ], [ "Team A 1H", "h1_team_a" ], [ "Team B 1H", "h1_team_b" ], [ "Q1 Total O/U", "q1" ], [ "Q2 Total O/U", "q2" ], [ "Q3 Total O/U", "q3" ], [ "Q4 Total O/U", "q4" ], [ "Highest Quarter O/U", "hq" ], [ "Lowest Quarter O/U", "lq" ] ];
const allowed = typeof getAllowedMarketsForLeague === "function" ? getAllowedMarketsForLeague(league || "") : new Set(marketRows.map(x => x[1]));
const names = marketRows.filter(x => allowed.has(x[1])).map(x => x[0]);
return "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>" + names.map(n => "<tr><td>" + n + '</td><td>NaN</td><td>NaN</td><td class="conf-none">NaN</td><td class="pred-noplay" title="' + esc(reason) + '">NO PLAY</td></tr>').join("") + '<tr><td colspan="5" style="font-size:11px;color:#d98a00">⚠ ' + esc(reason) + "</td></tr>";
}
function applyLast5SeriesAlert(issues) {
const banner = document.getElementById("last5SeriesAlert");
let list = [];
try {
list = issues || validateLast5SeriesInputs();
} catch (e) {
if (typeof logDebug === "function") logDebug("validateLast5SeriesInputs failed", e);
}
if (!Array.isArray(list)) list = [];
if (list.length) {
document.body.classList.add("bb-last5-alert");
if (banner) {
banner.classList.add("visible");
banner.textContent = "⚠ LAST-10 INPUT CHECK — " + list.length + " paired field issue(s). " + list[0];
}
if (typeof setStatusText === "function") setStatusText("⚠ Last-10 input validation: " + list.length + " paired field issue(s).", "err");
} else {
document.body.classList.remove("bb-last5-alert");
if (banner) {
banner.classList.remove("visible");
banner.textContent = "";
}
if (/^⚠ Last-10 input validation:/.test(String(document.getElementById("fetchStatus")?.textContent || "")) && typeof setStatusText === "function") setStatusText("", "");
}
return list;
}
function bindLast5SeriesGuards() {
if (window.__last5SeriesGuardsBound) return;
window.__last5SeriesGuardsBound = true;
last5SeriesFieldIds().forEach(function(id) {
const el = document.getElementById(id);
if (!el) return;
el.addEventListener("input", function() {
el.__bbTyped = el.value; /* typed by hand: never cut */
applyLast5SeriesAlert();
});
el.addEventListener("change", function() {
applyLast5SeriesAlert();
});
});
}
