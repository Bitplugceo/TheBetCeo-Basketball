/* PART of index.html. */
function bbQxLineSanity(mk, line, ftLineMkt, ftProj, league) {
line = Number(line);
if (!Number.isFinite(line)) return {
ok: false,
reason: "missing/invalid market line"
};
if (line < BB_QX.lineMin || line > BB_QX.lineMax) return {
ok: false,
reason: "line " + line + " outside " + BB_QX.lineMin + "-" + BB_QX.lineMax + " (not a combined-quarter total)"
};
var ot = Number(bbOtAllowance(league, "ft")) || 0;
var ft = Number(ftLineMkt) > 0 ? Number(ftLineMkt) - ot : Number(ftProj);
if (Number.isFinite(ft) && ft > 0) {
var avgQ = ft / 4;
if (/^q[1-4]$/i.test(String(mk)) && (line < avgQ * .6 || line > avgQ * 1.4)) return {
ok: false,
reason: String(mk).toUpperCase() + " line " + line + " is far from the average quarter (" + avgQ.toFixed(1) + ") - inconsistent with the FT line"
};
if (String(mk).toLowerCase() === "hq" && line <= avgQ) return {
ok: false,
reason: "Highest-quarter line " + line + " is not above the average quarter (" + avgQ.toFixed(1) + ") - inconsistent with the FT line"
};
if (String(mk).toLowerCase() === "lq" && line >= avgQ) return {
ok: false,
reason: "Lowest-quarter line " + line + " is not below the average quarter (" + avgQ.toFixed(1) + ") - inconsistent with the FT line"
};
}
return {
ok: true,
reason: ""
};
}
function bbQxThreshold(league) {
var _row = Number(bbLeagueEdgeTierValue(league, "hq", "play"));
if (Number.isFinite(_row) && _row > 0) return _row;
var base = Number(getLeagueEdgePointThreshold(league, "h1"));
if (!Number.isFinite(base) || base <= 0) base = 4;
return Math.max(BB_QX.thresholdFloor, Math.round(base * BB_QX.thresholdFactor * 10) / 10);
}
function bbSingleQuarterThreshold(league, marketKey) {
var _row = Number(bbLeagueEdgeTierValue(league, /^q1_team_[ab]$/i.test(String(marketKey || "")) ? "q1_team_a" : "q1", "play"));
if (Number.isFinite(_row) && _row > 0) return _row;
return Math.round(bbQxThreshold(league) * BB_QX.singleQuarterSpread * 10) / 10;
}
function bbQxActualFromQuarters(mk, qTotals) {
if (!Array.isArray(qTotals) || qTotals.length < 4) return NaN;
var raw = qTotals.slice(0, 4);
if (!raw.every(function(x) {
return bbStrictFinite(x);
})) return NaN;
var v = raw.map(Number);
if (!v.every(function(n) {
return Number.isFinite(n) && n >= 0;
})) return NaN;
var _mq = String(mk || "").toLowerCase();
if (/^q[1-4]$/.test(_mq)) return v[Number(_mq.charAt(1)) - 1];
if (_mq === "hq") return Math.max.apply(null, v);
if (_mq === "lq") return Math.min.apply(null, v);
return NaN;
}
function bbQxQuartersFromLinescores(lsH, lsA, getVal) {
var gv = typeof getVal === "function" ? getVal : function(v) {
if (v == null) return NaN;
var raw = typeof v === "object" ? v.value != null ? v.value : v.displayValue : v;
return bbStrictFinite(raw) ? Number(raw) : NaN;
};
if (!Array.isArray(lsH) || !Array.isArray(lsA) || lsH.length < 4 || lsA.length < 4) return null;
var out = [];
for (var i = 0; i < 4; i++) {
var rawH = gv(lsH[i]), rawA = gv(lsA[i]);
if (!bbStrictFinite(rawH) || !bbStrictFinite(rawA)) return null;
var h = Number(rawH), a = Number(rawA);
if (!Number.isFinite(h) || !Number.isFinite(a) || h < 0 || a < 0) return null;
out.push(h + a);
}
return out;
}
function bbQxQuartersFromCompetition(competition) {
var comps = competition && competition.competitors || [];
var home = comps.find(function(c) {
return c.homeAway === "home";
}) || comps[0], away = comps.find(function(c) {
return c.homeAway === "away";
}) || comps[1];
if (!home || !away) return null;
var lsH = home.linescores, lsA = away.linescores;
var quarters = bbQxQuartersFromLinescores(lsH || [], lsA || []);
if (!quarters) return null;
var parseScore = function(v) {
var raw = v && typeof v === "object" ? v.value != null ? v.value : v.displayValue : v;
return bbStrictFinite(raw) ? Number(raw) : NaN;
};
var linescoreTotal = function(rows) {
if (!Array.isArray(rows) || rows.length < 4) return NaN;
var total = 0;
for (var i = 0; i < rows.length; i++) {
var raw = rows[i] && typeof rows[i] === "object" ? rows[i].value != null ? rows[i].value : rows[i].displayValue : rows[i];
if (!bbStrictFinite(raw) || Number(raw) < 0) return NaN;
total += Number(raw);
}
return total;
};
var finalH = parseScore(home.score), finalA = parseScore(away.score);
var lineH = linescoreTotal(lsH), lineA = linescoreTotal(lsA);
if (!Number.isFinite(finalH) || !Number.isFinite(finalA) || finalH < 0 || finalA < 0 || !Number.isFinite(lineH) || !Number.isFinite(lineA) || lineH !== finalH || lineA !== finalA) return null;
return quarters;
}
var BB_QX_STORE_KEY = "BB_QX_STORE_V1";
var BB_QX_STORE_MEMORY = {
games: {},
teams: {}
};
var BB_QX_STORE_STATUS = {
backend: "localStorage",
persisted: true,
readError: null,
writeError: null,
lastWriteAt: null
};
/* games or teams of the store: only records of the right shape, each one copied */
function bbQxTake(into, from, isGame) {
if (!from || typeof from !== "object" || Array.isArray(from)) return;
Object.keys(from).forEach(function(id) {
var g = from[id], c = {};
if (id === "__proto__" || id === "constructor" || id === "prototype") return;
if (isGame) { if (!g || typeof g !== "object" || Array.isArray(g)) return; } else { into[id] = g; return; }
for (const k in g) { const v = g[k]; c[k] = v && typeof v === "object" ? JSON.parse(JSON.stringify(v)) : v; }
into[id] = c;
});
}
function bbQxStoreLoad() {
try {
var durableRaw = window.bbDurable && window.bbDurable.getBig ? window.bbDurable.getBig(BB_QX_STORE_KEY) : null;
var localRaw = null;
try {
localRaw = localStorage.getItem(BB_QX_STORE_KEY);
} catch (_ls) {}
var parseStore = function(raw) {
try {
if (!raw) return null;
var __m = window.__bbQxParseMemo || (window.__bbQxParseMemo = []);
for (var __i = 0; __i < __m.length; __i++) if (__m[__i].raw === raw) return __m[__i].val;
var v = JSON.parse(raw);
v = v && typeof v === "object" && !Array.isArray(v) ? v : null;
__m.unshift({
raw: raw,
val: v
});
if (__m.length > 3) __m.length = 3;
return v;
} catch (_e) {
return null;
}
};
/* Design: as long as no part of the store changed, the store that was put together last is used again. */
var last = bbQxStoreLoad.last;
if (last && last.of === BB_QX_STORE_MEMORY && last.ver === window.__bbQxVer && last.local === localRaw && last.durable === durableRaw) return BB_QX_STORE_MEMORY;
var sources = [ BB_QX_STORE_MEMORY, parseStore(localRaw), parseStore(durableRaw) ], out = {
games: {},
teams: {}
};
sources.forEach(function(src) {
if (!src) return;
Object.keys(src).forEach(function(k) { if (k !== "games" && k !== "teams") out[k] = src[k]; });
bbQxTake(out.games, src.games, true);
bbQxTake(out.teams, src.teams);
});
BB_QX_STORE_MEMORY = out;
bbQxStoreLoad.last = { of: out, ver: window.__bbQxVer, local: localRaw, durable: durableRaw };
BB_QX_STORE_STATUS.backend = durableRaw != null ? "IndexedDB" : "IndexedDB/localStorage migration";
BB_QX_STORE_STATUS.readError = null;
BB_QX_STORE_STATUS.persisted = !!(window.bbDurable && window.bbDurable.status && window.bbDurable.status().idbOk) || !!localRaw;
if (!window.__bbQxDurableReadScheduled && window.bbDurable && window.bbDurable.ready) {
window.__bbQxDurableReadScheduled = true;
window.bbDurable.ready().then(function() {
try {
var dr = window.bbDurable.getBig(BB_QX_STORE_KEY);
if (!dr) return;
var d = parseStore(dr);
if (!d) return;
var merged = {
games: {},
teams: {}
};
[ BB_QX_STORE_MEMORY, d ].forEach(function(src) {
Object.keys(src).forEach(function(k) { if (k !== "games" && k !== "teams") merged[k] = src[k]; });
bbQxTake(merged.games, src.games, true);
bbQxTake(merged.teams, src.teams);
});
BB_QX_STORE_MEMORY = merged;
BB_QX_STORE_STATUS.backend = "IndexedDB";
BB_QX_STORE_STATUS.persisted = true;
try {
if (typeof window.bbOmegaRefreshFacts === "function") window.bbOmegaRefreshFacts();
} catch (_e) {}
} catch (_e) {}
}).catch(function() {});
}
return BB_QX_STORE_MEMORY;
} catch (e) {
BB_QX_STORE_STATUS.backend = "memory";
BB_QX_STORE_STATUS.persisted = false;
BB_QX_STORE_STATUS.readError = String(e && e.message || e || "storage read failed");
return BB_QX_STORE_MEMORY;
}
}
/* Design: many games are saved one after the other; their writes of the whole store are collected for a short time. */
function bbQxFlushSoon() {
return new Promise(function(res) {
setTimeout(function() {
bbQxFlushSoon.p = null;
try { Promise.resolve(window.bbDurable.flushBig()).then(res, function() { res(false); }); } catch (_e) { res(false); }
}, 400);
});
}
function bbQxStoreSave(st) {
bbQxIndexInvalidate();
if (!st || typeof st !== "object" || Array.isArray(st)) {
BB_QX_STORE_STATUS.persisted = false;
BB_QX_STORE_STATUS.writeError = "invalid quarter store object";
BB_QX_STORE_STATUS.backend = "memory";
return false;
}
if (!st.games || typeof st.games !== "object" || Array.isArray(st.games)) st.games = {};
if (!st.teams || typeof st.teams !== "object" || Array.isArray(st.teams)) st.teams = {};
st.maxGames = 6e3;
var keys = Object.keys(st.games);
if (keys.length > 6e3) {
keys.sort(function(a, b) {
return (Number(st.games[a] && st.games[a].t) || 0) - (Number(st.games[b] && st.games[b].t) || 0);
});
keys.slice(0, keys.length - 6e3).forEach(function(k) {
delete st.games[k];
});
}
BB_QX_STORE_MEMORY = st;
var durableOk = false, durableReady = false, localOk = false, commitP = null;
try {
if (window.bbDurable && typeof window.bbDurable.setBig === "function") {
durableOk = window.bbDurable.setBig(BB_QX_STORE_KEY, JSON.stringify(st));
var ds = window.bbDurable.status && window.bbDurable.status();
durableReady = !!(ds && ds.idbOk);
if (durableOk && durableReady && typeof window.bbDurable.flushBig === "function") commitP = bbQxFlushSoon.p || (bbQxFlushSoon.p = bbQxFlushSoon());
}
} catch (_d) {}
if (commitP) {
BB_QX_STORE_STATUS.backend = "IndexedDB pending";
BB_QX_STORE_STATUS.persisted = null;
BB_QX_STORE_STATUS.readError = null;
BB_QX_STORE_STATUS.lastWriteAt = (new Date).toISOString();
commitP.then(function(committed) {
if (committed) {
BB_QX_STORE_STATUS.backend = "IndexedDB";
BB_QX_STORE_STATUS.persisted = true;
BB_QX_STORE_STATUS.readError = null;
BB_QX_STORE_STATUS.writeError = null;
BB_QX_STORE_STATUS.lastWriteAt = (new Date).toISOString();
} else {
let kept = false;
try { localStorage.setItem(BB_QX_STORE_KEY, JSON.stringify(BB_QX_STORE_MEMORY)); kept = true; } catch (_e) {}
BB_QX_STORE_STATUS.backend = kept ? "localStorage" : "memory";
BB_QX_STORE_STATUS.persisted = kept;
if (kept) BB_QX_STORE_STATUS.writeError = null;
else if (!BB_QX_STORE_STATUS.writeError) BB_QX_STORE_STATUS.writeError = "IndexedDB commit failed; no confirmed persistent copy.";
}
}).catch(function() {});
return true;
}
try {
localStorage.setItem(BB_QX_STORE_KEY, JSON.stringify(st));
localOk = true;
} catch (e) {
BB_QX_STORE_STATUS.writeError = String(e && e.message || e || "localStorage mirror full");
}
if (localOk) {
BB_QX_STORE_STATUS.backend = "localStorage";
BB_QX_STORE_STATUS.persisted = true;
BB_QX_STORE_STATUS.readError = null;
BB_QX_STORE_STATUS.lastWriteAt = (new Date).toISOString();
return true;
}
BB_QX_STORE_STATUS.backend = durableOk ? "IndexedDB pending hydration" : "memory";
BB_QX_STORE_STATUS.persisted = null;
if (!BB_QX_STORE_STATUS.writeError) BB_QX_STORE_STATUS.writeError = "No confirmed persistent storage backend is available yet.";
return false;
}
