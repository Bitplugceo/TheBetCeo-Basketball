/* PART of index.html. */
function bbLast5RegulationRows(_idx, teamId, cutoffMs, limit, requireRegulation) {
const root = typeof AppState !== "undefined" && AppState.context && AppState.context.data;
const side = teamId === "A" || teamId === "B" ? teamId : "";
if (!root || !side || !Number.isFinite(cutoffMs)) return [];
const rows = root[side]?.overall?.overallGameRows5 || [];
const max = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Math.min((typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5), Math.floor(Number(limit))) : 5;
return rows.filter(r => r && r.regulationScoreVerified === true && Number.isSafeInteger(r.myFT) && Number.isSafeInteger(r.oppFT) && Number.isFinite(bbParseEventTimeMs(r.date)) && bbParseEventTimeMs(r.date) < cutoffMs).slice(0, max).map(r => ({
fixtureId: String(r.eventId),
timestamp: bbParseEventTimeMs(r.date),
own: r.myFT,
opp: r.oppFT,
fullOwn: r.myFT,
fullOpp: r.oppFT,
fullTotal: r.myFT + r.oppFT,
fullKnown: true,
ot: r.overtime === true,
sameComp: true
}));
}
function bbLast5FtSeries(limit) {
const none = {
A: null,
B: null,
h2h: null
};
try {
const cutoffMs = bbLast5CutoffMs();
if (!Number.isFinite(cutoffMs)) return none;
const toSeries = function(rows) {
return rows.map(function(r) {
return {
fixtureId: r.fixtureId,
timestamp: r.timestamp,
value: r.fullTotal
};
});
};
const aRows = bbLast5RegulationRows(null, "A", cutoffMs, limit, false), bRows = bbLast5RegulationRows(null, "B", cutoffMs, limit, false);
const otCount = function(rows) {
return rows.filter(function(r) {
return r.ot;
}).length;
};
const otUnknown = function(rows) {
return rows.filter(function(r) {
return r.ot === true && r.fullKnown === false;
}).length;
};
return {
A: toSeries(aRows),
B: toSeries(bRows),
h2h: null,
otGames: {
A: otCount(aRows),
B: otCount(bRows)
},
otFullUnknown: {
A: otUnknown(aRows),
B: otUnknown(bRows)
}
};
} catch (_eLast5Ft) {
return none;
}
}
