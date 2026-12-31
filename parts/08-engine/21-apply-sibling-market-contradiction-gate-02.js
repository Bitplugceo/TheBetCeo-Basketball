/* PART of index.html. */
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
