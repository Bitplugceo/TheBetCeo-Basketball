/* PART of index.html. Inside fetchScheduleCore, piece 6 of 6. */
const _bbOrderCheck = function() {
let prevMs = Infinity;
for (let i = 0; i < overallGameRows.length; i++) {
const t = Date.parse(String(overallGameRows[i] && overallGameRows[i].date || ""));
if (!Number.isFinite(t)) return {
ok: false,
reason: "row_date_unparseable",
index: i
};
if (t > prevMs) return {
ok: false,
reason: "series_not_newest_first",
index: i
};
prevMs = t;
}
if (scored5.length !== overallGameRows.length || allowed5.length !== overallGameRows.length) return {
ok: false,
reason: "series_row_length_mismatch",
index: -1
};
return {
ok: true,
reason: "",
index: -1
};
}();
if (!_bbOrderCheck.ok) {
engineDebug("fetchScheduleCore date-order invariant failed", {
teamId: teamId,
leagueKey: leagueKey,
reason: _bbOrderCheck.reason,
index: _bbOrderCheck.index,
retrying: !_bbOrderRetry
});
try {
if (typeof bbCaptureEngineErrorNote === "function") bbCaptureEngineErrorNote("schedule", "date-order invariant failed: " + _bbOrderCheck.reason, "", false);
} catch (_eInv) {}
if (!_bbOrderRetry) {
const _purgeSchedPrefix = String(base) + ":sched:" + String(teamId) + ":";
const _purgeUrlPrefix = String(base) + "/teams/" + String(teamId) + "/schedule?";
try {
Array.from(_schedCache.keys()).forEach(k => {
if (String(k).indexOf(_purgeSchedPrefix) === 0) _schedCache.delete(k);
});
} catch (_ePurge1) {}
try {
if (typeof _proxyFetchCache !== "undefined" && _proxyFetchCache) Array.from(_proxyFetchCache.keys()).forEach(k => {
if (String(k).indexOf(_purgeUrlPrefix) === 0) _proxyFetchCache.delete(k);
});
} catch (_ePurge2) {}
return fetchScheduleCore(base, teamId, leagueKey, allowFallback, true);
}
return null;
}
