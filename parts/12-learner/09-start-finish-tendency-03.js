/* PART of index.html. */
function parseFinalScore(raw) {
if (raw == null || raw === "") return {
home: NaN,
away: NaN,
total: NaN,
raw: raw
};
if (typeof raw === "number") {
return Number.isSafeInteger(raw) && raw >= 0 ? {
home: NaN,
away: NaN,
total: raw,
raw: raw
} : {
home: NaN,
away: NaN,
total: NaN,
raw: raw
};
}
const s = String(raw).trim();
if (/^(tie|push)$/i.test(s)) return {
home: NaN,
away: NaN,
total: NaN,
raw: s,
tie: true
};
if (/^(home|away)$/i.test(s)) return {
home: NaN,
away: NaN,
total: NaN,
raw: s,
side: s.toLowerCase()
};
const m = s.match(/^(\d+)\s*[-–:]\s*(\d+)$/);
if (m) {
const home = Number(m[1]), away = Number(m[2]);
if (Number.isSafeInteger(home) && Number.isSafeInteger(away) && home >= 0 && away >= 0) return {
home: home,
away: away,
total: home + away,
raw: s
};
return {
home: NaN,
away: NaN,
total: NaN,
raw: s
};
}
if (/^\d+$/.test(s)) {
const n = Number(s);
if (Number.isSafeInteger(n) && n >= 0) return {
home: NaN,
away: NaN,
total: n,
raw: s
};
}
return {
home: NaN,
away: NaN,
total: NaN,
raw: s
};
}
