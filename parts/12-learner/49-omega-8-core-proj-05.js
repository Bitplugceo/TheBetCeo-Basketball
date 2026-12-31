/* PART of index.html. Inside installBBOmega, piece 8 of 19. */
function coreProj(s, wOff, hCap, rho, marketKey) {
const r = Number.isFinite(Number(rho)) && Number(rho) > 0 ? Number(rho) : 1;
const wavg = (a, n) => {
const v = (Array.isArray(a) ? a.slice(0, n) : []).filter(x => Number.isFinite(x) && x >= 0);
if (!v.length) return NaN;
if (r === 1) return v.reduce((x, y) => x + y, 0) / v.length;
let ws = 0, vs = 0;
v.forEach((x, i) => {
const w = Math.pow(r, i);
ws += w;
vs += w * x;
});
return vs / ws;
};
const avg = a => wavg(a, typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5);
const _win = typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5, _mkey = r + "|" + _win;
const _vals = s ? [ s.aS, s.aA, s.bS, s.bA ].map(x => Array.isArray(x) ? x.join(",") : "").join("|") : "";
let _memo = s && typeof s === "object" && _bbCoreProjMemo ? _bbCoreProjMemo.get(s) : null, _hit = null;
if (_memo && _memo.aS === s.aS && _memo.aA === s.aA && _memo.bS === s.bS && _memo.bA === s.bA && _memo.vals === _vals) _hit = _memo.v[_mkey]; else _memo = null;
let aS, aA, bS, bA;
if (_hit) {
aS = _hit[0];
aA = _hit[1];
bS = _hit[2];
bA = _hit[3];
} else {
aS = avg(s.aS);
aA = avg(s.aA);
bS = avg(s.bS);
bA = avg(s.bA);
if (s && typeof s === "object" && _bbCoreProjMemo) {
if (!_memo) {
_memo = { aS: s.aS, aA: s.aA, bS: s.bS, bA: s.bA, vals: _vals, v: {} };
_bbCoreProjMemo.set(s, _memo);
}
_memo.v[_mkey] = [ aS, aA, bS, bA ];
}
}
if (![ aS, aA, bS, bA ].every(Number.isFinite)) return NaN;
let A = wOff * aS + (1 - wOff) * bA, B = wOff * bS + (1 - wOff) * aA;
const met = bbMeetPairs(s), hn = met.aH.length;
if (hn >= 3) {
const hs = hCap * (hn / (hn + 5));
A = (1 - hs) * A + hs * mean(met.aH.slice(0, Math.min(5, hn)));
B = (1 - hs) * B + hs * mean(met.bH.slice(0, Math.min(5, hn)));
}
const mk = String(marketKey || "ft").toLowerCase();
if (/_team_a$/.test(mk) || mk === "team_a") return A;
if (/_team_b$/.test(mk) || mk === "team_b") return B;
if (mk === "winner" || mk === "handicap") return A - B;
return A + B;
}
