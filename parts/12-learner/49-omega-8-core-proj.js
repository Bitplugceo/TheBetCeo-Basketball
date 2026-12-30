/* PART of index.html. Inside installBBOmega, piece 8 of 19. */
function applyLabResult(res) {
S.lab.last = res;
S.lab.lastRunAt = nowMs();
S.lab.history.unshift({
at: res.at,
status: res.status,
rows: res.rows
});
S.lab.history = S.lab.history.slice(0, 20);
const prevStatus = S.cfg.status;
if (res.best && res.status === "ARMED") {
const th = res.best.th;
S.cfg = Object.assign(S.cfg, {
status: res.status,
wm: th.wm,
evK: th.evK,
k: res.best.k,
half: res.best.half,
trapP: th.trapP,
provenAt: res.at,
holdout: res.best.hold,
train: res.best.train,
ci: res.best.ci,
ablation: res.best.ablation,
note: res.note
});
} else {
S.cfg = Object.assign(S.cfg, {
status: res.status === "GATHERING" ? "OFF" : res.status,
wm: 0,
trapP: 0,
note: res.note,
holdout: null,
ci: null
});
}
if (prevStatus !== S.cfg.status) log("Policy lab: " + prevStatus + " → " + S.cfg.status + ". " + res.note);
save();
}
const SID = function() {
const out = {};
const add = (mk, p, h2) => {
out[mk] = {
aS: "a" + p + "Scored",
aA: "a" + p + "Allowed",
bS: "b" + p + "Scored",
bA: "b" + p + "Allowed",
aH: h2 ? "a" + h2 : null,
bH: h2 ? "b" + h2 : null
};
};
add("ft", "FT", "FTH2H");
add("h1", "1H", "1HH2H");
add("h2", "2H", "2HH2H");
[ 1, 2, 3, 4 ].forEach(q => add("q" + q, "Q" + q, "Q" + q + "H2H"));
add("team_a", "FT", null);
add("team_b", "FT", null);
add("h1_team_a", "1H", null);
add("h1_team_b", "1H", null);
add("q1_team_a", "Q1", null);
add("q1_team_b", "Q1", null);
add("winner", "FT", "FTH2H");
add("handicap", "FT", "FTH2H");
return out;
}();
const wholeSeries = str => String(str || "").split(/[\s,;]+/).filter(Boolean).every(v => /^\d+$/.test(v) && Number(v) <= 300) ? parseSeries(str) : [];
const parseSeries = str => String(str || "").split(/[\s,;]+/).filter(Boolean).map(Number).filter(v => Number.isFinite(v) && v >= 0).slice(0, 10);
function captureSeries() {
const o = {};
Object.keys(SID).forEach(mk => {
const s = {};
Object.keys(SID[mk]).forEach(k => {
const id = SID[mk][k];
const el = id ? document.getElementById(id) : null;
s[k] = wholeSeries(el ? el.value : "");
});
o[mk] = s;
});
return o;
}
const bbOmegaNormTeamName = v => String(v || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
let _bbOmegaQxSeriesCache = null;
function bbOmegaQxSeriesIndex() {
const now = nowMs();
if (_bbOmegaQxSeriesCache && now - _bbOmegaQxSeriesCache.at < 6e5) return _bbOmegaQxSeriesCache.idx;
const idx = {
games: []
};
try {
const store = typeof bbQxStoreLoad === "function" ? bbQxStoreLoad() : null;
const teams = store && store.teams || {};
const nm = id => String(teams[id] != null ? teams[id] : "");
Object.keys(store && store.games || {}).forEach(k => {
const g = store.games[k];
if (!g || g.rv !== true) return;
const t = Number(g.t) > 0 ? Number(g.t) * 1e3 : NaN;
if (!Number.isFinite(t)) return;
const reg = typeof bbQxRegOnlyRecord === "function" ? bbQxRegOnlyRecord(g, g.utn) : null;
if (!reg) return;
idx.games.push({
t: t,
lg: String(g.utn != null ? g.utn : "").trim().toLowerCase(),
hn: bbOmegaNormTeamName(nm(g.hKey) || nm(g.h)),
an: bbOmegaNormTeamName(nm(g.aKey) || nm(g.a)),
hr: Number(reg.hr),
ar: Number(reg.ar),
hp: reg.hp.map(Number),
ap: reg.ap.map(Number)
});
});
} catch (_e) {}
_bbOmegaQxSeriesCache = {
at: now,
idx: idx
};
return idx;
}
function bbOmegaQxPeriodPts(e, side, mk) {
const mks = String(mk || "ft");
let base = "ft";
if (/^h1/.test(mks)) base = "h1"; else if (/^h2/.test(mks)) base = "h2"; else {
const qm = /^q([1-4])(?:$|_)/.exec(mks);
if (qm) base = "q" + qm[1];
}
const per = side === "h" ? e.hp : e.ap;
const full = side === "h" ? e.hr : e.ar;
if (base === "ft" && Number.isFinite(full) && full >= 0) return full;
const arr = Array.isArray(per) ? per : [];
if (!arr.every(v => Number.isFinite(v) && v >= 0)) return null;
if (base === "ft") {
return arr.length >= 4 ? arr.reduce((x, y) => x + y, 0) : null;
}
if (base === "h1") return arr.length === 2 ? arr[0] : arr.length === 4 ? arr[0] + arr[1] : null;
if (base === "h2") return arr.length === 2 ? arr[1] : arr.length === 4 ? arr[2] + arr[3] : null;
const qi = Number(base.slice(1)) - 1;
return arr.length === 4 ? arr[qi] : null;
}
function bbOmegaQxSeriesFor(b, mk) {
try {
const evMs = Number(b && b.eventDateMs);
if (!Number.isFinite(evMs) || evMs <= 0) return null;
const capMs = Number(b.capturedAtMs);
const cutoff = Number.isFinite(capMs) && capMs > 0 ? Math.min(evMs, capMs - 3.5 * MS_H) : evMs;
const fA = b.fixtureMeta || {};
const nameA = b.teamAName || fA.teamAName || fA.homeTeamName || b.homeTeam || "";
const nameB = b.teamBName || fA.teamBName || fA.awayTeamName || b.awayTeam || "";
const an = bbOmegaNormTeamName(nameA), bn = bbOmegaNormTeamName(nameB);
if (!an || !bn || an === bn) return null;
const lg = String(b.league || "").trim().toLowerCase();
const idx = bbOmegaQxSeriesIndex();
const side = team => {
const arr = [];
idx.games.forEach(e => {
if (e.t >= cutoff) return;
if (lg && e.lg && e.lg !== lg) return;
let pts = null, opp = null;
if (e.hn === team) {
pts = bbOmegaQxPeriodPts(e, "h", mk);
opp = bbOmegaQxPeriodPts(e, "a", mk);
} else if (e.an === team) {
pts = bbOmegaQxPeriodPts(e, "a", mk);
opp = bbOmegaQxPeriodPts(e, "h", mk);
}
if (pts == null || opp == null) return;
arr.push({
t: e.t,
pts: pts,
opp: opp
});
});
arr.sort((x, y) => y.t - x.t);
return arr.slice(0, typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10);
};
const A = side(an), B = side(bn);
if (A.length < 3 || B.length < 3) return null;
return {
aS: A.map(x => x.pts),
aA: A.map(x => x.opp),
bS: B.map(x => x.pts),
bA: B.map(x => x.opp),
aH: [],
bH: [],
src: "qx-store"
};
} catch (_e) {
return null;
}
}
function extractSeries(b, mk, m) {
const sound = l => Array.isArray(l) && l.length >= 3 && l.every(v => Number.isFinite(v) && v >= 0);
let s = null;
try {
if (b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series[mk]) {
const st0 = b.omegaCtx.series[mk];
const fourOk0 = st0 && [ "aS", "aA", "bS", "bA" ].every(k => sound(st0[k]));
const mismatch0 = m && m.repairedInputs && m.repairedInputs.status === "MISMATCH_CORRECTED";
if (fourOk0 && !mismatch0) s = Object.assign({}, st0, bbMeetPairs(st0), {
src: "captured"
});
}
} catch (_e) {}
if (!s) try {
if (m && m.repairedInputs && Number(m.repairedInputs.version) >= 1 && m.repairedInputs.complete === true && m.repairedInputs.source === "facts_store" && ((m.repairedInputs.period || "ft") === "ft" && [ "ft", "team_a", "team_b", "winner", "handicap" ].indexOf(mk) >= 0 || m.repairedInputs.period === "h1" && [ "h1", "h1_team_a", "h1_team_b" ].indexOf(mk) >= 0)) {
const ri = m.repairedInputs, tA = ri.teamA || {}, tB = ri.teamB || {};
const ok = v => Array.isArray(v) && v.length >= 3 && v.every(x => Number(x) > 0);
if (ok(tA.scored) && ok(tA.allowed) && ok(tB.scored) && ok(tB.allowed)) s = {
aS: tA.scored.filter(Number.isFinite),
aA: tA.allowed.filter(Number.isFinite),
bS: tB.scored.filter(Number.isFinite),
bA: tB.allowed.filter(Number.isFinite),
aH: [],
bH: [],
src: "repaired"
};
}
} catch (_eR) {}
if (!s) try {
const vi = b.sourceSnapshots && b.sourceSnapshots.visibleModelInputs;
if (Array.isArray(vi)) {
const by = {};
vi.forEach(x => {
if (x && x.id) by[x.id] = x.value;
});
const sp = {};
Object.keys(SID[mk]).forEach(k => {
sp[k] = SID[mk][k] ? wholeSeries(by[SID[mk][k]]) : [];
});
sp.src = "inputs";
s = sp;
}
} catch (_e) {}
const full = s && [ "aS", "aA", "bS", "bA" ].every(k => sound(s[k]));
if (full) return s;
try {
const q = bbOmegaQxSeriesFor(b, mk);
if (q) return q;
} catch (_eQ) {}
return s || null;
}
var _bbCoreProjMemo = typeof WeakMap === "function" ? new WeakMap : null;
/* the earlier meetings of a series where both scores are real */
function bbMeetPairs(s) {
const a = Array.isArray(s && s.aH) ? s.aH : [], b = Array.isArray(s && s.bH) ? s.bH : [], ok = a.map((v, i) => [ v, b[i] ]).filter(p => p.every(v => Number.isFinite(v) && v >= 0));
return { aH: ok.map(p => p[0]), bH: ok.map(p => p[1]) };
}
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
const avg = a => wavg(a, typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10);
const _win = typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10, _mkey = r + "|" + _win;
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
A = (1 - hs) * A + hs * mean(met.aH.slice(0, Math.min(10, hn)));
B = (1 - hs) * B + hs * mean(met.bH.slice(0, Math.min(10, hn)));
}
const mk = String(marketKey || "ft").toLowerCase();
if (/_team_a$/.test(mk) || mk === "team_a") return A;
if (/_team_b$/.test(mk) || mk === "team_b") return B;
if (mk === "winner" || mk === "handicap") return A - B;
return A + B;
}
