/* PART of index.html. Inside installBBOmega, piece 4 of 19. */
function latestPerEventMarket(rows) {
const by = new Map;
(Array.isArray(rows) ? rows : []).forEach(r => {
if (!r || !r.b || !r.m) return;
const eventKey = String(r.b.eventKey || "").trim();
const marketKey = String(r.m.marketKey || "").trim().toLowerCase();
if (!eventKey || !marketKey) return;
const competitionId = String(histCompetition(r.b).id || "").trim();
const k = competitionId + "|" + eventKey + "|" + marketKey;
const prev = by.get(k), cap = Number(r.b.capturedAtMs) || 0;
if (!prev || cap > (Number(prev.b.capturedAtMs) || 0)) by.set(k, r);
});
return Array.from(by.values());
}
function settledPlayCount(sinceMs) {
const eligible = allRowsRaw().filter(({b: b, m: m}) => {
if (!b || !m || String(m.decision || "PLAY").toUpperCase() === "NO PLAY") return false;
if (!/^(WIN|LOSS)$/i.test(String(m.result || ""))) return false;
if (!b.eventKey || !b.eventId || !histCompetition(b).id) return false;
if (!fin(b.eventDateMs) || !fin(b.capturedAtMs) || !(Number(b.capturedAtMs) < Number(b.eventDateMs))) return false;
if (!b.eventDateVerified || !b.eventIdVerified || b.eventIdentityVerified !== true || b.homeAwayReversedWarning) return false;
if (!m.settledAt || !Number.isFinite(Date.parse(m.settledAt))) return false;
if (sinceMs && (!(Number(b.capturedAtMs) >= sinceMs) || !(Date.parse(m.settledAt) >= sinceMs))) return false;
return true;
});
return latestPerEventMarket(eligible).length;
}
function settledAnyCount() {
let n = 0;
allRowsRaw().forEach(r => {
if (r.m.result && r.m.actualValue != null) n++;
});
return n;
}
function labRows() {
const raw = allRowsRaw().filter(({b: b, m: m}) => {
if (!SUP.has(String(m.marketKey || "").toLowerCase())) return false;
if (!fin(b.eventDateMs) || !fin(b.capturedAtMs) || !(b.capturedAtMs < b.eventDateMs)) return false;
if (!(b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified === true && !b.homeAwayReversedWarning)) return false;
if (!b.eventKey || !histCompetition(b).id) return false;
if (!fin(m.line) || !fin(m.actualValue) || !(fin(m.baseProjection) || fin(m.projection))) return false;
if (!fin(m.thresholdUsed) && !fin(m.baseThreshold)) return false;
if (!m.settledAt || !Number.isFinite(Date.parse(m.settledAt))) return false;
if (!/^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""))) return false;
const g = String(m.gateClass || "");
if (g) {
if (g === "PLAY" || g === "THRESHOLD_BLOCK") return true;
return g === "MARGIN_BLOCK" || g === "FORM_H2H_BLOCK" || g === "GRADE_BLOCK" || g === "OTHER_NO_PLAY";
}
return String(m.decision || "").toUpperCase() === "PLAY";
});
const rows = latestPerEventMarket(raw).map(({b: b, m: m}) => {
const mk = String(m.marketKey).toLowerCase();
const _omBl = m.features && m.features.omega && m.features.omega.blend;
const _omDelta = _omBl && Number.isFinite(Number(_omBl.delta)) ? Number(_omBl.delta) : 0;
const p0 = (fin(m.projection) ? Number(m.projection) : Number(m.baseProjection) + (Number(m.appliedCorrection) || 0)) - _omDelta;
const thr = fin(m.thresholdUsed) ? Number(m.thresholdUsed) : Number(m.baseThreshold);
const gRaw = String(m.gateClass || "");
const played = (gRaw === "PLAY" || gRaw === "") && String(m.decision || "PLAY").toUpperCase() !== "NO PLAY";
const baseRes = /^(WIN|LOSS|PUSH)$/i.test(String(m.result || "")) ? String(m.result).toUpperCase() : null;
return {
b: b,
m: m,
mk: mk,
t: b.eventDateMs,
line: Number(m.line),
p0: p0,
thr: thr,
actual: Number(m.actualValue),
played: played,
baseRes: baseRes,
teamA: b.teamAName,
teamB: b.teamBName,
roleA: b.roleA,
relaxed: !!b.provenanceRelaxed || !(b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified === true && !b.homeAwayReversedWarning),
rep: !!(m.repairedInputs && Number(m.repairedInputs.version) >= 1),
cap: Number(b.capturedAtMs),
league: b.league,
competitionId: String(histCompetition(b).id)
};
});
rows.sort((a, c) => a.t - c.t);
return rows;
}
function factLeague(v) {
const rawLeague = String(v || "unknown").trim();
try {
if (typeof normalizeLeagueKey === "function") {
const k = normalizeLeagueKey(rawLeague);
if (k) return String(k).toLowerCase().trim();
}
} catch (_e) {}
return rawLeague.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "unknown";
}
let FB = null;
let _fbRawHash = {
src: null,
hash: ""
};
