/* PART of index.html. */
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
