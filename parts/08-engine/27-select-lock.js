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
