/* PART of index.html. */
function bbMatchupProfiles(rows) {
const fin = v => bbStrictFinite(v);
const wilson = (w, n, z) => {
if (!n) return [ 0, 1 ];
const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), sd = z * Math.sqrt(Math.max(0, p * (1 - p) / n + z * z / (4 * n * n)));
return [ Math.max(0, (c - sd) / d), Math.min(1, (c + sd) / d) ];
};
const out = {
summary: null,
findings: []
};
const list = Array.isArray(rows) ? rows : [];
const buckets = {};
let totalRows = 0, errSum = 0, errN = 0;
list.forEach(r => {
const m = r && r.m ? r.m : null;
if (!r || !m) return;
const res = String(m.result || "").toUpperCase();
if (res !== "WIN" && res !== "LOSS") return;
const a = String(r.teamA || "").trim(), c = String(r.teamB || "").trim();
if (!a || !c) return;
const mk = String(r.mk || "").toLowerCase();
const side = String(m.side || "?").toUpperCase();
const own = /team_a$/.test(mk) || /^TEAM A/.test(side) ? a : /team_b$/.test(mk) || /^TEAM B/.test(side) ? c : "";
const lg = String(r.league || "?").toLowerCase(), _roleA = String(r.roleA || "").toLowerCase(), _known = _roleA === "home" || _roleA === "away";
const _pair = _roleA === "home" ? [ a, c ] : _roleA === "away" ? [ c, a ] : [ a, c ].sort((x, y) => x.toLowerCase() < y.toLowerCase() ? -1 : 1);
const key = _pair.map(t => t.toLowerCase()).join("::") + "|" + lg + (_known ? "" : "?") + "|" + mk.replace(/_[ab]$/, "") + "|" + (/^TEAM [AB]/.test(side) ? "" : side) + "|" + own.toLowerCase();
const b = buckets[key] = buckets[key] || {
key: key,
league: lg,
market: mk.replace(/_[ab]$/, ""),
side: own && !/^(OVER|UNDER)/.test(side) ? own : own ? own + " " + side : side,
n: 0,
wins: 0,
errSum: 0,
edgeSum: 0
};
b.n++;
totalRows++;
if (res === "WIN") b.wins++;
if (fin(r.p0) && fin(r.actual)) {
b.errSum += Number(r.actual) - Number(r.p0);
errN++;
errSum += Number(r.actual) - Number(r.p0);
}
if (fin(r.p0) && fin(r.line)) b.edgeSum += Math.abs(Number(r.p0) - Number(r.line));
});
if (!totalRows) return out;
const entries = Object.keys(buckets).map(k => {
const b = buckets[k];
const [low, high] = wilson(b.wins, b.n, 1.645);
return {
key: b.key,
league: b.league,
market: b.market,
side: b.side,
n: b.n,
wins: b.wins,
winRate: +(b.wins / b.n).toFixed(4),
low: +low.toFixed(4),
high: +high.toFixed(4),
meanErr: b.n ? +(b.errSum / b.n).toFixed(2) : null,
avgEdge: b.n ? +(b.edgeSum / b.n).toFixed(2) : null
};
}).sort((x, y) => y.n - x.n);
out.summary = {
at: (new Date).toISOString(),
totalRows: totalRows,
totalMatchups: entries.length,
meanErr: errN ? +(errSum / errN).toFixed(3) : null,
buckets: entries.slice(0, 20),
weak: entries.filter(e => e.n >= 8 && e.high < .45).slice(0, 5),
strong: entries.filter(e => e.n >= 8 && e.low > .55).slice(0, 5),
skewed: entries.filter(e => e.n >= 8 && e.meanErr != null && Math.abs(e.meanErr) >= 4).slice(0, 5)
};
out.summary.weak.forEach(e => {
out.findings.push({
sev: e.n >= 12 && e.high < .38 ? "MED" : "INFO",
id: "matchup-weak-" + e.key,
title: "Matchup profile: picks in " + e.key.split("|")[0].replace("::", " vs ").toUpperCase() + " win only " + Math.round(e.winRate * 100) + "% (" + e.wins + "/" + e.n + ", " + e.market + " " + e.side + ")",
detail: "90% Wilson upper bound is " + Math.round(e.high * 100) + "% — even optimistically this matchup underperforms a fair line. Descriptive profile only — no veto or gate is applied.",
fix: ""
});
});
out.summary.skewed.slice(0, 2).forEach(e => {
out.findings.push({
sev: "INFO",
id: "matchup-skew-" + e.key,
title: "Matchup skew: " + e.key.split("|")[0].replace("::", " vs ").toUpperCase() + " (" + e.market + " " + e.side + ") actuals average " + (e.meanErr > 0 ? "+" : "") + e.meanErr + " pts vs projection",
detail: "Across " + e.n + " settled rows (played + blocked counterfactuals). Descriptive profile only — projections are not adjusted from this finding.",
fix: ""
});
});
out.findings = out.findings.slice(0, 3);
return out;
}
function bbEdgeMining(rows) {
const fin = v => bbStrictFinite(v);
const wilson = (w, n, z) => {
if (!n) return [ 0, 1 ];
const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), sd = z * Math.sqrt(Math.max(0, p * (1 - p) / n + z * z / (4 * n * n)));
return [ Math.max(0, (c - sd) / d), Math.min(1, (c + sd) / d) ];
};
const bandOf = line => {
if (!fin(line)) return "";
const L = Math.abs(Number(line));
return String(L < 20 ? Math.round(L) : Math.round(L / 5) * 5);
};
const venueOf = (side, roleA, mk) => {
const sd = String(side || "").toUpperCase();
const ra = String(roleA || "").toLowerCase();
if (sd === "HOME" || sd === "AWAY") return sd.toLowerCase();
if (sd === "TEAM A") return ra === "home" ? "home" : ra === "away" ? "away" : "";
if (sd === "TEAM B") return ra === "home" ? "away" : ra === "away" ? "home" : "";
if (!/team_[ab]$/.test(mk)) return "all venues";
const atHome = /team_a$/.test(mk) ? ra === "home" : ra === "away";
return ra === "home" || ra === "away" ? atHome ? "home-venue" : "away-venue" : "";
};
const out = {
summary: null,
findings: []
};
const list = Array.isArray(rows) ? rows : [];
const buckets = {};
let totalRows = 0;
list.forEach(r => {
const m = r && r.m ? r.m : null;
if (!r || !m) return;
const res = String(m.result || "").toUpperCase();
if (res !== "WIN" && res !== "LOSS") return;
if (!fin(r.line) || !fin(r.actual)) return;
const mk = String(r.mk || "").toLowerCase();
const side = String(m.side || "?").toUpperCase();
const lg = String(r.league || "?").toLowerCase();
const venue = venueOf(side, r.roleA, mk) || "unknown";
const band = bandOf(r.line) || "unknown";
const key = lg + "|" + mk + "|" + side + "|" + band + "|" + venue;
const b = buckets[key] = buckets[key] || {
key: key,
league: lg,
market: mk,
side: side,
band: band,
venue: venue,
n: 0,
wins: 0,
errSum: 0,
edgeSum: 0
};
b.n++;
totalRows++;
if (res === "WIN") b.wins++;
if (fin(r.p0) && fin(r.actual)) b.errSum += Number(r.actual) - Number(r.p0);
if (fin(m.edge)) {
b.edgeSum += Number(m.edge);
b.edgeN = (b.edgeN || 0) + 1;
}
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
band: b.band,
venue: b.venue,
n: b.n,
wins: b.wins,
winRate: +(b.wins / b.n).toFixed(4),
low: +low.toFixed(4),
high: +high.toFixed(4),
meanErr: b.n ? +(b.errSum / b.n).toFixed(2) : null,
avgEdge: b.edgeN ? +(b.edgeSum / b.edgeN).toFixed(2) : null
};
}).sort((x, y) => y.n - x.n);
out.summary = {
at: (new Date).toISOString(),
totalRows: totalRows,
totalSegments: entries.length,
minSegment: MIN_N,
segments: entries.slice(0, 20),
losing: entries.filter(e => e.n >= MIN_N && e.high < .45).slice(0, 8),
winning: entries.filter(e => e.n >= MIN_N && e.low > .55).slice(0, 8)
};
out.summary.losing.forEach(e => {
out.findings.push({
sev: e.n >= 20 && e.high < .38 ? "MED" : "INFO",
id: "edge-losing-" + e.key,
title: "Edge mining: " + e.league.toUpperCase() + " " + e.market + " " + e.side + " at line band " + e.band + " (" + e.venue + ") wins only " + Math.round(e.winRate * 100) + "% (" + e.wins + "/" + e.n + ")",
detail: "90% Wilson upper bound is " + Math.round(e.high * 100) + "% — even optimistically this segment does worse than a fair line" + (e.meanErr != null ? ", actuals average " + (e.meanErr > 0 ? "+" : "") + e.meanErr + " pts vs projection" : "") + ". Descriptive proposal only — no gate, threshold or pick change is applied from this finding.",
fix: ""
});
});
out.summary.winning.forEach(e => {
out.findings.push({
sev: e.n >= 20 && e.low > .62 ? "MED" : "INFO",
id: "edge-winning-" + e.key,
title: "Edge mining: " + e.league.toUpperCase() + " " + e.market + " " + e.side + " at line band " + e.band + " (" + e.venue + ") wins " + Math.round(e.winRate * 100) + "% (" + e.wins + "/" + e.n + ")",
detail: "90% Wilson lower bound is " + Math.round(e.low * 100) + "% — even pessimistically this segment outperforms a fair line" + (e.meanErr != null ? ", actuals average " + (e.meanErr > 0 ? "+" : "") + e.meanErr + " pts vs projection" : "") + ". Descriptive proposal only — no gate, threshold or pick change is applied from this finding.",
fix: ""
});
});
out.findings = out.findings.slice(0, 3);
return out;
}
