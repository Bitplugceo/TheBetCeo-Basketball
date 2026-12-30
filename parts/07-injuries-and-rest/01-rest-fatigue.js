/* PART of index.html. */
/* Design: rest days and quick or slow starts of both teams; saved with every row, so the learner's two studies have something to read. */
function bbRestAndStart() {
return {
restDaysA: (() => {
try {
const sd = typeof AppState !== "undefined" && AppState.context && AppState.context.data ? AppState.context.data.A : null;
return sd && bbStrictFinite(sd.restDays) ? Number(sd.restDays) : null;
} catch (_eRestA) {
return null;
}
})(),
restDaysB: (() => {
try {
const sd = typeof AppState !== "undefined" && AppState.context && AppState.context.data ? AppState.context.data.B : null;
return sd && bbStrictFinite(sd.restDays) ? Number(sd.restDays) : null;
} catch (_eRestB) {
return null;
}
})(),
startFinishA: (() => {
try {
const sd = typeof AppState !== "undefined" && AppState.context && AppState.context.data ? AppState.context.data.A : null;
const rows = sd && sd.overall && Array.isArray(sd.overall.overallGameRows5) ? sd.overall.overallGameRows5 : [];
const valid = rows.filter(r => r && bbStrictFinite(r.myFT) && r.myFT > 0 && bbStrictFinite(r.q1) && bbStrictFinite(r.q4));
if (valid.length < 3) return "unknown";
const ft = valid.reduce((a, r) => a + r.myFT, 0), q1 = valid.reduce((a, r) => a + r.q1, 0), q4 = valid.reduce((a, r) => a + r.q4, 0);
const s1 = q1 / ft, s4 = q4 / ft;
return s1 >= .28 ? "fast-start" : s4 >= .28 ? "strong-finish" : "balanced";
} catch (_eSfA) {
return "unknown";
}
})(),
startFinishB: (() => {
try {
const sd = typeof AppState !== "undefined" && AppState.context && AppState.context.data ? AppState.context.data.B : null;
const rows = sd && sd.overall && Array.isArray(sd.overall.overallGameRows5) ? sd.overall.overallGameRows5 : [];
const valid = rows.filter(r => r && bbStrictFinite(r.myFT) && r.myFT > 0 && bbStrictFinite(r.q1) && bbStrictFinite(r.q4));
if (valid.length < 3) return "unknown";
const ft = valid.reduce((a, r) => a + r.myFT, 0), q1 = valid.reduce((a, r) => a + r.q1, 0), q4 = valid.reduce((a, r) => a + r.q4, 0);
const s1 = q1 / ft, s4 = q4 / ft;
return s1 >= .28 ? "fast-start" : s4 >= .28 ? "strong-finish" : "balanced";
} catch (_eSfB) {
return "unknown";
}
})()
};
}
function bbRestFatigue(rows) {
const fin = v => bbStrictFinite(v);
const wilson = (w, n, z) => {
if (!n) return [ 0, 1 ];
const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), sd = z * Math.sqrt(Math.max(0, p * (1 - p) / n + z * z / (4 * n * n)));
return [ Math.max(0, (c - sd) / d), Math.min(1, (c + sd) / d) ];
};
const sideRest = (row, side, mk, roleA) => {
const m = row.features || row, sd = /team_a$/.test(mk) ? "TEAM A" : /team_b$/.test(mk) ? "TEAM B" : String(side || "").toUpperCase();
const a = fin(m.restDaysA) ? Number(m.restDaysA) : null, b = fin(m.restDaysB) ? Number(m.restDaysB) : null;
const picked = sd === "TEAM A" ? "A" : sd === "TEAM B" ? "B" : roleA !== "home" && roleA !== "away" ? "" : sd === "HOME" ? (roleA === "home" ? "A" : "B") : sd === "AWAY" ? (roleA === "home" ? "B" : "A") : "";
if (picked === "A") return {
rest: a,
opp: b
};
if (picked === "B") return {
rest: b,
opp: a
};
return {
rest: null,
opp: null
};
};
const label = rest => {
if (!fin(rest)) return "unknown";
const r = Number(rest);
if (r === 0) return "back-to-back";
if (r === 1) return "one-day-rest";
if (r <= 3) return "normal-rest";
return "long-rest";
};
const diffBand = (rest, opp) => {
if (!fin(rest) || !fin(opp)) return "unknown";
const d = Number(rest) - Number(opp);
if (d <= -2) return "rest-disadvantaged";
if (d >= 2) return "rest-advantaged";
return "rest-even";
};
const out = {
summary: null,
findings: []
};
const list = Array.isArray(rows) ? rows : [];
const buckets = {};
let totalRows = 0, restRows = 0;
list.forEach(r => {
const m = r && r.m ? r.m : null;
if (!r || !m) return;
const res = String(m.result || "").toUpperCase();
if (res !== "WIN" && res !== "LOSS") return;
if (!fin(r.line) || !fin(r.actual)) return;
totalRows++;
const side = String(m.side || "?").toUpperCase();
const lg = String(r.league || "?").toLowerCase();
const mk = String(r.mk || "").toLowerCase();
const sr = sideRest(m, side, mk, r.roleA);
if (!fin(sr.rest)) return;
restRows++;
const fat = label(sr.rest);
const diff = diffBand(sr.rest, sr.opp);
[ fat, diff ].forEach(segment => {
const key = lg + "|" + mk + "|" + side + "|" + segment;
const b = buckets[key] = buckets[key] || {
key: key,
league: lg,
market: mk,
side: side,
segment: segment,
n: 0,
wins: 0,
errSum: 0
};
b.n++;
if (res === "WIN") b.wins++;
if (fin(r.p0) && fin(r.actual)) b.errSum += Number(r.actual) - Number(r.p0);
});
});
if (!totalRows) return out;
const MIN_N = 10;
const entries = Object.keys(buckets).map(k => {
const b = buckets[k];
const [low, high] = wilson(b.wins, b.n, 1.645);
return {
key: b.key,
league: b.league,
market: b.market,
side: b.side,
segment: b.segment,
n: b.n,
wins: b.wins,
winRate: +(b.wins / b.n).toFixed(4),
low: +low.toFixed(4),
high: +high.toFixed(4),
meanErr: b.n ? +(b.errSum / b.n).toFixed(2) : null
};
}).sort((x, y) => y.n - x.n);
out.summary = {
at: (new Date).toISOString(),
totalRows: totalRows,
rowsWithRest: restRows,
coverage: totalRows ? +(restRows / totalRows).toFixed(4) : 0,
minSegment: MIN_N,
segments: entries.slice(0, 20),
fatiguedUnderperforming: entries.filter(e => e.segment === "back-to-back" && e.n >= MIN_N && e.high < .45).slice(0, 8),
fatiguedOutperforming: entries.filter(e => e.segment === "back-to-back" && e.n >= MIN_N && e.low > .55).slice(0, 8),
disadvantagedUnderperforming: entries.filter(e => e.segment === "rest-disadvantaged" && e.n >= MIN_N && e.high < .45).slice(0, 8),
advantagedOutperforming: entries.filter(e => e.segment === "rest-advantaged" && e.n >= MIN_N && e.low > .55).slice(0, 8)
};
const push = (arr, idPrefix, strong, titleOf, detailOf) => arr.forEach(e => {
out.findings.push({
sev: strong(e) ? "MED" : "INFO",
id: idPrefix + e.key,
title: "Rest fatigue: " + titleOf(e),
detail: detailOf(e) + " Descriptive proposal only — no gate, threshold or pick change is applied from this finding.",
fix: ""
});
});
push(out.summary.fatiguedUnderperforming, "rest-b2b-under-", e => e.n >= 20 && e.high < .38, e => e.league.toUpperCase() + " " + e.market + " " + e.side + " on a back-to-back wins only " + Math.round(e.winRate * 100) + "% (" + e.wins + "/" + e.n + ")", e => "90% Wilson upper bound is " + Math.round(e.high * 100) + "% — even optimistically these rows (played + blocked) on zero rest days price worse than a fair line" + (e.meanErr != null ? ", actuals average " + (e.meanErr > 0 ? "+" : "") + e.meanErr + " pts vs projection" : "") + ".");
push(out.summary.fatiguedOutperforming, "rest-b2b-over-", e => e.n >= 20 && e.low > .62, e => e.league.toUpperCase() + " " + e.market + " " + e.side + " on a back-to-back wins " + Math.round(e.winRate * 100) + "% (" + e.wins + "/" + e.n + ")", e => "90% Wilson lower bound is " + Math.round(e.low * 100) + "% — even pessimistically these rows (played + blocked) outperform a fair line in this segment.");
push(out.summary.disadvantagedUnderperforming, "rest-disadv-under-", e => e.n >= 20 && e.high < .38, e => e.league.toUpperCase() + " " + e.market + " " + e.side + " with 2+ fewer rest days than the opponent wins only " + Math.round(e.winRate * 100) + "% (" + e.wins + "/" + e.n + ")", e => "90% Wilson upper bound is " + Math.round(e.high * 100) + "% — even optimistically this rest-disadvantaged segment prices worse than a fair line" + (e.meanErr != null ? ", actuals average " + (e.meanErr > 0 ? "+" : "") + e.meanErr + " pts vs projection" : "") + ".");
push(out.summary.advantagedOutperforming, "rest-adv-over-", e => e.n >= 20 && e.low > .62, e => e.league.toUpperCase() + " " + e.market + " " + e.side + " with 2+ more rest days than the opponent wins " + Math.round(e.winRate * 100) + "% (" + e.wins + "/" + e.n + ")", e => "90% Wilson lower bound is " + Math.round(e.low * 100) + "% — even pessimistically this rest-advantaged segment outperforms a fair line.");
out.findings = out.findings.slice(0, 3);
return out;
}
