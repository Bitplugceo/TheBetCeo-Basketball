/* PART of index.html. Inside , piece 4 of 15. */
function apCompleteBook(c) {
var b = c && c.book;
return !!(b && b.eventId && b.marketId && (b.specifier || MoreMarkets.noLine(c.marketKey)) && b.outcomeId);
}
function leagueOptions() {
var sel = $("leagueSelect");
if (!sel) return [];
var out = [];
Array.prototype.forEach.call(sel.options, function(o) {
if (!o.value || o.value === "unknown") return;
if (typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(o.value, o.textContent)) return;
out.push({ v: o.value, t: String(o.textContent || o.value).trim() });
});
return out;
}
var BB_SPORTY_DISTINCT = {
women: "women",
womens: "women",
w: "women",
ncaaw: "women",
"g league": "gleague",
gleague: "gleague",
summer: "summer",
preseason: "preseason",
pre: "preseason",
u18: "u18",
u19: "u19",
u20: "u20",
u21: "u21",
u23: "u23",
cup: "cup",
playoffs: "playoffs",
qualifiers: "qualifiers"
};
function spDistinct(s) {
var out = {}, pad = " " + s + " ";
Object.keys(BB_SPORTY_DISTINCT).forEach(function(k) {
if (pad.indexOf(" " + k + " ") >= 0) out[BB_SPORTY_DISTINCT[k]] = 1;
});
return Object.keys(out).sort().join("|");
}
function spWordContains(a, b) {
return b.length >= 3 && (" " + a + " ").indexOf(" " + b + " ") >= 0;
}
