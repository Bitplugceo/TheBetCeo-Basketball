/* PART of index.html. Inside , piece 3 of 15. */
function buildTrackRecord(picks) {
var T = {
M: {},
LM: {},
LMD: {},
n: 0
};
function add(map, key, won, mp) {
var r = map[key] || (map[key] = {
n: 0,
w: 0,
mp: 0
});
r.n++;
r.w += won;
r.mp += mp;
}
(Array.isArray(picks) ? picks : []).forEach(function(p) {
if (!p || typeof p !== "object") return;
var res = String(p.resultStatus || p.engineResultStatus || "").toLowerCase();
if (res !== "win" && res !== "loss") return;
if (!fin(p.winProbability) || p.bbCentreOn === true) return; /* the record corrects the old chances only */
var pw = Number(p.winProbability);
if (pw > 1 && pw < 100) pw = pw / 100;
if (!(pw > 0 && pw < 1)) return;
var push = fin(p.pushProbability) ? Number(p.pushProbability) : 0;
var mp = push >= 0 && push < 1 ? Math.min(1, pw / (1 - push)) : pw;
var mk = String(p.marketKey || "").toLowerCase();
if (!mk) return;
var lg = normLg(p.league), dir = sideDir(p.side), won = res === "win" ? 1 : 0;
add(T.M, mk, won, mp);
add(T.LM, lg + "|" + mk, won, mp);
add(T.LMD, lg + "|" + mk + "|" + dir, won, mp);
T.n++;
});
return T;
}
function readTrackedPicks() {
var list = [];
try {
var st = typeof AppState !== "undefined" && AppState && AppState.tracker && AppState.tracker.state || null;
if (st) list = [].concat(Array.isArray(st.activePicks) ? st.activePicks : [], Array.isArray(st.archivedPicks) ? st.archivedPicks : []);
} catch (e) {
list = [];
}
var seen = {}, uniq = [];
list.forEach(function(p) {
if (!p) return;
var k = String(p.pickId || p.signature || "");
if (k) {
if (seen[k]) return;
seen[k] = 1;
}
uniq.push(p);
});
return uniq;
}
