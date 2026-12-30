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
function recordMarketECE(league, marketKey, ece, n) {
var _frzG21 = window.BB_ENGINE_OVERHAUL_FREEZE;
if (!((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})())) {
if (_frzG21 && _frzG21.blocked) _frzG21.blocked("CALIBRATION", "recordMarketECE " + league + "/" + marketKey);
return;
}
if (!Number.isFinite(ece) || !Number.isFinite(n) || n < 1) return;
try {
const map = bbPlainStore("BB_MARKET_ECE");
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "unknown") : String(league || "unknown").trim().toLowerCase();
const mk = String(marketKey || "ft").toLowerCase();
const modelVersion = typeof getCurrentModelVersion === "function" ? String(getCurrentModelVersion() || "legacy") : "legacy";
map[modelVersion + "|" + lk + ":" + mk] = {
ece: Number(ece),
n: Number(n),
ts: (new Date).toISOString(),
modelVersion: modelVersion
};
localStorage.setItem("BB_MARKET_ECE", JSON.stringify(map));
} catch (e) {
if (typeof engineDebug === "function") engineDebug("recordMarketECE failed", {
error: e?.message || String(e)
});
}
}
function recordMarketCalibrationBins(league, marketKey, bins, n) {
var _frzG22 = window.BB_ENGINE_OVERHAUL_FREEZE;
if (!((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})())) {
if (_frzG22 && _frzG22.blocked) _frzG22.blocked("CALIBRATION", "recordMarketCalibrationBins " + league + "/" + marketKey);
return;
}
if (!Array.isArray(bins) || bins.length !== 10 || !Number.isFinite(n) || n < 1) return;
const shaped = bins.map(b => ({
sp: b && bbStrictFinite(b.sp) ? Number(b.sp) : 0,
so: b && bbStrictFinite(b.so) ? Number(b.so) : 0,
n: b && bbStrictFinite(b.n) ? Number(b.n) : 0
}));
if (shaped.reduce((s, b) => s + b.n, 0) < 1) return;
try {
const map = bbPlainStore("BB_MARKET_CALIB_BINS");
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "unknown") : String(league || "unknown").trim().toLowerCase();
const mk = String(marketKey || "ft").toLowerCase();
const modelVersion = typeof getCurrentModelVersion === "function" ? String(getCurrentModelVersion() || "legacy") : "legacy";
map[modelVersion + "|" + lk + ":" + mk] = {
bins: shaped,
n: Number(n),
ts: (new Date).toISOString(),
modelVersion: modelVersion
};
localStorage.setItem("BB_MARKET_CALIB_BINS", JSON.stringify(map));
} catch (e) {
if (typeof engineDebug === "function") engineDebug("recordMarketCalibrationBins failed", {
error: e?.message || String(e)
});
}
}
function refreshAllMarketECEFromTracker() {
try {
if (typeof getAllTrackedPicksForReport !== "function" || typeof calculateCalibrationMetrics !== "function") return;
const currentModelVersion = typeof getCurrentModelVersion === "function" ? String(getCurrentModelVersion() || "legacy") : "legacy";
const all = getAllTrackedPicksForReport().filter(p => (p.resultStatus === "win" || p.resultStatus === "loss") && bbStrictFinite(p.winProbability) && Number(p.winProbability) >= 0 && Number(p.winProbability) <= 1 && bbStrictFinite(p.pushProbability) && Number(p.pushProbability) >= 0 && Number(p.pushProbability) < 1 && bbStrictFinite(p.lossProbability) && Number(p.lossProbability) >= 0 && Number(p.lossProbability) <= 1 && Math.abs(Number(p.winProbability) + Number(p.pushProbability) + Number(p.lossProbability) - 1) <= .02 && String(p.modelVersion || p.snapshot?.modelVersion || p.calibrationVersion || "") === currentModelVersion);
const groups = {};
all.forEach(p => {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "unknown") : String(p.league || "unknown").trim().toLowerCase();
const mk = String(p.marketKey || p.marketName || "ft").toLowerCase().split("<")[0].trim();
const key = lk + "|" + mk;
if (!groups[key]) groups[key] = [];
groups[key].push({
win: p.resultStatus === "win",
loss: p.resultStatus === "loss",
winProbability: Number(p.winProbability),
pushProbability: Number(p.pushProbability),
lossProbability: Number(p.lossProbability),
isNoPlay: false
});
});
Object.entries(groups).forEach(([key, rows]) => {
if (rows.length < 15) return;
const [lk, mk] = key.split("|");
const metrics = calculateCalibrationMetrics(rows);
if (metrics && Number.isFinite(metrics.ece)) {
recordMarketECE(lk, mk, metrics.ece, metrics.count);
recordMarketCalibrationBins(lk, mk, metrics.bins, metrics.count);
}
});
} catch (e) {
if (typeof engineDebug === "function") engineDebug("refreshAllMarketECEFromTracker failed", {
error: e?.message || String(e)
});
}
}
