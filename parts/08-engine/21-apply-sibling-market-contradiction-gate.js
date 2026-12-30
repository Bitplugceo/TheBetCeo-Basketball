/* PART of index.html. */
function forcePickNoPlayWithNote(pickRow, noteText) {
if (!pickRow) return pickRow;
pickRow.pick = "NO PLAY";
pickRow.displayPick = "NO PLAY";
pickRow.bufferedPickText = "NO PLAY";
pickRow.predictionText = "NO PLAY";
pickRow.confidence = null;
pickRow.confidenceGrade = null;
pickRow.confidenceDisplay = null;
pickRow.isLock = false;
pickRow.lockRestricted = true;
const reason = String(noteText || pickRow.noPlayReason || pickRow.whyPick || "").trim();
if (reason) {
pickRow.noPlayReason = reason;
pickRow.whyPick = reason;
}
pickRow.note = null;
pickRow.intelligenceNote = null;
pickRow.reconNote = null;
return pickRow;
}
/* Owner's order of 29 December 2026: a range is no reason to refuse a line, however wide it is. The middle of it is the line, and the projection and the needed edge decide. Only what is no number at all stops the market. Team Q1 goes the same way as every other market. */
/* LOCKED NOTE #34: chosen by the owner, see LOCKED-NOTES.md. */
function rangeStateOf(rawMarketInput, marketKey) {
const key = String(marketKey || "").trim().toLowerCase(), meta = parseMarketRangeMeta(rawMarketInput), bad = !!(meta && meta.invalid), use = meta && !bad ? meta : null;
return {
marketKey: key,
rangeMeta: meta,
rangeInput: meta ? meta.raw : null,
rangeLow: use ? use.low : null,
rangeHigh: use ? use.high : null,
rangeMidpoint: use ? use.mid : null,
rangeWidth: use ? use.width : null,
marketInputInvalid: bad,
marketInputInvalidReason: bad ? meta.invalidReason || "Invalid market input" : null
};
}
function buildRangeState(rawMarketInputs) {
const raw = rawMarketInputs || {};
const keys = [ "ft", "winner", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "hq", "lq", "q1", "q2", "q3", "q4", "q1_team_a", "q1_team_b" ];
const state = {};
keys.forEach(key => { state[key] = rangeStateOf(raw[key] || "", key); });
return state;
}
function isMarketInputBad(states, marketKey) {
const state = states && states[String(marketKey || "").toLowerCase()];
return !!(state && state.marketInputInvalid);
}
function applySiblingMarketContradictionGate(picks, rawMarketInputs) {
if (!Array.isArray(picks) || !picks.length) return picks;
const raw = rawMarketInputs || {};
const lineOf = function(key) {
const meta = typeof parseMarketRangeMeta === "function" ? parseMarketRangeMeta(raw[key] || "") : null;
if (meta && !meta.isRange && !meta.invalid && Number.isFinite(meta.mid)) return meta.mid;
const row = picks.find(function(p) {
return p && p.marketKey === key;
});
if (row && Number.isFinite(row.line)) return row.line;
return NaN;
};
const forceKeys = function(keys, note, outlierKey) {
picks.forEach(function(p) {
if (!p || (outlierKey ? p.marketKey !== outlierKey : keys.indexOf(p.marketKey) < 0)) return;
if (p.pick === "NO PLAY" || p.pick === "NaN") {
const prev = String(p.note || "");
if (note && prev.indexOf(note) < 0) {
p.note = prev ? note + " · " + prev : note;
}
bbSetFinalConfidenceGrade(p, null);
return;
}
if (!p.blockedPick) p.blockedPick = p.pick;
forcePickNoPlayWithNote(p, note);
});
};
const pickProjection = key => {
const p = picks.find(x => x && x.marketKey === key);
return bbStrictFinite(p?.proj) ? Number(p.proj) : NaN;
};
const pickVol = key => {
const p = picks.find(x => x && x.marketKey === key);
return bbStrictFinite(p?.volatility) && Number(p.volatility) > 0 ? Number(p.volatility) : NaN;
};
const contradictionThreshold = keys => {
const vols = keys.map(pickVol);
if (vols.every(Number.isFinite)) return Math.max(3, .6 * Math.sqrt(vols.reduce((a, v) => a + v * v, 0)));
const errors = keys.map(k => {
const p = picks.find(x => x && x.marketKey === k);
return bbStrictFinite(p?.edge) ? Number(p.edge) : NaN;
}).filter(Number.isFinite);
const mean = errors.length ? errors.reduce((a, b) => a + b, 0) / errors.length : 0;
const variance = errors.length > 1 ? errors.reduce((a, b) => a + (b - mean) * (b - mean), 0) / (errors.length - 1) : 0;
return Math.max(3, .6 * Math.sqrt(Math.max(0, variance)));
};
const blockOutlier = (keys, note) => {
const targetKey = keys[keys.length - 1];
const componentKeys = keys.slice(0, -1);
if (!keys.every(k => Number.isFinite(lineOf(k)) && Number.isFinite(pickProjection(k)))) return;
const observed = componentKeys.map(lineOf).reduce((s, v) => s + v, 0) - lineOf(targetKey);
const expected = componentKeys.map(pickProjection).reduce((s, v) => s + v, 0) - pickProjection(targetKey);
if (!Number.isFinite(observed) || !Number.isFinite(expected)) return;
const residual = observed - expected;
const threshold = contradictionThreshold(keys);
if (Math.abs(residual) <= threshold) return;
const outlier = keys.map(key => {
const line = lineOf(key), proj = pickProjection(key);
const sd = keys.every(k => Number.isFinite(pickVol(k))) ? pickVol(key) : 1;
return {
key: key,
error: Number.isFinite(line) && Number.isFinite(proj) ? Math.abs(line - proj) / sd : -Infinity
};
}).sort((a, b) => b.error - a.error)[0]?.key;
keys.forEach(k => {
const pk = picks.find(x => x && x.marketKey === k);
if (!pk) return;
const sig = {
id: "T6",
level: k === outlier ? "BLOCK" : "WARN",
note: note + " (residual " + residual.toFixed(1) + " > " + threshold.toFixed(1) + (outlier ? ", outlier " + outlier : "") + ")"
};
pk.crossMarketSignals = pk.crossMarketSignals || [];
if (!pk.crossMarketSignals.some(x => x && x.id === "T6" && x.level === sig.level && x.note === sig.note)) pk.crossMarketSignals.push(sig);
});
if (outlier) forceKeys(keys, note + " (outlier: " + outlier + ")", outlier);
};
const _fin = v => Number.isFinite(v);
const _ta = lineOf("team_a"), _tb = lineOf("team_b"), _ft = lineOf("ft");
if (_fin(_ta) && _fin(_tb) && _fin(_ft)) {
blockOutlier([ "team_a", "team_b", "ft" ], "Team A + Team B do not fit the full-time total (lines or projections)");
}
const _h1a = lineOf("h1_team_a"), _h1b = lineOf("h1_team_b"), _h1 = lineOf("h1");
if (_fin(_h1a) && _fin(_h1b) && _fin(_h1)) {
blockOutlier([ "h1_team_a", "h1_team_b", "h1" ], "1H Team A + 1H Team B do not fit the 1H total (lines or projections)");
}
return picks;
}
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
function bbRecentFormEvidence(sample, line, side, windowN, minValidOverride) {
const P = BB_PROTECTED_EDGE_POLICY.recentForm;
if (side !== "OVER" && side !== "UNDER") return { side: side, line: Number(line), n: 0, support: 0, push: 0, against: 0, share: NaN, required: P.minShare, minValid: 0, status: "INSUFFICIENT" };
const L = Number(line);
const win = Number.isFinite(windowN) && windowN > 0 ? windowN : P.window;
const vals = [];
if (Array.isArray(sample)) for (const x of sample) {
if (!bbStrictFinite(x)) continue;
const v = Number(x);
if (v >= 0) vals.push(v);
if (vals.length >= win) break;
}
let support = 0, push = 0, against = 0;
vals.forEach(v => {
if (v === L) push++; else if (side === "OVER" === v > L) support++; else against++;
});
const n = vals.length;
const decided = n - push, share = decided ? support / decided : NaN;
let status = "INSUFFICIENT";
const _mv = Number.isFinite(minValidOverride) && minValidOverride > 0 ? minValidOverride : P.minValid;
if (Number.isFinite(L) && L > 0 && decided >= _mv) status = share + 1e-9 >= P.minShare ? "PASS" : "FAIL";
return {
side: side,
line: L,
n: n,
support: support,
push: push,
against: against,
share: share,
required: P.minShare,
minValid: _mv,
status: status
};
}
