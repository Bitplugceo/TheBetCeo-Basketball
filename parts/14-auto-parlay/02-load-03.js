/* PART of index.html. Inside , piece 1 of 15. */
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
delete s.cfg.ev;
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
