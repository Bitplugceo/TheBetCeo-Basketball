/* PART of index.html. */
/* LOCKED INPUT bbSportyDescMatch: owner order, do not change. */
function bbSportyDescMatch(m, kind, home, away) {
var d = String(m && (m.desc || m.name) || "").toLowerCase();
if ((/^q[1-4]$/.test(kind) || kind === "hq" || kind === "lq") && (bbSportyNameIn(d, home) || bbSportyNameIn(d, away))) return false;
if (kind === "q1a" || kind === "q1b") {
var dqTeam = d.replace(/[\u2013\u2014]/g, "-").replace(/\s+/g, " ").trim();
if (!/(?:1st|first) quarter|quarter\s*1|\bq1\b/.test(dqTeam) || !/(over\/under|total|o\/u)/.test(dqTeam) || /handicap|spread|odd|even|exact|race|margin|winner|highest|lowest|which|1x2/.test(dqTeam)) return false;
var hasHome = /\bhome\b|\bhome team\b/.test(dqTeam) || bbSportyNameIn(dqTeam, home);
var hasAway = /\baway\b|\baway team\b/.test(dqTeam) || bbSportyNameIn(dqTeam, away);
return kind === "q1a" ? hasHome && !hasAway : hasAway && !hasHome;
}
if (/^q[1-4]$/.test(kind)) {
var _dq = d.replace(/[\u2013\u2014]/g, "-").replace(/\s+/g, " ").trim();
var _mq = /^(?:(1st|first|2nd|second|3rd|third|4th|fourth)\s+quarter|quarter\s+([1-4])|q([1-4]))\s*[-:]?\s*(?:over\/under|total|o\/u|total points)$/.exec(_dq);
if (!_mq) return false;
var _ordMap = {
"1st": "1",
first: "1",
"2nd": "2",
second: "2",
"3rd": "3",
third: "3",
"4th": "4",
fourth: "4"
};
return (_ordMap[_mq[1]] || _mq[2] || _mq[3]) === kind.charAt(1);
}
if (kind === "h2") {
if (!d || !/(over\/under|total|o\/u)/.test(d) || /1st half|first half|\b1h\b|quarter|handicap|odd|even|exact|race|margin/.test(d)) return false;
return /2nd half|second half|\b2h\b/.test(d) && !/\bhome\b|\baway\b|\bteam\b/.test(d) && !bbSportyNameIn(d, home) && !bbSportyNameIn(d, away);
}
if (kind === "hq" || kind === "lq") {
if (!d || !/(over\/under|total|o\/u)/.test(d) || /odd|even|exact|race|margin|handicap|1x2|which|winner|half|\bhome\b|\baway\b|\bteam\b/.test(d)) return false;
return kind === "hq" ? /(highest|most)\s+scoring\s+quarter/.test(d) : /(lowest|least|fewest)\s+scoring\s+quarter/.test(d);
}
if (!d || !/(over\/under|total|o\/u)/.test(d) || /quarter|2nd half|second half|\b2h\b|handicap|odd|even|exact|race|margin/.test(d)) return false;
var h1 = /1st half|first half|\b1h\b/.test(d);
var hn = String(home || "").toLowerCase(), an = String(away || "").toLowerCase();
var isHome = /\bhome\b/.test(d) || hn && d.indexOf(hn) >= 0;
var isAway = /\baway\b/.test(d) || an && d.indexOf(an) >= 0;
if (kind === "ft") return !h1 && !isHome && !isAway;
if (kind === "h1") return h1 && !isHome && !isAway;
if (kind === "a") return !h1 && isHome && !isAway;
if (kind === "b") return !h1 && isAway && !isHome;
if (kind === "h1a") return h1 && isHome && !isAway;
if (kind === "h1b") return h1 && isAway && !isHome;
return false;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyIsExplicitFtHandicapLabel: owner order, do not change. */
function bbSportyIsExplicitFtHandicapLabel(value) {
var d = String(value || "").toLowerCase().replace(/[–—]/g, "-").replace(/[_/]+/g, " ").replace(/\s+/g, " ").trim();
if (!d || /\b(team|player|first|second|half|quarter|period|1h|2h|q[1-4])\b/.test(d)) return false;
return /\b(handicap|spread)\b/.test(d) && !/\b(?:set|map|inning)\b/.test(d);
}
/* END LOCKED INPUT */
