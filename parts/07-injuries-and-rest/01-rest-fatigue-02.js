/* PART of index.html. */
function bbRestFatigue(rows) {
const fin = v => bbStrictFinite(v);
const wilson = (w, n, z) => {
if (!n) return [ 0, 1 ];
const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), sd = z * Math.sqrt(Math.max(0, p * (1 - p) / n + z * z / (4 * n * n)));
return [ Math.max(0, (c - sd) / d), Math.min(1, (c + sd) / d) ];
};
const sideRest = (row, side, mk, roleA) => {
const m = row.features || row, sd = /team_a$/.test(mk) ? "TEAM A" : /team_b$/.test(mk) ? "TEAM B" : String(side || "").toUpperCase();
const a = fin(m.restDaysA) ? Number(m.restDaysA) : null, b = fin(m.restDaysB) ? Number(m.restDaysB) : null;
const picked = sd === "TEAM A" ? "A" : sd === "TEAM B" ? "B" : roleA !== "home" && roleA !== "away" ? "" : sd === "HOME" ? (roleA === "home" ? "A" : "B") : sd === "AWAY" ? (roleA === "home" ? "B" : "A") : "";
if (picked === "A") return {
rest: a,
opp: b
};
if (picked === "B") return {
rest: b,
opp: a
};
return {
rest: null,
opp: null
};
};
const label = rest => {
if (!fin(rest)) return "unknown";
const r = Number(rest);
if (r === 0) return "back-to-back";
if (r === 1) return "one-day-rest";
if (r <= 3) return "normal-rest";
return "long-rest";
};
const diffBand = (rest, opp) => {
if (!fin(rest) || !fin(opp)) return "unknown";
const d = Number(rest) - Number(opp);
if (d <= -2) return "rest-disadvantaged";
if (d >= 2) return "rest-advantaged";
return "rest-even";
};
const out = {
summary: null,
findings: []
};
const list = Array.isArray(rows) ? rows : [];
const buckets = {};
let totalRows = 0, restRows = 0;
list.forEach(r => {
const m = r && r.m ? r.m : null;
if (!r || !m) return;
const res = String(m.result || "").toUpperCase();
if (res !== "WIN" && res !== "LOSS") return;
if (!fin(r.line) || !fin(r.actual)) return;
totalRows++;
const side = String(m.side || "?").toUpperCase();
const lg = String(r.league || "?").toLowerCase();
const mk = String(r.mk || "").toLowerCase();
const sr = sideRest(m, side, mk, r.roleA);
if (!fin(sr.rest)) return;
restRows++;
const fat = label(sr.rest);
const diff = diffBand(sr.rest, sr.opp);
[ fat, diff ].forEach(segment => {
const key = lg + "|" + mk + "|" + side + "|" + segment;
const b = buckets[key] = buckets[key] || {
key: key,
league: lg,
market: mk,
side: side,
segment: segment,
n: 0,
wins: 0,
errSum: 0
};
b.n++;
if (res === "WIN") b.wins++;
if (fin(r.p0) && fin(r.actual)) b.errSum += Number(r.actual) - Number(r.p0);
});
});
if (!totalRows) return out;
const MIN_N = 10;
const entries = Object.keys(buckets).map(k => {
const b = buckets[k];
