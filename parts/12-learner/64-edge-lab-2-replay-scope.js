/* PART of index.html. Inside bbEdgeLabModule, piece 2 of 5. */
function replayScope(rows, cfg, nowMs) {
var st = {
status: "ACTIVE",
pausedAt: null,
reason: "",
pauses: 0,
reopens: 0,
played: 0,
held: 0,
sh: [],
decidedTotal: 0,
note: ""
};
winReset(st);
function shDecided(sh) {
var n = 0;
for (var i = 0; i < sh.length; i++) if (sh[i].result !== "PUSH") n++;
return n;
}
var coolMs = CFG.cooldownDays * DAY;
st.probationUsed = false;
var postProb = null;
rows.forEach(function(r) {
if (r.result !== "PUSH") st.decidedTotal++;
if (st.status === "PAUSED" && r.settled - st.pausedAt > coolMs && shDecided(st.sh) < CFG.resumeMin && !st.probationUsed) {
st.status = "ACTIVE";
winReset(st);
st.sh = [];
st.note = "probation after " + CFG.cooldownDays + " days";
st.reopens++;
st.probationUsed = true;
postProb = [];
}
if (st.status === "ACTIVE") {
st.played++;
winPush(st, r);
if (postProb && r.result !== "PUSH") {
postProb.push(r);
if (postProb.length >= CFG.resumeMin) {
var pw = postProb.filter(function(x) { return x.result === "WIN"; }).length;
if (pw / postProb.length >= CFG.minWin) st.probationUsed = false;
postProb = null;
}
}
var why = triggerFromState(st, cfg);
if (why) {
st.status = "PAUSED";
st.pausedAt = r.settled;
st.reason = why;
st.pauses++;
st.sh = [];
st.note = "";
}
} else {
st.held++;
st.sh.push(r);
if (st.sh.length >= CFG.resumeMin && recoverCheck(st.sh)) {
st.status = "ACTIVE";
winReset(st);
st.sh = [];
st.reopens++;
st.note = "recovered";
st.reason = "";
st.probationUsed = false;
postProb = null;
}
}
});
if (st.status === "PAUSED" && nowMs - st.pausedAt > coolMs) {
if (shDecided(st.sh) < CFG.resumeMin && !st.probationUsed) {
st.status = "ACTIVE";
st.reopens++;
winReset(st);
st.sh = [];
st.note = "probation after " + CFG.cooldownDays + " days";
st.probationUsed = true;
} else if (shDecided(st.sh) < CFG.resumeMin) st.note = "still paused after " + CFG.cooldownDays + " days: its one probation was already used and lost again; it reopens only when " + CFG.resumeMin + " shadow picks show a recovery (" + shDecided(st.sh) + " so far)";
else st.note = "still paused after " + CFG.cooldownDays + " days: its " + shDecided(st.sh) + " shadow picks have not shown a recovery";
}
delete st.wDec;
return st;
}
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
var scopeCache = {
sig: "",
at: 0,
map: new Map
};
var asyncRefresher = null;
function scopes(force) {
var s = alState(), sig = scopeSig(), now = Date.now();
if (!force && scopeCache.sig === sig && now - scopeCache.at < 9e4) return scopeCache.map;
var had = parseInt(scopeCache.sig, 10) || 0, has = parseInt(sig, 10) || 0;
if (!force && scopeCache.at && asyncRefresher && had * 10 >= has * 9) {
try {
asyncRefresher();
} catch (_e) {}
return scopeCache.map;
}
var map = new Map;
try {
map = computeScopes(ledgerRows(s), now);
} catch (e) {
try {
console.warn("edge-lab scopes failed", e);
} catch (_e) {}
scopeCache = { sig: "", at: 0, map: scopeCache.good ? scopeCache.map : new Map, good: scopeCache.good === true, error: true };
return scopeCache.map;
}
scopeCache = {
sig: sig,
at: now,
map: map,
good: true
};
return map;
}
function pauseFor(league, market) {
/* Design: as long as the learner's records are not there yet, nobody knows which league or market is on hold, so nothing is given out as a pick. The run waits for them, and the storage gives up after 7 seconds, so this never lasts. */
var ls = alState();
if (!ls || ls.dbStatus === "opening") return {
paused: true,
scope: "learner-not-loaded",
label: "Learner records",
reason: "not loaded yet: picks are held as NO PLAY (shadow) until the learner's records arrive, so a paused league or market cannot give a real pick before they load"
};
var mk = lc(market), lg = lc(league) || "unknown", map = scopes(false);
if (scopeCache.error && !scopeCache.good) return {
paused: true,
scope: "unknown",
label: "Auto-pause",
reason: "it could not be worked out, so picks are held as NO PLAY until it can"
};
var lm = map.get("lm|" + lg + "|" + mk), gm = map.get("gm||" + mk), lgs = map.get("lg|" + lg + "|"), young = typeof window === "object" && window.bbNewLeagues ? window.bbNewLeagues.hold(lg, lgs && lgs.decidedTotal) : null;
if (young) return { paused: true, scope: "lg|" + lg + "|", label: "This league", reason: young };
if (lm && lm.status === "PAUSED") return {
paused: true,
scope: lm.key,
label: lm.label,
reason: lm.reason
};
if (lgs && lgs.status === "PAUSED") return {
paused: true,
scope: lgs.key,
label: lgs.label,
reason: lgs.reason
};
if (gm && gm.status === "PAUSED" && !(lm && lm.decidedTotal >= CFG.lm.min && lm.status === "ACTIVE")) return {
paused: true,
scope: gm.key,
label: gm.label,
reason: gm.reason
};
return {
paused: false
};
}
/* Design: Auto-pause stays live: a paused league or market is still predicted, and its picks are published as NO PLAY. */
function applyGate(p, league) {
try {
if (!p || typeof p !== "object") return false;
var pk = String(p.pick || "").trim().toUpperCase();
if (!pk || pk === "NAN" || pk === "—") return false;
var mk = lc(p.marketKey);
if (!mk) return false;
var st = pauseFor(league || p.league, mk);
if (!st.paused) return false;
if (pk === "NO PLAY") {
p.autoPauseInfo = st.label + " is on hold (" + st.reason + ")"; p.autoPauseReason = st.reason;
var also = "Also auto-paused: " + p.autoPauseInfo + ".";
[ "noPlayReason", "whyPick" ].forEach(function(f) { var t = String(p[f] || ""); if (t.indexOf("Also auto-paused:") < 0) p[f] = (t ? t + " " : "") + also; });
return false;
}
p.blockedPick = p.pick;
p.bbALOriginalPick = p.pick;
p.autoPaused = true;
p.autoPauseScope = st.scope;
p.autoPauseReason = st.reason;
var why = "Auto-paused: " + st.label + " is on hold (" + st.reason + "). It reopens by itself once it recovers.";
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, why); else {
p.pick = "NO PLAY";
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
p.noPlayReason = why;
p.whyPick = why;
p.isLock = false;
p.lockRestricted = true;
}
p.status = "NO PLAY";
p.noPlay = true;
p.winProbability = null;
p.isLock = false;
return true;
} catch (e) {
if (p && p.pick !== "NO PLAY") {
p.pick = p.displayPick = p.status = "NO PLAY";
p.noPlay = true;
p.noPlayReason = p.whyPick = "The auto-pause check did not work, so there is no pick.";
p.winProbability = null;
}
return false;
}
}
