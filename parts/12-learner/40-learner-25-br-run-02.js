/* PART of index.html. Inside installBBAutonomousLearner, piece 25 of 26. */
const bbBr = function() {
try {
return JSON.parse(localStorage.getItem(BBR_KEY) || "null");
} catch (_e) {
return null;
}
}() || {
eras: [],
seg: [],
cold: [],
form: [],
diag: [],
cfg: [],
eraStats: [],
run: {
running: false
},
sig: "",
log: []
};
let bbBrBusy = false, bbBrLastRev = -1, bbBrLastFpAt = 0;
function bbBrSave() {
try {
localStorage.setItem(BBR_KEY, JSON.stringify(bbBr));
} catch (_e) {}
}
function bbBrLog(t) {
bbBr.log.unshift((new Date).toLocaleString() + " · " + t);
bbBr.log.length = Math.min(bbBr.log.length, 25);
}
function bbBrWilson(w, n, z) {
if (!n) return [ 0, 1 ];
const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
return [ (c - s) / d, (c + s) / d ];
}
function bbBrEngineFp() {
const inv = bbALConfigInventory(), tun = {};
inv.forEach(t => {
tun[t.key] = JSON.stringify(t.runtime);
});
const gen = (document.querySelector('meta[name="generator"]') || {}).content || "";
return {
fp: bbALHash(gen + JSON.stringify(tun)),
gen: gen,
tun: tun
};
}
function bbBrCheckEra() {
const cur = bbBrEngineFp(), last = bbBr.eras[bbBr.eras.length - 1];
if (last && last.fp === cur.fp) return false;
const diffs = [];
if (last) {
Object.keys(Object.assign({}, last.tun, cur.tun)).forEach(k => {
if ((last.tun || {})[k] !== cur.tun[k]) diffs.push(k + ": " + (last.tun || {})[k] + " → " + cur.tun[k]);
});
if (last.gen !== cur.gen) diffs.push("engine build: " + last.gen + " → " + cur.gen);
}
bbBr.eras.push({
fp: cur.fp,
gen: cur.gen,
tun: cur.tun,
at: Date.now(),
diffs: diffs.slice(0, 40)
});
bbBr.eras = bbBr.eras.slice(-12);
bbBrLog(last ? "ENGINE CHANGED (" + diffs.length + " differences). Old results kept as separate era; new era scored on its own." : "First engine fingerprint recorded.");
return true;
}
function bbBrRows(includeShadow) {
return bbALLatestByEventMarket(bbALAllMarketRows(), (b, m) => m && m.side && /^(WIN|LOSS)$/i.test(String(m.result || "")) && (includeShadow || String(m.decision || "PLAY").toUpperCase() !== "NO PLAY") && (b.eventDateMs || b.capturedAtMs) != null);
}
function bbBrSegKeys(b, m) {
const mk = m.marketKey, side = String(m.side).toUpperCase(), a = bbALNormalizeName(b.teamAName), c = bbALNormalizeName(b.teamBName), lg = bbALNormalizeName(b.league), pair = bbALPairKey({ marketKey: m.marketKey, league: b.league,
competitionId: b.competitionId,
teamAName: b.teamAName,
teamBName: b.teamBName
});
const ratio = m.baseThreshold ? Math.abs(Number(m.edge) || 0) / m.baseThreshold : null;
const bin = ratio == null ? "edge?" : ratio < 1.25 ? "edge<1.25x" : ratio < 1.75 ? "edge1.25-1.75x" : ratio < 2.5 ? "edge1.75-2.5x" : "edge2.5x+";
const k = [];
const teams = BB_AL_TEAM_MARKETS.has(mk) ? [ mk.endsWith("team_b") ? c : a ] : [ a, c ];
teams.filter(Boolean).forEach(t => k.push([ "Team", t, mk, side ]));
k.push([ "League", lg, mk, side ], [ "Edge size", mk, side, bin ], [ "Confidence", mk, side, bbNormalizeGradeLabel(m.confidence || "UNRATED") ]);
if (pair) k.push([ "Matchup", pair, mk, side ]);
return k.map(x => x[0] + "|" + x.slice(1).join("|"));
}
