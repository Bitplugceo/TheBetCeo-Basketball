/* PART of index.html. Inside installBBOmega, piece 8 of 19. */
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
