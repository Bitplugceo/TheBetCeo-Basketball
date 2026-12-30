/* PART of index.html. Inside , piece 1 of 15. */
(function(root) {
"use strict";
var LS_KEY = "BB_AUTOPARLAY_V1";
var S = null;
root.__apRunning = function() { return !!ctx.running; };
var ctx = {
want: false,
running: false,
wake: null,
loadedKey: "",
lastErr: "",
fullView: false,
showAllRows: false,
showAllDk: ""
};
function $(id) {
return document.getElementById(id);
}
function sleep(ms) {
return new Promise(function(r) {
setTimeout(r, ms);
});
}
function esc(s) {
return String(s == null ? "" : s).replace(/[&<>"']/g, function(c) {
return {
"&": "&amp;",
"<": "&lt;",
">": "&gt;",
'"': "&quot;",
"'": "&#39;"
}[c];
});
}
function fin(x) {
return typeof x === "number" && isFinite(x) || typeof x === "string" && x.trim() !== "" && isFinite(Number(x));
}
function clampInt(v, lo, hi, d) {
var n = parseInt(v, 10);
if (!isFinite(n)) return d;
return Math.max(lo, Math.min(hi, n));
}
async function waitFor(fn, timeoutMs, stepMs) {
var t0 = Date.now();
for (;;) {
var v = null;
try {
v = fn();
} catch (e) {
v = null;
}
if (v) return true;
if (Date.now() - t0 > timeoutMs) return false;
await sleep(stepMs || 150);
}
}
function withTimeout(p, ms) {
return Promise.race([ Promise.resolve(p), sleep(ms).then(function() {
return "__timeout__";
}) ]);
}
function dayKeyOf(offset) {
if (typeof getLocalDateKey === "function") return getLocalDateKey(offset);
var d = new Date;
d.setHours(12, 0, 0, 0);
d.setDate(d.getDate() + offset);
return "" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
}
function keyToOffset(key) {
var m = String(key || "").match(/^(\d{4})(\d{2})(\d{2})$/);
if (!m) return NaN;
var a = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0), b = new Date;
if (a.getMonth() !== Number(m[2]) - 1 || a.getDate() !== Number(m[3])) return NaN;
b.setHours(12, 0, 0, 0);
return Math.round((a - b) / 864e5);
}
function startMs(g) {
var vals = g ? [ g.eventDate, g.startTime, g.kickoffTime, g.scheduledAt ] : [];
for (var i = 0; i < vals.length; i++) {
var v = vals[i];
if (v == null || v === "") continue;
var text = String(v).trim();
if (/^(?:19|20)\d{6}$/.test(text) || /^\d{4}-\d{2}-\d{2}$/.test(text)) continue;
var hasClock = /^\d{10,13}$/.test(text) || /(?:T|\s)\d{1,2}:\d{2}/.test(text);
if (!hasClock) continue;
var t = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(v) : Date.parse(text);
if (!isFinite(t)) t = Date.parse(text.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/, "$1T$2"));
if (isFinite(t) && t > 0) return t;
}
return NaN;
}
var AP_KICKOFF_SAFETY_MS = 60 * 1e3;
function kickoffGate(g, providerData, nowValue) {
var now = nowValue != null && Number.isFinite(Number(nowValue)) ? Number(nowValue) : Date.now();
var stored = startMs(g);
if (!Number.isFinite(stored)) return {
ok: false,
reason: "kickoff time is missing or has no verified clock time"
};
if (stored <= now + AP_KICKOFF_SAFETY_MS) return {
ok: false,
reason: stored <= now ? "fixture has started" : "fixture is within the 60-second pre-match safety window"
};
var providerFields = providerData ? [ providerData.estimateStartTime, providerData.startTimestamp, providerData.startTime, providerData.eventDate, providerData.kickoffTime, providerData.commence_time ] : [];
var hasProviderTime = providerFields.some(function(v) {
return v != null && v !== "" && Number(v) !== 0;
});
var providerMs = NaN;
for (var pi = 0; pi < providerFields.length; pi++) {
var providerRaw = providerFields[pi];
if (providerRaw == null || providerRaw === "" || Number(providerRaw) === 0) continue;
var providerText = String(providerRaw).trim();
var providerHasClock = /^\d{10,13}$/.test(providerText) || /(?:T|\s)\d{1,2}:\d{2}/.test(providerText);
if (!providerHasClock) continue;
var parsedProviderTime = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(providerRaw) : Date.parse(providerText);
if (Number.isFinite(Number(parsedProviderTime)) && Number(parsedProviderTime) > 0) {
providerMs = Number(parsedProviderTime);
break;
}
}
if (hasProviderTime && !Number.isFinite(providerMs)) return {
ok: false,
reason: "provider kickoff is present but has no verified clock time"
};
if (Number.isFinite(providerMs)) {
if (providerMs <= now + AP_KICKOFF_SAFETY_MS) return {
ok: false,
reason: "provider kickoff is started or within the safety window"
};
if (Math.abs(providerMs - stored) > 6 * 60 * 60 * 1e3) return {
ok: false,
reason: "provider kickoff differs from the selected fixture by more than six hours"
};
return {
ok: true,
storedKickoff: stored,
providerKickoff: providerMs
};
}
return {
ok: true,
storedKickoff: stored,
providerKickoff: null
};
}
function fmtTime(g) {
var t = startMs(g);
if (!isFinite(t)) return "NaN";
try {
if (typeof bbFmt12Time === "function") return bbFmt12Time(new Date(t));
} catch (e) {}
var d = new Date(t), h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
return (h % 12 || 12) + ":" + m + (h >= 12 ? " PM" : " AM");
}
function freshCfg() {
return {
/* LOCKED NOTE #42: chosen by the owner, see LOCKED-NOTES.md. */
legs: 8,
day: 0,
leagues: [],
minGrade: "C",
rankBy: "WIN", ev: "OFF",
gradeAC: 1
};
}
function load(srcObj) {
var s = null;
if (srcObj && typeof srcObj === "object") s = srcObj; else {
try {
s = JSON.parse(localStorage.getItem(LS_KEY) || "null");
} catch (e) {
s = null;
}
}
if (!s || typeof s !== "object" || s.v !== 1) s = {
v: 1
};
s.cfg = Object.assign(freshCfg(), { gradeAC: s.cfg ? 0 : 1 }, s.cfg && typeof s.cfg === "object" ? s.cfg : {});
s.cfg.legs = clampInt(s.cfg.legs, 1, 50, 8);
s.cfg.day = s.cfg.day === 1 ? 1 : 0;
if (s.cfg.allReady === true) s.cfg.leagues = Array.isArray(s.cfg.hand) ? s.cfg.hand.slice() : [];
if (!Array.isArray(s.cfg.leagues)) s.cfg.leagues = [];
    s.cfg.leagues = s.cfg.leagues.filter(function (v, i, a) { return typeof v === "string" && v && a.indexOf(v) === i; });
/* a league that was deleted from the engine does not stay ticked on a phone that had chosen it */
s.cfg.leagues = s.cfg.leagues.filter(function(v) {
return typeof SR_LEAGUES !== "object" || !!SR_LEAGUES[v] || leagueLabel(v) !== v;
});
if (typeof bbIsExcludedWomenLeague === "function") s.cfg.leagues = s.cfg.leagues.filter(function(v) {
return !bbIsExcludedWomenLeague(v);
});
if (!s.cfg.gradeAC) {
s.cfg.minGrade = "C";
s.cfg.gradeAC = 1;
}
s.cfg.minGrade = s.cfg.minGrade === "A" || s.cfg.minGrade === "B" ? s.cfg.minGrade : "C";
/* Design: only the leagues ticked by hand are shown. A phone that used the old "All ready" gets its own leagues back, once. */
delete s.cfg.allReady;
delete s.cfg.hand;
delete s.cfg.skipNegEv;
delete s.cfg.skipNegEvPolicyVersion;
s.cfg.rankBy = [ "WIN", "TIME" ].includes(String(s.cfg.rankBy || "").toUpperCase()) ? String(s.cfg.rankBy).toUpperCase() : "WIN";
s.cfg.ev = SlipMix.level(s.cfg.ev);
delete s.cfg.onlyPriced; delete s.cfg.minOdds; delete s.cfg.priceDriftMode; delete s.cfg.maxAdverseDriftPct; delete s.odds;
if (!s.games || typeof s.games !== "object" || Array.isArray(s.games)) s.games = {};
s.run = Object.assign({
active: false,
discovered: {},
info: {}
}, s.run && typeof s.run === "object" ? s.run : {});
s.run.active = false;
if (!s.run.discovered || typeof s.run.discovered !== "object" || Array.isArray(s.run.discovered)) s.run.discovered = {};
if (!s.run.info || typeof s.run.info !== "object" || Array.isArray(s.run.info)) s.run.info = {};
var cutoff = dayKeyOf(-1);
    /* what was asked on days that are over goes too */
    [s.run.discovered, s.run.info].forEach(function (o) { Object.keys(o).forEach(function (k) { if (String(k).split("|").pop() < cutoff) delete o[k]; }); });
Object.keys(s.games).forEach(function(k) {
var g = s.games[k];
if (!g || !g.dayKey || String(g.dayKey) < cutoff || String(g.dayKey) > dayKeyOf(1)) delete s.games[k]; else if (["pending", "play", "noplay", "projection", "nodata", "noline", "error", "gone", "started"].indexOf(g.status) < 0) apWaitAgain(g);
});
apForMode(s);
return s;
}
/* Design: games filled in the other mode, or before this rule, are filled again: what the table shows always belongs to the mode on the button. Started games stay. */
/* a game made in the other mode is an ordinary game that waits again */
function apWaitAgain(g) {
g.status = "pending"; g.err = ""; g.best = null; g.alts = []; g.projections = []; g.__shadowFastCandidate = true;
[ "src", "light", "shadowBatchId", "shadowCapturedAtMs", "nPlays", "sidesTurned", "pub" ].forEach(function(k) { delete g[k]; });
}
function apForMode(s) {
if (s.rule === engineRule.tag()) return false;
Object.keys(s.games).forEach(function(k) {
var g = s.games[k];
if (!g || [ "play", "noplay", "projection" ].indexOf(g.status) < 0 || !(startMs(g) > Date.now())) return;
apWaitAgain(g);
});
s.rule = engineRule.tag(); s.lineRule = "main";
return true;
}
var IDB_NAME = "BB_AUTOPARLAY_DB", IDB_STORE = "kv", _idbP = null, _idbLatest = null, _idbT = null, _lsFailed = false;
function idbOpen() {
if (_idbP) return _idbP;
_idbP = new Promise(function(res, rej) {
try {
var rq = root.indexedDB.open(IDB_NAME, 1);
rq.onupgradeneeded = function() {
try {
rq.result.createObjectStore(IDB_STORE);
} catch (e) {}
};
rq.onsuccess = function() {
rq.result.onclose = function() { _idbP = null; };
res(rq.result);
};
rq.onerror = function() {
rej(rq.error || new Error("IndexedDB open failed"));
};
rq.onblocked = function() {
rej(new Error("IndexedDB blocked"));
};
} catch (e) {
rej(e);
}
});
_idbP.catch(function() {
_idbP = null;
});
return _idbP;
}
function idbPut(json) {
return idbOpen().then(function(db) {
return new Promise(function(res, rej) {
var tx = db.transaction(IDB_STORE, "readwrite");
tx.objectStore(IDB_STORE).put(json, LS_KEY);
tx.oncomplete = function() {
res();
};
tx.onerror = tx.onabort = function() {
rej(tx.error || new Error("IndexedDB write failed"));
};
});
});
}
function idbGet() {
return idbOpen().then(function(db) {
return new Promise(function(res, rej) {
var rq = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(LS_KEY);
rq.onsuccess = function() {
res(rq.result == null ? null : rq.result);
};
rq.onerror = function() {
rej(rq.error);
};
});
});
}
var _idbDirty = false, _idbTries = 0;
function idbFlush() {
_idbT = null;
var json = _idbLatest;
if (json == null) return;
idbPut(json).then(function() {
if (json === _idbLatest) _idbDirty = false;
_idbTries = 0;
if (_lsFailed && ctx.lastErr === "Could not save memory (storage full?)") ctx.lastErr = "";
}, function() {
if (_lsFailed) ctx.lastErr = "Could not save memory (storage full?)";
if (!_idbT) _idbT = setTimeout(idbFlush, Math.min(6e4, 2e3 * Math.pow(2, _idbTries++)));
});
}
