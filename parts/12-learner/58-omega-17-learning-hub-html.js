/* PART of index.html. Inside installBBOmega, piece 17 of 19. */
function rejectedLab() {
const all = allRowsRaw();
const sig = all.length + "|" + (S.lab.lastRunAt || 0) + "|" + all.filter(r => r && r.m && r.m.result).length + "|" + all.reduce((t, r) => Math.max(t, Date.parse(r && r.m && r.m.settledAt || "") || 0), 0) + "|" + cyrb53(JSON.stringify(all.map(({b, m}) => [ b.eventKey, b.eventDateMs, b.capturedAtMs, b.eventDateVerified, b.eventIdVerified, b.eventIdentityVerified, b.homeAwayReversedWarning, histCompetition(b).id, b.league, m.marketKey, m.gateClass, m.side, m.line, m.actualValue, m.result, m.settledAt ])));
if (_rejCache.sig === sig && _rejCache.out) return _rejCache.out;
const CLS = [ "THRESHOLD_BLOCK", "AUTO_PAUSE", "MARGIN_BLOCK", "FORM_H2H_BLOCK", "GRADE_BLOCK", "OTHER_NO_PLAY", "SAFETY_OR_DATA_BLOCK" ];
const MIN = 120, seen = {};
all.forEach(({m: m}) => {
const k = String(m && m.gateClass || "UNCLASSIFIED");
seen[k] = (seen[k] || 0) + 1;
});
const valid = all.filter(({b: b, m: m}) => String(m.marketKey || "").toLowerCase() !== "w_ou" && CLS.includes(String(m.gateClass)) && (m.side === "OVER" || m.side === "UNDER") && fin(m.line) && Number(m.line) > 0 && fin(m.actualValue) && fin(b.eventDateMs) && fin(b.capturedAtMs) && b.capturedAtMs < b.eventDateMs && b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified === true && !b.homeAwayReversedWarning && !!histCompetition(b).id && m.settledAt && Number.isFinite(Date.parse(m.settledAt)) && /^(WIN|LOSS|PUSH)$/i.test(String(m.result || "")));
const latest = latestPerEventMarket(valid);
const graded = latest.map(({b: b, m: m}) => ({
t: b.eventDateMs,
cls: String(m.gateClass),
mk: String(m.marketKey || "").toLowerCase(),
side: String(m.side).toUpperCase(),
competitionId: String(histCompetition(b).id),
league: factLeague(b.league),
res: gradeSide(m.side, m.line, m.actualValue),
eventKey: b.eventKey
})).filter(x => [ "WIN", "LOSS", "PUSH" ].includes(x.res)).sort((a, b) => a.t - b.t);
const stat = list => {
let w = 0, l = 0, p = 0;
list.forEach(x => {
if (x.res === "WIN") w++; else if (x.res === "LOSS") l++; else p++;
});
const n = w + l, wl = wilson(w, n, 1.96);
return {
n: n,
w: w,
l: l,
p: p,
hit: n ? w / n : null,
low: n ? wl[0] : null
};
};
const pocketsByKey = new Map;
graded.forEach(x => {
const key = [ x.league, x.competitionId, x.mk, x.cls ].join("|");
if (!pocketsByKey.has(key)) pocketsByKey.set(key, []);
pocketsByKey.get(key).push(x);
});
const pockets = Array.from(pocketsByKey.entries()).map(([key, list]) => ({
key: key,
s: stat(list)
})).filter(x => x.s.n >= 30 && x.s.low != null).sort((a, b) => b.s.low - a.s.low).slice(0, 12);
const rows = CLS.map(c => {
const list = graded.filter(x => x.cls === c), all_ = stat(list);
return {
cls: c,
total: seen[c] || 0,
all: all_,
status: all_.n >= MIN ? "REVIEW ONLY" : "GATHERING",
note: all_.n >= MIN ? "Descriptive only. Outcomes are separated by market and exact competition; rejected outcomes cannot by themselves promote a blocked prediction. Automatic promotion requires a verified pregame replay and independent chronological holdout." : all_.n + " of " + MIN + " graded, verified rejected events needed for descriptive review."
};
});
const rejectedRows = all.filter(({m}) => String(m && m.gateClass || "") !== "PLAY");
const isUnverified = ({b, m}) => !CLS.includes(String(m.gateClass)) || !fin(b.eventDateMs) || !fin(b.capturedAtMs) || !(b.capturedAtMs < b.eventDateMs) || !b.eventDateVerified || !b.eventIdVerified || b.eventIdentityVerified !== true || b.homeAwayReversedWarning || !histCompetition(b).id || !m.settledAt || !Number.isFinite(Date.parse(m.settledAt)) || !/^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""));
const unverified = rejectedRows.filter(isUnverified).length;
const ungradable = rejectedRows.filter(r => !isUnverified(r) && (String(r.m.marketKey || "").toLowerCase() === "w_ou" || !(r.m.side === "OVER" || r.m.side === "UNDER") || !fin(r.m.line) || Number(r.m.line) <= 0 || !fin(r.m.actualValue))).length;
const out = {
at: nowMs(),
gradedRows: graded.length,
unverifiedRows: unverified,
ungradableRows: ungradable,
duplicateRows: valid.length - latest.length,
rows: rows,
pockets: pockets,
min: MIN,
note: "Graded from the line and the final score only."
};
_rejCache = {
sig: sig,
out: out
};
return out;
}
