/* PART of index.html. */
async function findKblGameByEventId(eventId, opts) {
const eid = String(eventId || "");
if (!eid) return null;
const maxAgeMs = opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 1e4;
const _rdTodayP = fetchKblTodayList({
maxAgeMs: maxAgeMs
}).then(v => ({
v: v
}), e => ({
e: e
}));
const teamMap = await fetchKblTeamMap();
const _rdToday = await _rdTodayP;
try {
if (_rdToday.e) throw _rdToday.e;
const today = _rdToday.v;
const hit = (today || []).find(g => String(g?.gmkey || "") === eid);
if (hit) {
let norm = kblNormalizeGame(hit, teamMap);
if (kblGameIsLive(hit) || kblGameIsPlayed(hit)) {
const detail = await fetchKblMatchDetail(eid, {
maxAgeMs: maxAgeMs
});
if (detail) norm = kblApplyDetailScoreStatus(norm, detail);
}
return norm;
}
} catch (_e) {}
const _rdDetailP = fetchKblMatchDetail(eid, {
maxAgeMs: maxAgeMs
});
try {
const now = new Date;
const from = new Date(now.getTime());
from.setDate(from.getDate() - 20);
const to = new Date(now.getTime());
to.setDate(to.getDate() + 20);
const rows = await fetchKblMatchList(kblYmd(from), kblYmd(to), "all", {
seasonGrade: 1,
maxAgeMs: maxAgeMs
});
const hit = (rows || []).find(g => String(g?.gmkey || "") === eid);
if (hit) {
let norm = kblNormalizeGame(hit, teamMap);
const detail = await _rdDetailP;
if (detail) norm = kblApplyDetailScoreStatus(norm, detail);
return norm;
}
} catch (_e2) {}
try {
const detail = await _rdDetailP;
if (detail && detail.game) {
let norm = kblNormalizeGame(detail.game, teamMap);
return kblApplyDetailScoreStatus(norm, detail);
}
} catch (_e3) {}
return null;
}
/* LOCKED INPUT fetchKblCompetitionForEvent: owner order, do not change. */
async function fetchKblCompetitionForEvent(league, eventId) {
const g = await findKblGameByEventId(eventId, {
maxAgeMs: 1e4
});
return kblGameToEspnCompetition(g);
}
/* END LOCKED INPUT */
