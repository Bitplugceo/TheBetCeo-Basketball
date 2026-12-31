/* PART of index.html. */
function bbLast5FixtureSeries(mk, limit) {
const root = typeof AppState !== "undefined" && AppState.context && AppState.context.data;
if (!root) return {
A: null,
B: null,
h2h: null
};
const periods = getLeagueRegulationPeriods(root.league || root.leagueKey || document.getElementById("leagueSelect")?.value || "");
const quarterMarket = /^q[1-4]$/.test(mk) || /^q1_team_[ab]$/.test(mk) || mk === "hq" || mk === "lq";
if (quarterMarket && periods !== 4) return {
A: null,
B: null,
h2h: null
};
const take = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Math.min((typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5), Math.floor(Number(limit))) : 5;
const value = (r, side) => {
if (mk === "h1") return r.h1 + r.oh1;
if (mk === "h2") return r.h2 + r.oh2;
if (mk === "h1_team_a") return side === "A" ? r.h1 : r.oh1;
if (mk === "h1_team_b") return side === "A" ? r.oh1 : r.h1;
const q = /^q([1-4])$/.exec(mk);
if (q) {
const n = Number(q[1]);
return r["q" + n] + r["oppQ" + n];
}
const tq = /^q1_team_([ab])$/.exec(mk);
if (tq) return tq[1] === "a" ? side === "A" ? r.q1 : r.oppQ1 : side === "A" ? r.oppQ1 : r.q1;
if (mk === "hq" || mk === "lq") {
const sums = [ 1, 2, 3, 4 ].map(n => r["q" + n] + r["oppQ" + n]);
return mk === "hq" ? Math.max(...sums) : Math.min(...sums);
}
return NaN;
};
const ownOpp = (r, side) => {
const isA = side === "A";
if (mk === "h1") return isA ? [ r.h1, r.oh1 ] : [ r.oh1, r.h1 ];
if (mk === "h2") return isA ? [ r.h2, r.oh2 ] : [ r.oh2, r.h2 ];
if (mk === "h1_team_a") return isA ? [ r.h1, r.oh1 ] : [ r.oh1, r.h1 ];
if (mk === "h1_team_b") return isA ? [ r.oh1, r.h1 ] : [ r.h1, r.oh1 ];
const q = /^q([1-4])$/.exec(mk);
if (q) {
const n = Number(q[1]);
return isA ? [ r["q" + n], r["oppQ" + n] ] : [ r["oppQ" + n], r["q" + n] ];
}
const tq = /^q1_team_([ab])$/.exec(mk);
if (tq) return tq[1] === "a" ? isA ? [ r.q1, r.oppQ1 ] : [ r.oppQ1, r.q1 ] : isA ? [ r.oppQ1, r.q1 ] : [ r.q1, r.oppQ1 ];
if (mk === "hq" || mk === "lq") {
const sums = [ 1, 2, 3, 4 ].map(n => r["q" + n] + r["oppQ" + n]);
const bi = mk === "hq" ? sums.indexOf(Math.max(...sums)) : sums.indexOf(Math.min(...sums));
const on = r["q" + (bi + 1)], off = r["oppQ" + (bi + 1)];
return isA ? [ on, off ] : [ off, on ];
}
return [ r.myFT, r.oppFT ];
};
const quarterNo = /^q([1-4])/.exec(mk), need = /^h1/.test(mk) ? [ "h1", "oh1" ] : mk === "h2" ? [ "h2", "oh2" ] : quarterNo ? [ "q" + quarterNo[1], "oppQ" + quarterNo[1] ] : [ "q1", "q2", "q3", "q4", "oppQ1", "oppQ2", "oppQ3", "oppQ4" ];
const rows = side => (root[side]?.overall?.overallGameRows5 || []).filter(r => r && r.regulationScoreVerified === true && need.every(k => Number.isSafeInteger(r[k]) && r[k] >= 0) && Number.isFinite(value(r, side))).slice(0, take).map(r => {
const _oo = ownOpp(r, side);
return {
fixtureId: String(r.eventId),
timestamp: bbParseEventTimeMs(r.date),
value: value(r, side),
marketOwn: _oo[0],
marketOpp: _oo[1]
};
});
return {
A: rows("A"),
B: rows("B"),
h2h: null,
sameEventSample: true
};
}
function bbLast5LastOwnHalfRows(teamId, cut, limit) {
const root = typeof AppState !== "undefined" && AppState.context && AppState.context.data;
const side = teamId === "A" || teamId === "B" ? teamId : "";
if (!root || !side) return null;
const take = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Math.min((typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5), Math.floor(Number(limit))) : 5;
const rows = (root[side]?.overall?.overallGameRows5 || []).filter(r => r && Number.isSafeInteger(r.h1) && Number.isSafeInteger(r.oh1) && (!Number.isFinite(cut) || bbParseEventTimeMs(r.date) < cut)).slice(0, take);
return {
own: rows.map(r => ({
fixtureId: String(r.eventId),
timestamp: bbParseEventTimeMs(r.date),
value: r.h1
})),
allowed: rows.map(r => ({
fixtureId: String(r.eventId),
timestamp: bbParseEventTimeMs(r.date),
value: r.oh1
}))
};
}
