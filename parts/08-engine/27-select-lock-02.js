/* PART of index.html. */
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
