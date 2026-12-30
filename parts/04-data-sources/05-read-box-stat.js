/* PART of index.html. */
function _parseMadeAttempted(raw) {
if (raw == null || raw === "") return {
made: NaN,
attempted: NaN
};
const s = String(raw).trim();
const m = s.match(/^(\d+(?:\.\d+)?)\s*[-/]\s*(\d+(?:\.\d+)?)$/);
if (m && +m[1] <= +m[2]) {
return {
made: parseFloat(m[1]),
attempted: parseFloat(m[2])
};
}
const n = /^\d+(?:\.\d+)?$/.test(s) ? Number(s) : NaN;
return {
made: NaN,
attempted: bbStrictFinite(n) ? n : NaN
};
}
function _readBoxStat(sMap, aliases) {
if (!sMap || typeof sMap !== "object") return NaN;
const keys = Object.keys(sMap);
const read = function(raw) {
if (raw == null || raw === "") return NaN;
const pair = _parseMadeAttempted(raw);
if (bbStrictFinite(pair.attempted) && pair.attempted >= 0) return pair.attempted;
if (bbStrictFinite(pair.made) && pair.made >= 0) return pair.made;
return NaN;
};
for (let i = 0; i < aliases.length; i++) {
const a = aliases[i];
if (sMap[a] != null && sMap[a] !== "") {
const n = read(sMap[a]);
if (Number.isFinite(n)) return n;
}
}
for (let i = 0; i < aliases.length; i++) {
const want = String(aliases[i]).toLowerCase();
const found = keys.find(function(k) {
return String(k).toLowerCase() === want;
});
if (found != null && sMap[found] != null && sMap[found] !== "") {
const n = read(sMap[found]);
if (Number.isFinite(n)) return n;
}
}
for (let i = 0; i < aliases.length; i++) {
const want = String(aliases[i]).toLowerCase();
if (want.length < 3) continue;
const found = keys.find(function(k) {
/* "threePointFieldGoals…" and "teamTurnovers" hold the words, but they are other numbers */
const name = String(k).toLowerCase();
return (name === want + "pergame" || name === "avg" + want) && !/^(?:threepoint|team)/.test(name);
});
if (found != null && sMap[found] != null && sMap[found] !== "") {
const n = read(sMap[found]);
if (Number.isFinite(n)) return n;
}
}
return NaN;
}
