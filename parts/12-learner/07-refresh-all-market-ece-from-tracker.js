/* PART of index.html. */
function getTotalSettledCountForLeagueMarket(league, marketKey) {
const all = getLearningTrackedPicks();
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
const mk = String(marketKey || "").toLowerCase();
return all.filter(p => (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()) === lk && String(p.marketKey || "").toLowerCase() === mk && (p.resultStatus === "win" || p.resultStatus === "loss")).length;
}
window.getTunerProposalStatus = getTunerProposalStatus;
function testConfigurationSignificance(challengerRecord, baselineRecord, requiredZ = 1) {
const nc = challengerRecord.wins + challengerRecord.losses;
const nb = baselineRecord.wins + baselineRecord.losses;
if (nc < 5 || nb < 5) return {
significant: false,
z: 0
};
const pc = challengerRecord.wins / nc;
const pb = baselineRecord.wins / nb;
if (pc <= pb) return {
significant: false,
z: 0
};
const pooledP = (challengerRecord.wins + baselineRecord.wins) / (nc + nb);
if (pooledP <= 0 || pooledP >= 1) return {
significant: false,
z: 0
};
const se = Math.sqrt(pooledP * (1 - pooledP) * (1 / nc + 1 / nb));
const z = (pc - pb) / se;
return {
significant: z >= requiredZ,
z: z,
requiredZ: requiredZ
};
}
function calculateCalibrationMetrics(evaluationResults) {
const rows = (Array.isArray(evaluationResults) ? evaluationResults : []).filter(r => r && !r.isNoPlay && (r.win || r.loss) && bbStrictFinite(r.winProbability) && Number(r.winProbability) >= 0 && Number(r.winProbability) <= 1 && bbStrictFinite(r.pushProbability) && Number(r.pushProbability) >= 0 && Number(r.pushProbability) < 1 && bbStrictFinite(r.lossProbability) && Number(r.lossProbability) >= 0 && Number(r.lossProbability) <= 1 && Math.abs(Number(r.winProbability) + Number(r.pushProbability) + Number(r.lossProbability) - 1) <= .02);
const valid = rows.map(r => {
const pWin = Number(r.winProbability);
const pLoss = Number(r.lossProbability);
const decisive = pWin + pLoss;
return {
r: r,
conditionalWin: decisive > 0 ? pWin / decisive : NaN
};
}).filter(x => Number.isFinite(x.conditionalWin) && x.conditionalWin >= 0 && x.conditionalWin <= 1);
if (!valid.length) return {
brier: null,
ece: null,
count: 0
};
let brierSum = 0;
const bins = Array.from({
length: 10
}, () => ({
sp: 0,
so: 0,
n: 0
}));
valid.forEach(({r: r, conditionalWin: conditionalWin}) => {
const outcome = r.win ? 1 : 0;
const wp = conditionalWin;
brierSum += Math.pow(wp - outcome, 2);
const bi = Math.min(9, Math.floor(wp * 10));
bins[bi].sp += wp;
bins[bi].so += outcome;
bins[bi].n++;
});
const brier = brierSum / valid.length;
const ece = bins.filter(b => b.n > 0).reduce((sum, b) => sum + b.n / valid.length * Math.abs(b.sp / b.n - b.so / b.n), 0);
return {
brier: brier,
ece: ece,
count: valid.length,
bins: bins
};
}
function bbPlainStore(key) {
let v = null;
try { v = JSON.parse(localStorage.getItem(key) || "{}"); } catch (_bad) {}
return v && typeof v === "object" && !Array.isArray(v) ? v : {};
}
