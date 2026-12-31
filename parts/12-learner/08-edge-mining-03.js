/* PART of index.html. */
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
