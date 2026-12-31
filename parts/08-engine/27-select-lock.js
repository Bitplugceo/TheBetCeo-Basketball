/* PART of index.html. */
function detectTrapMeta(edge, line, pick, league, marketType, vol) {
const empty = {
flag: false,
kind: "none",
label: ""
};
if (!pick || pick === "NO PLAY" || !bbStrictFinite(edge) || !bbStrictFinite(line) || line <= 0) return empty;
const edgePct = Math.abs(edge / line);
const volLimit = Number(getMarketVolLimit(league, marketType));
if (!Number.isFinite(volLimit) || volLimit <= 0 || !bbStrictFinite(vol)) return empty;
const volRatio = Number(vol) / volLimit;
const _trapVolThresh = getParam("trapVolRatioThreshold", league, marketType) ?? 1.15;
const _trapEdgeMin = getParam("trapEdgePctMin", league, marketType) ?? .02;
const _trapEdgeMax = getParam("trapEdgePctMax", league, marketType) ?? .06;
const volRisk = volRatio >= _trapVolThresh && edgePct > _trapEdgeMin && edgePct < _trapEdgeMax;
const side = typeof getPickSideFromText === "function" ? getPickSideFromText(pick) : "";
const move = getLineMoveAgainstSide(league, marketType, line, side);
if (volRisk && move.available && move.adverse) {
return {
flag: true,
kind: "line_trap",
label: "Line moved against this side (first seen " + move.firstSeenLine + " → now " + Number(line).toFixed(1) + ", Δ " + (move.delta > 0 ? "+" : "") + move.delta + ")"
};
}
return empty;
}
function detectTrap(edge, line, pick, league, marketType, vol) {
const meta = detectTrapMeta(edge, line, pick, league, marketType, vol);
return !!meta.flag;
}
function bbLockable(m) {
const p = m.winProbability;
return typeof m.pick === "string" && m.pick.trim() !== "" && m.pick !== "NO PLAY" && m.pick !== "—" && bbStrictFinite(p) && Number(p) > 0 && Number(p) < 1;
}
function bbLockRankPool(cands) {
const getProbability = value => bbStrictFinite(value) && Number(value) >= 0 && Number(value) <= 1 ? Number(value) : NaN;
const valid = [];
(Array.isArray(cands) ? cands : []).forEach((m, i) => {
const integrityStatus = String(m && m.marketIntegrity && m.marketIntegrity.status || "NOT_RUN").toUpperCase();
if (!m || integrityStatus === "BLOCK" || integrityStatus === "BLOCKED" || (integrityStatus === "UNVERIFIED" || integrityStatus === "NOT_RUN") && m.marketIntegrityExpected === true || m.pick === "NO PLAY" || (m.pick === "—" || m.pick === "NaN") || !bbStrictFinite(m.edge) || m.lockRestricted || !Number.isFinite(getProbability(m.winProbability))) return;
const mk = String(m.marketKey || "").toLowerCase();
const lineValid = mk === "handicap" ? bbStrictFinite(m.line) : Number(m.line) > 0 || bbStrictFinite(m.marginEdgePoints);
if (lineValid && bbLockable(m)) valid.push(i);
});
const nonWinner = valid.filter(i => String(cands[i].marketKey || "").toLowerCase() !== "winner");
return valid.length >= 2 && nonWinner.length ? nonWinner : valid;
}
const bbLockDecisive = r => { const w = Number(r && r.winProbability), push = Number(r && r.pushProbability) || 0; return w > 0 && w < 1 && push >= 0 && push < 1 ? Math.min(1, w / (1 - push)) : NaN; };
/* Design: once the honest chance is live, the lock's record reads the honest chance of its past picks too; a past pick
   that never had one is left out. */
function bbLockHistory(honest) {
let pool = [];
try { pool = typeof getCanonicalTrackedPicksPool === "function" ? getCanonicalTrackedPicksPool() : []; } catch (_e) { pool = []; }
let h = 0;
const rows = (pool || []).map(r => {
if (!r || !r.marketKey) return null;
const t = Date.parse(r.eventDate || "") || Number(r.eventDate) || Date.parse(r.createdAt || "") || NaN;
const match = String(r.league || "") + "|" + String(r.eventId || r.matchupKey || (String(r.homeTeam || "") + "|" + String(r.awayTeam || "") + "|" + String(r.eventDate || "")));
const res = String(r.resultStatus || "pending").toLowerCase();
const old = typeof r.lockOld === "boolean" && r.lockRule ? r.lockOld : r.lockRule ? null : !!r.isLock;
const p = !honest || /^(?:winner|w_ou)$/i.test(String(r.marketKey)) ? bbLockDecisive(r) : bbStrictFinite(r.bbCentre) ? Number(r.bbCentre) : bbStrictFinite(r.bbEvHonest) ? Number(r.bbEvHonest) : NaN;
const k = match + "|" + r.marketKey + "|" + res + "|" + old + "|" + t + "|" + p + "|" + r.clv + "|" + (r.confidence || r.confidenceGrade || "");
for (let i = 0; i < k.length; i++) h = h * 31 + k.charCodeAt(i) | 0;
return { match: match, at: t, league: r.league, market: r.marketKey, p: p, grade: r.confidence || r.confidenceGrade, result: res, clv: r.clv, oldLock: old };
}).filter(Boolean);
return { rows: rows, sig: (honest ? "honest:" : "") + rows.length + ":" + h };
}
function bbLockRankChoose(picks, lockIdx, league) {
const list = Array.isArray(picks) ? picks : [];
list.forEach(p => { if (p && typeof p === "object") { p.lockOld = false; p.lockNew = false; p.lockRule = undefined; p.lockWhy = ""; } });
const oldOk = Number.isFinite(lockIdx) && lockIdx >= 0 && list[lockIdx] && list[lockIdx].pick !== "NO PLAY" && list[lockIdx].pick !== "NaN";
if (!oldOk) return lockIdx;
list[lockIdx].lockOld = true; list[lockIdx].lockRule = "current";
if (!window.LockRankV1) return lockIdx;
try {
const lc = list.map(p => bbLockSelectorCandidateFromPick(p, league));
const pool = bbLockRankPool(lc);
if (pool.indexOf(lockIdx) < 0) return lockIdx;
const cands = list.map((p, i) => ({ p: bbLockDecisive(p), grade: p && (p.confidenceGrade || p.confidence), market: p && p.marketKey, league: p && p.league || league, eligible: pool.indexOf(i) >= 0 }));
const hist = bbLockHistory(list.some(p => p && p.bbEvOldWin != null));
const res = window.LockRankV1.choose(cands, lockIdx, hist.rows, { sig: hist.sig, gameMs: 3 * 3600e3 });
list.forEach((p, i) => { if (p && typeof p === "object" && pool.indexOf(i) >= 0) { p.lockOld = i === lockIdx; p.lockNew = i === res.newIdx; p.lockRule = res.rule; } });
const idx = res.idx >= 0 && pool.indexOf(res.idx) >= 0 ? res.idx : lockIdx;
list[idx].lockWhy = window.LockRankV1.describe(Object.assign({}, res, { idx: idx }));
return idx;
} catch (_e) { return lockIdx; }
}
function bbLockSelectorCandidateFromPick(p, leagueFallback) {
if (!p || typeof p !== "object") return p;
return {
edge: bbStrictFinite(p.displayEdge) ? p.displayEdge : p.edge,
line: bbStrictFinite(p.displayLineUsed) ? p.displayLineUsed : p.line,
pick: p.pick,
fullModel: p.fullModel,
confidence: p.confidence,
confidenceGrade: p.confidenceGrade || p.confidence,
winProbability: p.winProbability,
pushProbability: p.pushProbability,
sampleTier: p.sampleTier,
hasH2H: p.hasH2H,
volatility: p.volatility,
volLimit: p.volLimit,
trap: p.trap,
league: p.league || leagueFallback,
marketKey: p.marketKey,
lockStrength: p.lockStrength,
lockRestricted: !!p.lockRestricted,
marginEdgePoints: p.marginEdgePoints,
marketIntegrity: p.marketIntegrity && typeof p.marketIntegrity === "object" ? p.marketIntegrity : null,
marketIntegrityExpected: p.marketIntegrityExpected === true,
blockedPick: p.blockedPick || null,
noPlay: p.noPlay === true
};
}
function selectLock(markets) {
const candidates = Array.isArray(markets) ? markets : [];
const getProbability = value => bbStrictFinite(value) && Number(value) >= 0 && Number(value) <= 1 ? Number(value) : NaN;
const valid = candidates.filter(m => {
const integrityStatus = String(m && m.marketIntegrity && m.marketIntegrity.status || "NOT_RUN").toUpperCase();
if (!m || integrityStatus === "BLOCK" || integrityStatus === "BLOCKED" || (integrityStatus === "UNVERIFIED" || integrityStatus === "NOT_RUN") && m.marketIntegrityExpected === true || m.pick === "NO PLAY" || (m.pick === "—" || m.pick === "NaN") || !bbStrictFinite(m.edge) || m.lockRestricted || !Number.isFinite(getProbability(m.winProbability))) return false;
const mk = String(m.marketKey || "").toLowerCase();
const lineValid = mk === "handicap" ? bbStrictFinite(m.line) : Number(m.line) > 0 || bbStrictFinite(m.marginEdgePoints);
return lineValid && bbLockable(m);
});
if (!valid.length) return -1;
const nonWinner = valid.filter(m => String(m.marketKey || "").toLowerCase() !== "winner");
const lockPool = valid.length >= 2 && nonWinner.length ? nonWinner : valid;
if (lockPool.length === 1) return candidates.findIndex(m => m === lockPool[0]);
const getDecisiveProbability = m => {
const w = getProbability(m.winProbability);
const push = bbStrictFinite(m.pushProbability) && Number(m.pushProbability) >= 0 && Number(m.pushProbability) < 1 ? Number(m.pushProbability) : 0;
return Number.isFinite(w) ? Math.min(1, w / (1 - push)) : NaN;
};
function playMatch(a, b) {
const ap = getDecisiveProbability(a), bp = getDecisiveProbability(b);
if (Math.abs(bp - ap) > 1e-6) return bp > ap ? b : a;
const ag = getConfidenceRank(a.confidenceGrade || a.confidence || ""), bg = getConfidenceRank(b.confidenceGrade || b.confidence || "");
if (bg !== ag) return bg > ag ? b : a;
const ae = Number.isFinite(Number(a.line)) && Math.abs(Number(a.line)) > 0 ? Math.abs(Number(a.edge) / Math.abs(Number(a.line))) * 100 : 0;
const be = Number.isFinite(Number(b.line)) && Math.abs(Number(b.line)) > 0 ? Math.abs(Number(b.edge) / Math.abs(Number(b.line))) * 100 : 0;
if (Math.abs(be - ae) > 1e-4) return be > ae ? b : a;
if (!!b.fullModel !== !!a.fullModel) return b.fullModel ? b : a;
if (!!b.hasH2H !== !!a.hasH2H) return b.hasH2H ? b : a;
const av = bbStrictFinite(a.volatility) && bbStrictFinite(a.volLimit) && Number(a.volLimit) > 0 ? Number(a.volatility) / Number(a.volLimit) : Infinity;
const bv = bbStrictFinite(b.volatility) && bbStrictFinite(b.volLimit) && Number(b.volLimit) > 0 ? Number(b.volatility) / Number(b.volLimit) : Infinity;
if (Math.abs(av - bv) > 1e-4) return bv < av ? b : a;
return Math.abs(Number(b.edge)) > Math.abs(Number(a.edge)) ? b : a;
}
const champion = lockPool.reduce((a, b) => playMatch(a, b));
return candidates.findIndex(m => m === champion);
}
function getMarginPick(edge, league, marketKey, savedPick = false) {
const mk = String(marketKey || "winner").toLowerCase();
const signal = bbStrictFinite(edge) ? Number(edge) : NaN;
let info = null;
try {
info = computeEffectivePointThreshold(league, mk, Number.isFinite(signal) ? signal : 0, {
directionalMarket: true
});
} catch (_thresholdErr) {}
const threshold = Number(info?.effective);
const baseThreshold = Number(info?.base);
const decision = (pick, reason, dataErrorSuspect = false) => ({
pick: pick,
reason: reason,
threshold: Number.isFinite(threshold) ? threshold : null,
baseThreshold: Number.isFinite(baseThreshold) ? baseThreshold : null,
dataErrorSuspect: !!dataErrorSuspect
});
if (mk !== "winner" && mk !== "handicap") return decision("NO PLAY", "unknown margin market");
let roleA = "";
try {
roleA = typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "";
} catch (_e) {}
if (!savedPick && roleA !== "home" && roleA !== "away") return decision("NO PLAY", "home/away side unknown");
if (!Number.isFinite(signal)) return decision("NO PLAY", "no finite margin edge");
const minAbsoluteEdge = Number(BB_PROTECTED_EDGE_POLICY?.minAbsoluteEdge ?? .5);
if (Math.abs(signal) + 1e-9 < minAbsoluteEdge) {
return decision("NO PLAY", `absolute margin edge below ${minAbsoluteEdge.toFixed(2)}-point floor`);
}
if (!Number.isFinite(threshold) || threshold <= 0 || !Number.isFinite(baseThreshold) || baseThreshold <= 0) {
return decision("NO PLAY", "invalid/nonpositive edge threshold");
}
if (signal === 0 || Math.abs(signal) + 1e-9 < threshold) {
const _dg = Math.abs(signal).toFixed(2) === threshold.toFixed(2) ? 4 : 2;
let _dm = _dg; while (_dm < 12 && Math.abs(signal).toFixed(_dm) === threshold.toFixed(_dm)) _dm++;
return decision("NO PLAY", "margin edge " + (signal > 0 ? "+" : "") + signal.toFixed(_dm) + " pts below required " + threshold.toFixed(_dm) + " pts");
}
return decision(signal > 0 ? "HOME" : "AWAY", "margin edge " + (signal > 0 ? "+" : "") + signal.toFixed(2) + " pts clears " + threshold.toFixed(2) + " pt threshold");
}
function selectedSideEdgeForProbability(edge, side) {
if (!bbStrictFinite(edge)) return NaN;
const s = String(side || "").toLowerCase();
return [ "under", "away", "team_b", "h1_team_b" ].includes(s) ? -Number(edge) : Number(edge);
}
const CONFIDENCE_EDGE_PIVOT = .06;
function buildConfidenceFeatures(pickOrArgs) {
const p = pickOrArgs || {};
const edgePctRaw = p.edgePct != null && p.edgePct !== "" ? Number(p.edgePct) : p.godsEyeMemory && p.godsEyeMemory.edgePct != null ? Number(p.godsEyeMemory.edgePct) : NaN;
let edgeFrac = edgePctRaw;
const edgeUnit = String(p.edgePctUnit || p.godsEyeMemory?.edgePctUnit || "").toLowerCase();
if (Number.isFinite(edgeFrac)) {
if (edgeUnit === "percent" || edgeUnit === "percentage_points") edgeFrac /= 100; else if (edgeUnit !== "fraction") edgeFrac = NaN;
}
const ratioCandidates = [ p.volatilityRatio, p.volatilityDiagnostic?.ratio, p.godsEyeMemory?.marketVolatilityRatio, p.godsEyeMemory?.volatilityRatio ];
const rawVolRatio = ratioCandidates.find(value => bbStrictFinite(value));
const volRatioFeat = bbStrictFinite(rawVolRatio) ? Number(rawVolRatio) - 1 : NaN;
const sampleTier = String(p.sampleTier || p.godsEyeMemory?.sampleTier || "").toLowerCase();
const hasH2H = !!(p.hasH2H ?? p.godsEyeMemory?.hasH2H);
const trap = !!(p.trap ?? p.godsEyeMemory?.trap);
return {
edgePct: clampNumber(edgeFrac - CONFIDENCE_EDGE_PIVOT, -.06, .15),
volRatio: clampNumber(volRatioFeat, -1, 2.5),
sampleFull: sampleTier === "full" ? 1 : 0,
h2h: hasH2H ? 1 : 0,
trap: trap ? 1 : 0
};
}
function getMarketECE(league, marketKey) {
const _cutMs = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, typeof AppState !== "undefined" ? AppState.context?.data : null) : NaN;
const _asOfActive = Number.isFinite(_cutMs) && _cutMs < Date.now();
try {
const raw = localStorage.getItem("BB_MARKET_ECE");
if (!raw) return null;
const map = JSON.parse(raw);
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
const mk = String(marketKey || "ft").toLowerCase().trim();
const modelVersion = typeof getCurrentModelVersion === "function" ? String(getCurrentModelVersion() || "legacy") : "legacy";
const entry = map[modelVersion + "|" + lk + ":" + mk] || null;
if (entry && _asOfActive) {
const _ts = bbParseEventTimeMs(entry.ts);
if (!Number.isFinite(_ts) || _ts >= _cutMs) return null;
}
if (entry && String(entry.modelVersion || "") === modelVersion && bbStrictFinite(entry.ece)) {
return {
ece: Number(entry.ece),
n: Number(entry.n) || 0
};
}
} catch (_eECE) {}
return null;
}
/* Design: the grade is the model's own win chance for the pick: A from 65%, B from 58%, C below that. A market whose
   calibration is unproven or poor can hold an A at B; it never pushes a pick down to C. */
function applyD13EceGradeCap(grade, league, marketKey, outMeta = null) {
const e = getMarketECE(league, marketKey);
const meta = outMeta && typeof outMeta === "object" ? outMeta : null;
const eceN = e && bbStrictFinite(e.n) ? Number(e.n) : 0;
const ece = e && bbStrictFinite(e.ece) ? Number(e.ece) : NaN;
const eceValid = !!(e && eceN >= 30 && Number.isFinite(ece) && ece >= 0 && ece <= 1);
const calibrated = eceValid;
const original = String(grade || "").toUpperCase();
let result = original, cap = null;
if (!calibrated) {
cap = "B";
} else if (ece >= .1) {
cap = "B";
}
if (cap === "B" && result === "A") result = "B";
if (meta) {
meta._d13Capped = result !== original;
meta._d13Cap = result !== original ? cap : null;
meta._d13Ece = eceValid ? ece : null;
meta._d13N = eceValid ? eceN : 0;
meta.calibrationStatus = !calibrated ? "PROVISIONAL" : ece >= .15 ? "POOR" : ece >= .1 ? "WARNING" : "VALIDATED";
}
return result;
}
function resolveConfidenceGradeFromWinProbability(winProb, league = "", marketKey = "", outMeta = null) {
if (!Number.isFinite(winProb) || winProb < 0 || winProb > 1) return "NaN";
const meta = outMeta && typeof outMeta === "object" ? outMeta : {};
const model = bbSignalModelParams(league, marketKey);
const fittedN = bbStrictFinite(meta.probabilityFittedN) ? Number(meta.probabilityFittedN) : bbStrictFinite(meta.fittedN) ? Number(meta.fittedN) : Number(model?.n || 0);
meta.probabilityFittedN = fittedN;
const registryValue = (key, fallback) => {
let value = NaN;
try {
value = Number(getParam(key, league, marketKey));
} catch (_paramError) {}
if (!Number.isFinite(value) || value < 0 || value > 1) {
const entry = typeof TUNABLE_PARAM_REGISTRY !== "undefined" ? TUNABLE_PARAM_REGISTRY[key] : null;
const base = entry && entry.value != null ? Number(entry.value) : fallback;
value = Number.isFinite(base) && base >= 0 && base <= 1 ? base : fallback;
}
return value;
};
const threshB = registryValue("gradeCutB", .58);
const threshA = Math.max(threshB, registryValue("gradeCutA", .65));
meta.gradeCutoffs = {
A: threshA,
B: threshB,
C: 0
};
const rawGrade = winProb >= threshA ? "A" : winProb >= threshB ? "B" : "C";
return applyD13EceGradeCap(rawGrade, league, marketKey, meta);
}
