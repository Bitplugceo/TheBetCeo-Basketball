/* PART of index.html. Inside installBBOmega, piece 2 of 19. */
function histEventRow(ev) {
const get = k => ev.markets && ev.markets[k] ? Number(ev.markets[k].value) : null;
let scoreA = get("team_a"), scoreB = get("team_b"), scoreSource = "verified-team-totals";
const total = get("ft"), signedMarginA = get("winner");
if ((!histValidScore(scoreA) || !histValidScore(scoreB)) && histValidTotal(total) && histValidMargin(signedMarginA)) {
const x = (total + signedMarginA) / 2, y = (total - signedMarginA) / 2;
if (histValidScore(x) && histValidScore(y)) {
scoreA = x;
scoreB = y;
scoreSource = "verified-total-plus-team-A-margin";
}
}
if (!histValidScore(scoreA) || !histValidScore(scoreB)) return {
row: null,
reason: "NO_VERIFIED_TEAM_SCORE_PAIR"
};
if (histValidTotal(total) && histValidMargin(signedMarginA)) {
const x = (total + signedMarginA) / 2, y = (total - signedMarginA) / 2;
if (histValidScore(x) && histValidScore(y) && (Math.abs(x - scoreA) > .01 || Math.abs(y - scoreB) > .01)) return {
row: null,
reason: "FT_SCORE_RECONCILIATION_CONFLICT"
};
}
const teamAName = String(ev.teamA || "").trim(), teamBName = String(ev.teamB || "").trim();
const a = histNorm(teamAName), b = histNorm(teamBName);
if (!a || !b || a === b) return {
row: null,
reason: "TEAM_IDENTITY_CONFLICT"
};
let roleA = ev.roleA === "home" || ev.roleA === "away" ? ev.roleA : "";
const fm = ev.fixtureMeta || {};
if (!roleA) {
const home = histNorm(fm.homeTeam || fm.homeTeamName || fm.home && (fm.home.name || fm.home.displayName) || "");
const away = histNorm(fm.awayTeam || fm.awayTeamName || fm.away && (fm.away.name || fm.away.displayName) || "");
if (home && away && home !== away) roleA = a === home && b === away ? "home" : a === away && b === home ? "away" : "";
}
const teamAId = "learner:" + a.replace(/[^a-z0-9]+/g, "_");
const teamBId = "learner:" + b.replace(/[^a-z0-9]+/g, "_");
const homeKnown = !!roleA, homeIsA = roleA === "home";
const homeId = homeKnown ? homeIsA ? teamAId : teamBId : teamAId;
const awayId = homeKnown ? homeIsA ? teamBId : teamAId : teamBId;
const orient = (x, y) => x == null || y == null ? {
h: null,
a: null
} : {
h: homeKnown ? homeIsA ? x : y : x,
a: homeKnown ? homeIsA ? y : x : y
};
const validPair = (k1, k2) => histValidScore(get(k1)) && histValidScore(get(k2)) ? orient(get(k1), get(k2)) : {
h: null,
a: null
};
const emptyPair = () => ({
h: null,
a: null
});
let h1 = validPair("h1_team_a", "h1_team_b"), h2 = emptyPair();
const expectedH = homeKnown ? homeIsA ? scoreA : scoreB : scoreA, expectedA = homeKnown ? homeIsA ? scoreB : scoreA : scoreB;
if (h1.h != null && (h1.h > expectedH || h1.a > expectedA)) h1 = emptyPair();
const q = [ validPair("q1_team_a", "q1_team_b"), emptyPair(), emptyPair(), emptyPair() ];
if (q[0].h != null && (q[0].h > expectedH || q[0].a > expectedA)) q[0] = emptyPair();
let rp = null;
try {
const r = typeof getLeagueRegulationPeriods === "function" ? Number(getLeagueRegulationPeriods(ev.league)) : NaN;
if (r === 2 || r === 4) rp = r;
} catch (_e) {}
const lists = ev.finalPeriods;
if (rp && histListsOk(lists) && lists.a.length >= rp) {
const part = idx => orient(idx.reduce((s, i) => s + Number(lists.a[i]), 0), idx.reduce((s, i) => s + Number(lists.b[i]), 0));
if (h1.h == null) h1 = part(rp === 4 ? [ 0, 1 ] : [ 0 ]);
h2 = part(rp === 4 ? [ 2, 3 ] : [ 1 ]);
if (rp === 4) q.forEach((x, i) => { if (x.h == null) q[i] = part([ i ]); });
}
const h = expectedH, aw = expectedA;
const c = ev.competition || {};
const h1A = h1.h == null ? null : homeKnown ? homeIsA ? h1.h : h1.a : h1.h, h1B = h1.h == null ? null : homeKnown ? homeIsA ? h1.a : h1.h : h1.a;
const h2A = h2.h == null ? null : homeKnown ? homeIsA ? h2.h : h2.a : h2.h, h2B = h2.h == null ? null : homeKnown ? homeIsA ? h2.a : h2.h : h2.a;
const qA = q.map(x => x.h == null ? null : homeKnown ? homeIsA ? x.h : x.a : x.h), qB = q.map(x => x.h == null ? null : homeKnown ? homeIsA ? x.a : x.h : x.a);
const fp = ev.finalPeriods, need = rp || 0, periodsOk = !!(need && histListsOk(fp) && fp.a.length >= need);
if (!periodsOk) return { row: null, reason: "NO_PERIOD_SCORES" };
const aIsHome = !homeKnown || homeIsA, sumOf = x => x.reduce((s, v) => s + Number(v), 0);
if (sumOf(fp.a) !== scoreA || sumOf(fp.b) !== scoreB) return { row: null, reason: "PERIODS_DO_NOT_ADD_UP" };
