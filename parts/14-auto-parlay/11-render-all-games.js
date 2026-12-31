/* PART of index.html. Inside , piece 10 of 15. */
function lineOf(b) {
if (!b) return "NaN";
if (typeof b.line === "number" && isFinite(b.line) || typeof b.line === "string" && b.line.trim() !== "" && isFinite(Number(b.line))) return String(Number(b.line));
var t = String(b.pick || "");
var m = t.match(/-?\d+(?:\.\d+)?/g);
return m && m.length ? m[m.length - 1] : "NaN";
}
function apStoredHasH2HFail(g) {
var stored = [];
if (g && Array.isArray(g.alts)) stored = stored.concat(g.alts);
if (g && g.best) stored.push(g.best);
if (g && g.cal && g.cal.backup) stored.push(g.cal.backup);
if (g && g.backup) stored.push(g.backup);
if (g && g.backupPick) stored.push(g.backupPick);
return stored.some(function(c) {
return bbH2HHides(c);
});
}
/* why the table is empty, in one sentence */
function apNoGamesText(dk) {
var day = S.cfg.day === 1 ? "tomorrow" : "today", n = S.cfg.leagues.length;
if (!n) return "Choose a league. Its ready games stand here at once.";
if (S.run.forgot) return "All predictions are forgotten. Tap Predict to analyse the games again.";
return "No games found " + day + " in " + (n === 1 ? leagueLabel(S.cfg.leagues[0]) : "the " + n + " leagues you chose") + ".";
}
function renderAllGames(dk, c) {
var wrap = $("apAllWrap");
if (!wrap) return;
var all = scopeGames(dk).slice();
if (!all.length) {
ctx.tableSel = [];
wrap.innerHTML = '<div class="apEmpty">' + esc(ctx.running ? "Looking for games…" : apNoGamesText(dk)) + "</div>";
return;
}
function candidates(g) {
var src = [];
function addCandidate(v) {
if (!v) return;
var c = v.c && typeof v.c === "object" ? Object.assign({}, v.c) : v.pick && typeof v === "object" ? Object.assign({}, v) : null;
if (!c) return;
if (!fin(c.win) && fin(v.p)) c.win = Number(v.p);
var normalizedLegacyGrade = bbCanonicalPredictionGrade(c);
c.grade = normalizedLegacyGrade;
if (normalizedLegacyGrade !== "UNRATED") {
c.confidence = normalizedLegacyGrade;
c.confidenceDisplay = normalizedLegacyGrade;
c.confidenceGrade = normalizedLegacyGrade;
} else return;
var pick = String(c.pick || "").trim();
if (!pick || /^NO PLAY$/i.test(pick) || /^LEAN\b/i.test(pick) || !fin(c.win)) return;
if (candidateRejectReason(c, g, {}, Date.now())) return;
var _identR = resolveMarketIdentity(c);
var mkCandidate = _identR.ok ? _identR.key : "other";
if (!mkCandidate || mkCandidate === "other") {
return;
}
c.marketKey = mkCandidate;
c.marketIdentity = {
key: _identR.key,
labelKey: _identR.labelKey,
storedKey: _identR.storedKey,
verified: true
};
var allowed = typeof getAllowedMarketsForLeague === "function" ? getAllowedMarketsForLeague(g.league) : null;
if (allowed && !allowed.has(mkCandidate)) {
return;
}
if (typeof getLeagueMarketEligibility === "function") {
var marketEligibility = getLeagueMarketEligibility(g.league, mkCandidate);
if (!marketEligibility || !marketEligibility.playable) {
return;
}
}
if (bbH2HHides(c)) return;
src.push(c);
}
if (Array.isArray(g.alts)) g.alts.forEach(addCandidate);
addCandidate(g.best);
addCandidate(g.cal && g.cal.backup);
addCandidate(g.best && g.best.backup);
addCandidate(g.backup);
addCandidate(g.backupPick);
var seen = {};
src = src.filter(function(x) {
if (gradeRank(x.grade) < gradeRank(S.cfg.minGrade || "C")) return false;
var k = String(x.marketKey || "") + "|" + String(x.pick || "") + "|" + String(x.line == null ? "" : x.line);
if (seen[k]) return false;
seen[k] = 1;
return true;
});
