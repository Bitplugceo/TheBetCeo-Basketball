/* PART of index.html. */
function bbH2HFinalEvaluate(p) {
var mk = String(p.marketKey || "").toLowerCase().trim();
var res = {
rule: "SCALED_SAME_MARKET_H2H_FINAL_GATE",
market: mk,
status: "NOT_APPLICABLE",
vetoApplied: false
};
var isTotal = BB_H2H_FINAL_TOTAL_MARKETS.indexOf(mk) >= 0, isMargin = BB_H2H_FINAL_MARGIN_MARKETS.indexOf(mk) >= 0, isWou = mk === "w_ou";
if (!isTotal && !isMargin && !isWou) {
res.reason = "NO_H2H_SERIES_FOR_THIS_MARKET";
return res;
}
var txt = String(p.pick || p.displayPick || ""), dm = /\b(OVER|UNDER)\b/i.exec(txt), dir = dm ? dm[1].toUpperCase() : "";
if (isWou && !dir && p.wouDir) dir = String(p.wouDir).toUpperCase();
var team = isMargin || isWou ? bbH2HFinalPickTeam(p) : "";
var lineSrc = bbStrictFinite(p.displayLineUsed) ? p.displayLineUsed : p.line, line = Number(lineSrc);
if (isTotal || isWou) {
if (!dir || !(Number.isFinite(line) && line > 0)) {
res.status = "SUPPORT_ONLY";
res.reason = "PICK_DIRECTION_OR_LINE_UNAVAILABLE_FOR_H2H_CHECK";
return res;
}
}
if (isMargin || isWou) {
if (!team) {
res.status = "SUPPORT_ONLY";
res.reason = "PICK_SIDE_UNAVAILABLE_FOR_H2H_CHECK";
return res;
}
}
if (isMargin && mk !== "handicap") line = 0;
var S = bbH2HFinalObservations(mk, isMargin || isWou, isTotal || isWou), obs = S.obs.slice(0, BB_H2H_FINAL.window);
res.direction = dir || null;
res.team = team || null;
res.line = line;
res.inWindow = S.inWindow;
res.skipped = S.skipped;
res.source = S.source;
res.used = obs.length;
if (bbLast5H2HGap()) {
res.status = "GAP";
res.vetoApplied = true;
res.reason = "H2H_PROVIDER_INCOMPLETE";
return res;
}
if (obs.length < BB_H2H_FINAL.minMeetings) {
res.status = "NOT_APPLICABLE";
res.required = null;
res.vetoApplied = false;
res.reason = "FEWER_THAN_2_VALID_SAME_MARKET_MEETINGS_H2H_NOT_APPLIED";
return res;
}
var hits = 0, pushes = 0, decided = 0, detail = [];
obs.forEach(function(o) {
var hit = false, push = false;
if (isTotal) {
if (o.value === line) push = true; else hit = dir === "OVER" ? o.value > line : o.value < line;
} else if (isMargin) {
var v = o.margin + line;
if (v === 0) push = true; else hit = team === "A" ? v > 0 : v < 0;
} else {
var wl = team === "A" ? o.margin > 0 : o.margin < 0, tl = dir === "OVER" ? o.total > line : o.total < line;
hit = wl && tl;
push = !hit && (o.total === line || o.margin === 0);
}
if (hit) hits++;
if (push) pushes++;
if (!push) decided++;
detail.push({
id: o.id,
value: Number.isFinite(o.value) ? o.value : null,
margin: Number.isFinite(o.margin) ? o.margin : null,
hit: hit,
push: push
});
});
res.hits = hits;
res.pushes = pushes;
res.decided = decided;
res.meetings = detail;
if (decided < 2) {
res.status = "NOT_APPLICABLE";
res.required = null;
res.vetoApplied = false;
res.reason = "FEWER_THAN_2_DECIDED_SAME_MARKET_MEETINGS_H2H_NOT_APPLIED";
return res;
}
res.required = bbLast5H2HRequiredHits(decided);
res.supportShare = hits / decided;
res.vetoApplied = true;
res.status = hits >= res.required ? "PASS" : "FAIL";
res.reason = "VERIFIED_SAME_MARKET_MEETINGS_" + obs.length;
return res;
}
/* the last five games of both teams for a pick of any market */
