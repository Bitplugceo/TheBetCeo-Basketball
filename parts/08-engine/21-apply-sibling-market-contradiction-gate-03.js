/* PART of index.html. */
function applyTeamMarginConsistencyGate(picks, rawMarketInputs) {
if (!Array.isArray(picks) || !picks.length) return picks;
const raw = rawMarketInputs || {};
const mult = Number(BB_PROTECTED_EDGE_POLICY && BB_PROTECTED_EDGE_POLICY.maxSplitDisagreementMultiple);
if (!Number.isFinite(mult) || mult <= 0) return picks;
const rowOf = key => picks.find(x => x && x.marketKey === key);
const lineOf = key => {
const meta = typeof parseMarketRangeMeta === "function" ? parseMarketRangeMeta(raw[key] || "") : null;
if (meta && !meta.isRange && !meta.invalid && Number.isFinite(meta.mid)) return meta.mid;
const r = rowOf(key);
return r && bbStrictFinite(r.line) ? Number(r.line) : NaN;
};
const projOf = key => {
const r = rowOf(key);
return r && bbStrictFinite(r.proj) ? Number(r.proj) : NaN;
};
const sideOf = r => {
const t = String(r && r.pick || "").toUpperCase();
return t.indexOf("OVER") === 0 ? 1 : t.indexOf("UNDER") === 0 ? -1 : 0;
};
[ [ "team_a", "team_b" ], [ "h1_team_a", "h1_team_b" ] ].forEach(pair => {
const kA = pair[0], kB = pair[1];
const rA = rowOf(kA), rB = rowOf(kB);
if (!rA || !rB) return;
const pA = projOf(kA), pB = projOf(kB), lA = lineOf(kA), lB = lineOf(kB);
if (![ pA, pB, lA, lB ].every(Number.isFinite)) return;
const D = pA - pB - (lA - lB);
const league = rA.league || rB.league || "";
const base = Number(getLeagueEdgePointThreshold(league, kA));
if (!Number.isFinite(base) || base <= 0) return;
const limit = mult * base;
if (Math.abs(D) <= limit) return;
const totalPart = (pA - lA + (pB - lB)) / 2;
[ [ rA, 1 ], [ rB, -1 ] ].forEach(it => {
const r = it[0], sign = it[1];
const sd = sideOf(r);
if (!sd) return;
const splitPart = sign * D / 2;
const splitSupport = sd * splitPart;
const totalSupport = sd * totalPart;
if (!(splitSupport > 0) || !(splitSupport > totalSupport)) return;
const note = "MARGIN CHECK: engine margin " + (pA - pB).toFixed(1) + " vs book " + (lA - lB).toFixed(1) + " (gap " + Math.abs(D).toFixed(1) + " > " + limit.toFixed(1) + "); this pick leans on beating the book's split, not on the total";
const _root = typeof AppState !== "undefined" ? AppState.context && AppState.context.data : null;
const _compId = typeof bbModelCompetitionId === "function" ? bbModelCompetitionId(_root) : "";
const candidate = {
league: String(league || "unknown"),
competitionId: String(_compId || ""),
marketKey: String(r.marketKey || ""),
side: sd > 0 ? "OVER" : "UNDER",
pA: pA,
pB: pB,
lA: lA,
lB: lB,
engineMargin: pA - pB,
bookMargin: lA - lB,
gap: Math.abs(D),
limit: limit,
gapRatio: limit > 0 ? Math.abs(D) / limit : null,
totalPart: totalPart,
splitPart: splitPart,
splitSupport: splitSupport,
totalSupport: totalSupport,
baseThreshold: base,
maxSplitDisagreementMultiple: mult
};
r.marginCheckMeta = Object.assign({}, candidate, {
wouldBlock: false,
decision: "INFO_ONLY",
note: note + "; informational only — does not block the pick"
});
});
});
return picks;
}
function bbMergeT6IntoIntegrity(picks) {
if (!Array.isArray(picks)) return picks;
picks.forEach(p => {
try {
if (!p || !Array.isArray(p.crossMarketSignals) || !p.crossMarketSignals.length) return;
const sigs = p.crossMarketSignals;
const txt = String(p.pick && p.pick !== "NO PLAY" && p.pick !== "NaN" && p.pick !== "—" ? p.pick : p.blockedPick || p.pick || "").toUpperCase();
const side = txt.startsWith("UNDER") ? "UNDER" : txt.startsWith("OVER") ? "OVER" : txt === "HOME" || txt === "AWAY" ? txt : "";
const mi = p.marketIntegrity || {
status: "CLEAR",
side: side,
signals: [],
baitAligned: false
};
mi.signals = (mi.signals || []).concat(sigs.filter(x => !(mi.signals || []).some(y => y.id === "T6" && y.note === x.note)));
const hasBlock = sigs.some(x => x.level === "BLOCK");
if (hasBlock) mi.status = "BLOCK"; else if (mi.status === "CLEAR") mi.status = "WARNING";
p.marketIntegrity = mi;
if (hasBlock && p.pick && p.pick !== "NO PLAY" && p.pick !== "—" && p.pick !== "NaN") {
p.blockedPick = p.pick;
forcePickNoPlayWithNote(p, "TRAP BLOCK: " + sigs.filter(x => x.level === "BLOCK").map(x => x.note).join("; "));
}
} catch (_e) {}
});
return picks;
}
