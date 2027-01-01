/* PART of index.html. Inside bbEdgeLabModule, piece 1 of 5. */
var res = judged(m, mk);
if (!res) continue;
map.set(key, {
game: String(b.eventKey || b.eventId || key),
league: lc(b.league) || "unknown",
market: mk,
grade: normGrade(m.confidence),
result: res,
p: num(m.winProbability),
pushProbability: num(m.pushProbability),
edge: num(m.edge),
t: num(b.eventDateMs) || 0,
settled: Date.parse(m.settledAt),
cap: cap,
play: play,
shadow: shadow
});
}
}
var outRows = Array.from(map.values()), rel = releaseEpoch();
if (rel > 0) outRows = outRows.filter(function(r) {
return (r.settled || 0) >= rel;
});
var relScopes = relStore().scopes, relKeys = Object.keys(relScopes);
if (relKeys.length) outRows = outRows.filter(function(r) {
var lg = lc(r.league) || "unknown", mk = String(r.market || "");
var eLm = Number(relScopes["lm|" + lg + "|" + mk]);
if (eLm > 0 && (r.settled || 0) < eLm) return false;
var eGm = Number(relScopes["gm||" + mk]);
if (eGm > 0 && (r.settled || 0) < eGm) return false;
var eLg = Number(relScopes["lg|" + lg + "|"]);
if (eLg > 0 && (r.settled || 0) < eLg) return false;
return true;
});
return outRows;
}
function winReset(st) {
st.win = [];
st.wDec = [];
st.wW = 0;
}
function winPush(st, r) {
st.win.push(r);
if (r.result !== "PUSH") {
st.wDec.push(r);
if (r.result === "WIN") st.wW++;
}
}
function triggerFromState(st, cfg) {
var n = st.wDec.length;
if (n < cfg.min) return "";
var w = st.wW, ci = wilson(w, n, CFG.z);
if (ci.hi < CFG.minWin) return "won " + w + " of " + n + " (" + pct(w / n, 0) + "), statistically below the minimum win rate (" + pct(CFG.minWin, 0) + ")";
if (n >= cfg.recent) {
var last = st.wDec.slice(-cfg.recent), lw = 0;
for (var i = 0; i < last.length; i++) if (last[i].result === "WIN") lw++;
if (lw / cfg.recent <= cfg.recentMax) return "only " + lw + " of the last " + cfg.recent + " won";
}
return "";
}
function triggerCheck(win, cfg) {
var st = {
win: [],
wDec: [],
wW: 0
};
win.forEach(function(r) {
winPush(st, r);
});
return triggerFromState(st, cfg);
}
function recoverCheck(sh) {
var dec = sh.filter(function(r) {
return r.result !== "PUSH";
});
if (dec.length < CFG.resumeMin) return false;
var last = dec.slice(-CFG.resumeMin), w = last.filter(function(r) {
return r.result === "WIN";
}).length;
var be = CFG.minWin, need = Math.max(CFG.resumeFloor, be + CFG.resumeMargin);
if (!(w / last.length >= need)) return false;
var p0 = Math.min(.95, Math.max(CFG.resumeFloor, be + CFG.resumeMargin) + (CFG.resumeUp || 0)), p1 = Math.max(.05, be - (CFG.resumeDown || .095));
var lw = Math.log(p0 / p1), ll = Math.log((1 - p0) / (1 - p1)), s = 0, hit = false, H = CFG.resumeH || Math.log(19);
dec.slice(-200).forEach(function(r) {
s = Math.max(0, s + (r.result === "WIN" ? lw : ll));
if (s >= H) hit = true;
});
return hit && s >= H;
}
