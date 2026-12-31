/* PART of index.html. */
function bbLiveNormalizeInfo(info) {
if (!info || typeof info !== "object") return info;
const league = normalizeLeagueKey(info.league || "");
return league === info.league ? info : {
...info,
league: league
};
}
/* the live score is kept home team first; true when Team A of this pick is the away team */
function bbLiveTeamAIsAway(p) {
const fm = p && p.snapshot && p.snapshot.fixtureMeta;
return !!fm && fm.homeAwayReversedWarning === true && !!p.homeId && String(p.homeId) === String(fm.awayId || "");
}
function bbLiveOvertimeLabel(overtimeNumber) {
const n = Number(overtimeNumber);
if (!Number.isInteger(n) || n < 1) return "";
return n === 1 ? "OT" : `${n}OT`;
}
function bbLivePeriodRowLabel(periodIndex, regulationPeriods) {
const i = Number(periodIndex), regP = Number(regulationPeriods);
if (!Number.isInteger(i) || i < 0 || !Number.isInteger(regP) || regP < 1) return "";
if (i < regP) return `${regP === 2 ? "H" : "Q"}${i + 1}`;
return bbLiveOvertimeLabel(i - regP + 1);
}
function bbLivePeriodTag(info) {
const liveInfo = bbLiveNormalizeInfo(info);
const regP = getLeagueRegulationPeriods(liveInfo && liveInfo.league || "");
if (regP !== 2 && regP !== 4) return liveInfo && liveInfo.clock === "HALF" ? "HT" : "LIVE";
const p = bbLiveEffectivePeriod(liveInfo);
if (liveInfo && liveInfo.clock === "HALF") return regP === 4 ? "2nd break" : "HT";
if (p <= 0) return "LIVE";
if (p > regP) return bbLiveOvertimeLabel(p - regP);
return regP === 2 ? "H" + p : "Q" + p;
}
function bbLiveClockText(info) {
if (!info) return "LIVE";
const tag = bbLivePeriodTag(info);
if (tag === "HT" || tag === "LIVE" || tag === "1st break" || tag === "2nd break" || tag === "3rd break" || tag === "Ended") return tag;
const regP = getLeagueRegulationPeriods(info.league || "");
if (regP !== 2 && regP !== 4) return tag;
const p = bbLiveEffectivePeriod(info);
const clk = String(info.clock || "").trim();
let secs = clk ? parseClockToSeconds(clk) : null;
const _tied = bbStrictFinite(info.homeScore) && bbStrictFinite(info.awayScore) && Math.round(Number(info.homeScore)) === Math.round(Number(info.awayScore));
if (secs === 0) {
if (p === regP) return _tied ? "Ended going to OT" : "Ended";
if (regP === 4 && p >= 1 && p < regP) return p === 1 ? "1st break" : p === 2 ? "2nd break" : "3rd break";
if (p < regP) return "HT";
if (p > regP) return _tied ? tag + " going to " + bbLiveOvertimeLabel(p - regP + 1) : "Ended";
return tag + " 0:00";
}
return clk && secs !== null ? tag + " " + (clk.includes(":") ? clk : secondsToClock(secs)) : tag;
}
function bbLiveInterpolatedInfo(info) {
try {
if (!info || info.clockFrozen === true || info.clock === "HALF" || info._expiredAt || info.clockSource === "last-play") return info;
const secs = parseClockToSeconds(info.clock);
const cap = Number(info.capturedAt);
if (secs == null || !Number.isFinite(cap) || secs <= 0) return info;
const elapsed = Math.floor((Date.now() - cap) / 1e3);
if (elapsed <= 0 || elapsed > 90) return info;
return Object.assign({}, info, {
clock: secondsToClock(Math.max(1, secs - elapsed))
});
} catch (_interpErr) {
return info;
}
}
function _tickLiveClocks() {
if (document.hidden) return;
if (g_liveGameStatus.size === 0) {
stopLiveClockTicker();
return;
}
const expiredEventIds = [];
document.querySelectorAll("[data-live-clk]").forEach(el => {
const eid = el.dataset.liveClk;
const info = g_liveGameStatus.get(eid);
if (!info) return;
const txt = " " + bbLiveClockText(bbLiveNormalizeInfo({
...bbLiveInterpolatedInfo(info),
eventId: eid
}));
if (el.textContent !== txt) el.textContent = txt;
const regP = getLeagueRegulationPeriods(info.league || "");
const secs = parseClockToSeconds(info.clock);
if ((regP === 2 || regP === 4) && Number(info.period || 0) >= regP && secs === 0 && !info._expiredAt) {
info._expiredAt = Date.now();
expiredEventIds.push(eid);
}
});
if (expiredEventIds.length && !g_refreshTrackedPicksInFlight) {
setTimeout(() => refreshTrackerInBackground(true), 2e3);
}
}
function startLiveClockTicker() {
stopLiveClockTicker();
if (g_liveGameStatus.size === 0) return;
_liveTickTimer = setInterval(_tickLiveClocks, 1e3);
}
