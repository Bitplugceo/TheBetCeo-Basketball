/* PART of index.html. */
const low = wilsonLow(lg.collapses, lg.n, 1.645);
if (low < .2) return;
out.findings.push({
sev: low >= .28 ? "MED" : "INFO",
id: "period-collapse-" + lg.league,
title: "Second-half collapse pattern in " + lg.league + ": " + lg.collapses + " of " + lg.n + " scored games (" + Math.round(lg.collapses / lg.n * 100) + "%) had a first half far heavier than projected",
detail: "A collapse is an event whose actual 1H share of total points beat the projected 1H share by 8 or more percentage points. 90% Wilson lower bound on the collapse rate is " + Math.round(low * 100) + "%. Reverse surges: " + lg.surges + ". Descriptive only — no period model is changed.",
fix: ""
});
});
biasList.slice(0, 2).forEach(o => {
out.findings.push({
sev: o.n >= 40 && Math.abs(o.bias) >= 3 ? "MED" : "INFO",
id: "period-bias-" + o.key,
title: o.key.toUpperCase() + " projections run " + (o.bias > 0 ? "cold" : "hot") + " by " + Math.abs(o.bias) + " pts on average",
detail: "Across " + o.n + " settled lab rows (strict and relaxed provenance), actuals averaged " + (o.bias > 0 ? "+" : "") + o.bias + " pts vs the period projection. Descriptive only — gates and tunables are untouched.",
fix: ""
});
});
return out;
}
