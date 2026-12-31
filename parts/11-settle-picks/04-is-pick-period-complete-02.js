/* PART of index.html. */
function isPickPeriodComplete(marketName, currentPeriod, isHalfTime, isGameFinal, regulationPeriods, periodClock, statusText) {
const marketKey = String(marketName || "").trim().toLowerCase();
const key = String(marketKey || "").toLowerCase();
const isPeriodMarket = key === "h1" || key.startsWith("h1_") || key === "hq" || key === "lq" || /^q[1-4]$/.test(key) || /^q1_team_[ab]$/.test(key);
const regP = Number(regulationPeriods);
if (isPeriodMarket && regP !== 2 && regP !== 4) return false;
if ((key === "hq" || key === "lq" || /^q[1-4]$/.test(key) || /^q1_team_[ab]$/.test(key)) && regP !== 4) return false;
if (isGameFinal) return true;
const p = Number(currentPeriod || 0);
const clock = String(periodClock || "").trim();
const clockAtZero = /^(?:0(?:\.0+)?|00?:00|0:00)$/.test(clock);
const statusBlob = String(statusText || "").toUpperCase();
const explicitBreak = /END[_ ]?PERIOD|END OF (?:THE )?(?:FIRST|1ST|Q1|SECOND|2ND|Q2|THIRD|3RD|Q3|QUARTER|PERIOD|HALF)|HALFTIME|HALF TIME|INTERMISSION/.test(statusBlob);
const periodHasEnded = clockAtZero || explicitBreak;
if (marketKey === "h1" || marketKey === "h1_team_a" || marketKey === "h1_team_b") {
if (regP === 2) return p >= 2 || !!isHalfTime || p === 1 && periodHasEnded;
return p >= 3 || !!isHalfTime || p === 2 && periodHasEnded;
}
const _qEarly = /^q([1-3])$/.exec(key);
if (_qEarly) {
const _n = Number(_qEarly[1]);
return p > _n || p === _n && periodHasEnded || _n <= 2 && !!isHalfTime && p >= 2;
}
if (/^q1_team_[ab]$/.test(key)) return p > 1 || p === 1 && periodHasEnded;
if (key === "hq" || key === "lq" || key === "q4") return p > regP;
if (key === "h2") {
if (regP !== 2 && regP !== 4) return false;
return p > regP || p === regP && periodHasEnded;
}
return false;
}
