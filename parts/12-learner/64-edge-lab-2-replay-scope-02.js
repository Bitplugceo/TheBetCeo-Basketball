/* PART of index.html. Inside bbEdgeLabModule, piece 2 of 5. */
function computeScopes(rows, nowMs) {
var groups = new Map;
rows.forEach(function(r) {
var a = "lm|" + r.league + "|" + r.market, b = "gm||" + r.market, c = "lg|" + r.league + "|";
if (!groups.has(c)) groups.set(c, {
type: "lg",
league: r.league,
market: "",
rows: []
});
groups.get(c).rows.push(r);
if (!groups.has(a)) groups.set(a, {
type: "lm",
league: r.league,
market: r.market,
rows: []
});
if (!groups.has(b)) groups.set(b, {
type: "gm",
league: "",
market: r.market,
rows: []
});
groups.get(a).rows.push(r);
groups.get(b).rows.push(r);
});
var out = new Map;
groups.forEach(function(g, key) {
if (g.type === "lg") {
/* one row per game: markets of one game are one piece of evidence, not ten.
   A game counts WIN when more of its settled rows won than lost, LOSS the
   other way, PUSH when level. Thresholds unchanged. */
var byGame = new Map;
g.rows.forEach(function(r) {
var k = String(r.game || (r.league + "|" + r.t + "|" + r.settled)), a = byGame.get(k);
if (!a) { a = { league: r.league, market: "", game: k, w: 0, l: 0, settled: r.settled, t: r.t, cap: r.cap, pSum: 0, pN: 0 }; byGame.set(k, a); }
if (r.result === "WIN") a.w++; else if (r.result === "LOSS") a.l++;
a.settled = Math.max(a.settled, r.settled); a.cap = Math.max(a.cap, r.cap);
if (r.p != null) { a.pSum += r.p; a.pN++; }
});
g.rows = Array.from(byGame.values()).map(function(a) {
return { league: a.league, market: "", game: a.game, result: a.w > a.l ? "WIN" : a.l > a.w ? "LOSS" : "PUSH", settled: a.settled, t: a.t, cap: a.cap, p: a.pN ? a.pSum / a.pN : null };
});
}
g.rows.sort(function(x, y) {
return x.settled - y.settled || x.t - y.t || x.cap - y.cap;
});
var st = replayScope(g.rows, g.type === "lm" ? CFG.lm : g.type === "lg" ? CFG.lg || CFG.lm : CFG.gm, nowMs);
st.type = g.type;
st.league = g.league;
st.market = g.market;
st.key = key;
st.label = g.type === "lm" ? g.league.toUpperCase().replace(/_/g, " ") + " · " + label(g.market) : g.type === "lg" ? g.league.toUpperCase().replace(/_/g, " ") + " (whole league)" : label(g.market) + " (all leagues)";
st.stats = tally(st.status === "PAUSED" ? st.win : st.win.length ? st.win : g.rows.slice(-20));
st.shadowStats = tally(st.sh);
delete st.win;
delete st.sh;
out.set(key, st);
});
return out;
}
var RELEASE_KEY = "BB_EDGELAB_RELEASE_ALL_V1";
var RELEASE_ALL_EPOCH = 17961552e5;
var SCOPE_REL_KEY = "BB_EDGELAB_RELEASE_SCOPES_V1";
function releaseEpoch() {
var n = 0;
try {
n = Number(localStorage.getItem(RELEASE_KEY)) || 0;
} catch (e) {}
return Math.max(n, RELEASE_ALL_EPOCH);
}
function relStore() {
var o = {
rev: 0,
scopes: {}
};
try {
var raw = JSON.parse(localStorage.getItem(SCOPE_REL_KEY) || "null");
if (raw && typeof raw === "object" && raw.scopes && typeof raw.scopes === "object") {
o.rev = Number(raw.rev) || 0;
o.scopes = raw.scopes;
}
} catch (e) {}
return o;
}
function releaseScope(key) {
/* Owner manual release (Diana, 1 Jan 2027): reopen a paused league/market
now. Ledger rows settled before this moment stop counting for that scope,
so it starts fresh; shadow learning continues and auto-pause can
re-trigger on new evidence after the release. */
if (!key || typeof key !== "string") return null;
var o = relStore();
o.scopes[key] = Date.now();
o.rev = (Number(o.rev) || 0) + 1;
try {
localStorage.setItem(SCOPE_REL_KEY, JSON.stringify(o));
} catch (e) { return null; }
try { scopeCache.sig = ""; scopeCache.at = 0; } catch (_c) {}
return o;
}
var sigMemo = null;
function scopeSig() {
var s = alState(), batches = s && Array.isArray(s.batches) ? s.batches : [];
if (!(sigMemo && sigMemo.of === batches && sigMemo.n === batches.length && Date.now() - sigMemo.at >= 0 && Date.now() - sigMemo.at < 1000)) sigMemo = { of: batches, n: batches.length, at: Date.now(), sig: scopeSigNow(batches) };
return sigMemo.sig + "@" + releaseEpoch() + "@" + relStore().rev;
}
function scopeSigNow(batches) {
/* Design: each record gives a number; the numbers are added, so the order of the records does not count and nothing has to be sorted. */
var one = 0, two = 0, n = 0;
batches.forEach(function(b) {
if (!b) return;
var ms = Array.isArray(b.markets) ? b.markets : [], game = b.league + "|" + b.eventDateMs + "|" + b.eventDateVerified + "|" + b.eventIdVerified + "|" + b.eventIdentityVerified + "|" + b.homeAwayReversedWarning + "|" + (b.eventKey || b.eventId || "") + "|" + (b.capturedAtMs || "") + "|";
ms.forEach(function(m) {
if (!m) return;
var t = game + m.line + "|" + m.pushProbability + "|" + m.confidence + "|" + m.edge + "|" + (m.marketKey || "") + "|" + (m.decision || "") + "|" + (m.gateClass || "") + "|" + (m.side || "") + "|" + (m.result || "") + "|" + (m.settledAt || "") + "|" + (m.actualValue == null ? "" : m.actualValue) + "|" + (m.winProbability == null ? "" : m.winProbability);
var h1 = 3735928559, h2 = 1103547991;
for (var i = 0; i < t.length; i++) {
var c = t.charCodeAt(i);
h1 = Math.imul(h1 ^ c, 2654435761);
h2 = Math.imul(h2 ^ c, 1597334677);
}
one = one + (Math.imul(h1 ^ h1 >>> 15, 2246822519) >>> 0) >>> 0;
two = two + (Math.imul(h2 ^ h2 >>> 13, 3266489917) >>> 0) >>> 0;
n++;
});
});
return batches.length + "@" + n + "." + one.toString(16) + "." + two.toString(16);
}
