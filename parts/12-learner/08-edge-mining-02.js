/* PART of index.html. */
function bbEdgeMining(rows) {
const fin = v => bbStrictFinite(v);
const wilson = (w, n, z) => {
if (!n) return [ 0, 1 ];
const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), sd = z * Math.sqrt(Math.max(0, p * (1 - p) / n + z * z / (4 * n * n)));
return [ Math.max(0, (c - sd) / d), Math.min(1, (c + sd) / d) ];
};
const bandOf = line => {
if (!fin(line)) return "";
const L = Math.abs(Number(line));
return String(L < 20 ? Math.round(L) : Math.round(L / 5) * 5);
};
const venueOf = (side, roleA, mk) => {
const sd = String(side || "").toUpperCase();
const ra = String(roleA || "").toLowerCase();
if (sd === "HOME" || sd === "AWAY") return sd.toLowerCase();
if (sd === "TEAM A") return ra === "home" ? "home" : ra === "away" ? "away" : "";
if (sd === "TEAM B") return ra === "home" ? "away" : ra === "away" ? "home" : "";
if (!/team_[ab]$/.test(mk)) return "all venues";
const atHome = /team_a$/.test(mk) ? ra === "home" : ra === "away";
return ra === "home" || ra === "away" ? atHome ? "home-venue" : "away-venue" : "";
};
const out = {
summary: null,
findings: []
};
const list = Array.isArray(rows) ? rows : [];
const buckets = {};
let totalRows = 0;
list.forEach(r => {
const m = r && r.m ? r.m : null;
if (!r || !m) return;
const res = String(m.result || "").toUpperCase();
if (res !== "WIN" && res !== "LOSS") return;
if (!fin(r.line) || !fin(r.actual)) return;
const mk = String(r.mk || "").toLowerCase();
const side = String(m.side || "?").toUpperCase();
const lg = String(r.league || "?").toLowerCase();
const venue = venueOf(side, r.roleA, mk) || "unknown";
const band = bandOf(r.line) || "unknown";
const key = lg + "|" + mk + "|" + side + "|" + band + "|" + venue;
const b = buckets[key] = buckets[key] || {
key: key,
league: lg,
market: mk,
side: side,
band: band,
venue: venue,
n: 0,
wins: 0,
errSum: 0,
edgeSum: 0
};
b.n++;
totalRows++;
if (res === "WIN") b.wins++;
if (fin(r.p0) && fin(r.actual)) b.errSum += Number(r.actual) - Number(r.p0);
if (fin(m.edge)) {
b.edgeSum += Number(m.edge);
b.edgeN = (b.edgeN || 0) + 1;
}
});
if (!totalRows) return out;
const MIN_N = 10;
const entries = Object.keys(buckets).map(k => {
const b = buckets[k];
