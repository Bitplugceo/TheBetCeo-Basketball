/* PART of index.html. Inside , piece 2 of 15. */
function saveNow(keepStamp) {
var json;
try {
if (!keepStamp) S.savedAt = Date.now();
/* Design: a ready prediction is not saved a second time; its file stands in the phone's large storage and fills the table again. Only its best pick stays here, so the
   game is still in the table after it started. */
var own = {};
Object.keys(S.games).forEach(function(k) {
var g = S.games[k];
if (!g || g.src !== "shadow") own[k] = g; else if (g.best) own[k] = Object.assign({}, g, { alts: [ g.best ], projections: [], light: 1 });
});
json = JSON.stringify(Object.assign({}, S, { games: own }));
} catch (e) {
return;
}
try {
localStorage.setItem(LS_KEY, json);
_lsFailed = false;
} catch (e) {
_lsFailed = true;
}
_idbLatest = json;
_idbDirty = true;
_idbTries = 0;
if (!_idbT) _idbT = setTimeout(idbFlush, 300);
}
var _apSaveTimer = null, _apKeepStamp = true;
function save(keepStamp) {
if (!keepStamp) _apKeepStamp = false;
if (_apSaveTimer) return;
_apSaveTimer = setTimeout(function() {
_apSaveTimer = null;
var keep = _apKeepStamp;
_apKeepStamp = true;
saveNow(keep);
}, 350);
}
function flushSaveNow() {
if (_apSaveTimer) {
clearTimeout(_apSaveTimer);
_apSaveTimer = null;
var keep = _apKeepStamp;
_apKeepStamp = true;
saveNow(keep);
}
try {
if (_idbT || _idbDirty) {
clearTimeout(_idbT);
_idbT = null;
idbFlush();
}
} catch (e) {}
}
function hydrateFromIdb() {
idbGet().then(function(json) {
if (!json || !S || ctx.running) return;
var o = null;
try {
o = JSON.parse(json);
} catch (e) {
o = null;
}
if (!o || typeof o !== "object" || o.v !== 1 || !(Number(o.savedAt) > Number(S.savedAt || 0))) return;
S = load(o);
S.run.active = false;
save(true);
render();
apShowReady();
}).catch(function() {});
}
root.addEventListener && root.addEventListener("pagehide", flushSaveNow);
document.addEventListener && document.addEventListener("visibilitychange", function() {
if (document.visibilityState === "hidden") flushSaveNow();
});
var GRADE_RANK = {
A: 8,
B: 5,
C: 1
};
function gradeRank(g) {
var k = typeof bbNormalizeGradeLabel === "function" ? bbNormalizeGradeLabel(g) : String(g || "").trim().toUpperCase();
return GRADE_RANK[k] != null ? GRADE_RANK[k] : /^A[+-]?$/.test(k) ? 8 : /^B[+-]?$/.test(k) ? 5 : 0;
}
function usedLine(p) {
return fin(p.displayLineUsed) ? Number(p.displayLineUsed) : fin(p.line) ? Number(p.line) : NaN;
}
