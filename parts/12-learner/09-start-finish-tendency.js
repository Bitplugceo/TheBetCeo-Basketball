/* PART of index.html. */
function bbStartFinishTendency(rows) {
const fin = v => bbStrictFinite(v);
const wilson = (w, n, z) => {
if (!n) return [ 0, 1 ];
const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), sd = z * Math.sqrt(Math.max(0, p * (1 - p) / n + z * z / (4 * n * n)));
return [ Math.max(0, (c - sd) / d), Math.min(1, (c + sd) / d) ];
};
const tendOf = (row, side, mk, roleA) => {
const m = row.features || row, sd = /team_a$/.test(mk) ? "TEAM A" : /team_b$/.test(mk) ? "TEAM B" : String(side || "").toUpperCase();
const picked = sd === "TEAM A" ? "A" : sd === "TEAM B" ? "B" : roleA !== "home" && roleA !== "away" ? "" : sd === "HOME" ? (roleA === "home" ? "A" : "B") : sd === "AWAY" ? (roleA === "home" ? "B" : "A") : "";
if (picked === "A") return String(m.startFinishA || "unknown");
if (picked === "B") return String(m.startFinishB || "unknown");
return "unknown";
};
const out = {
summary: null,
findings: []
};
const list = Array.isArray(rows) ? rows : [];
const buckets = {};
let totalRows = 0, tendRows = 0;
list.forEach(r => {
const m = r && r.m ? r.m : null;
if (!r || !m) return;
const res = String(m.result || "").toUpperCase();
if (res !== "WIN" && res !== "LOSS") return;
if (!fin(r.line) || !fin(r.actual)) return;
totalRows++;
const side = String(m.side || "?").toUpperCase();
const lg = String(r.league || "?").toLowerCase();
const mk = String(r.mk || "").toLowerCase();
const tend = tendOf(m, side, mk, r.roleA);
if (tend !== "fast-start" && tend !== "strong-finish" && tend !== "balanced") return;
tendRows++;
const key = lg + "|" + mk + "|" + side + "|" + tend;
const b = buckets[key] = buckets[key] || {
key: key,
league: lg,
market: mk,
side: side,
tendency: tend,
n: 0,
wins: 0,
errSum: 0
};
b.n++;
if (res === "WIN") b.wins++;
if (fin(r.p0) && fin(r.actual)) b.errSum += Number(r.actual) - Number(r.p0);
});
if (!totalRows) return out;
const MIN_N = 10;
const entries = Object.keys(buckets).map(k => {
const b = buckets[k];
const [low, high] = wilson(b.wins, b.n, 1.645);
return {
key: b.key,
league: b.league,
market: b.market,
side: b.side,
tendency: b.tendency,
n: b.n,
wins: b.wins,
winRate: +(b.wins / b.n).toFixed(4),
low: +low.toFixed(4),
high: +high.toFixed(4),
meanErr: b.n ? +(b.errSum / b.n).toFixed(2) : null
};
}).sort((x, y) => y.n - x.n);
const tendencyEntries = entries.filter(e => e.tendency === "fast-start" || e.tendency === "strong-finish");
out.summary = {
at: (new Date).toISOString(),
totalRows: totalRows,
rowsWithTendency: tendRows,
coverage: totalRows ? +(tendRows / totalRows).toFixed(4) : 0,
minSegment: MIN_N,
segments: entries.slice(0, 20),
winning: tendencyEntries.filter(e => e.n >= MIN_N && e.low > .55).slice(0, 8),
losing: tendencyEntries.filter(e => e.n >= MIN_N && e.high < .45).slice(0, 8)
};
const push = (arr, idPrefix, strong, titleOf, detailOf) => arr.forEach(e => {
out.findings.push({
sev: strong(e) ? "MED" : "INFO",
id: idPrefix + e.key,
title: "Start-finish: " + titleOf(e),
detail: detailOf(e) + " Descriptive proposal only — no gate, threshold or pick change is applied from this finding.",
fix: ""
});
});
push(out.summary.losing, "startfinish-over-", e => e.n >= 20 && e.high < .38, e => e.league.toUpperCase() + " " + e.market + " " + e.side + " picks involving a " + e.tendency + " team win only " + Math.round(e.winRate * 100) + "% (" + e.wins + "/" + e.n + ")", e => "90% Wilson upper bound is " + Math.round(e.high * 100) + "% — even optimistically this " + e.tendency + " segment prices worse than a fair line" + (e.meanErr != null ? ", actuals average " + (e.meanErr > 0 ? "+" : "") + e.meanErr + " pts vs projection" : "") + ".");
push(out.summary.winning, "startfinish-under-", e => e.n >= 20 && e.low > .62, e => e.league.toUpperCase() + " " + e.market + " " + e.side + " picks involving a " + e.tendency + " team win " + Math.round(e.winRate * 100) + "% (" + e.wins + "/" + e.n + ")", e => "90% Wilson lower bound is " + Math.round(e.low * 100) + "% — even pessimistically this " + e.tendency + " segment outperforms a fair line.");
out.findings = out.findings.slice(0, 3);
return out;
}
function updateEnginePerformanceScore() {
try {
try {
refreshAllMarketECEFromTracker();
} catch (_e) {
if (typeof reportSoftFailure === "function") reportSoftFailure("updateEnginePerformanceScore", _e);
}
const MIN_N = 10;
let log = [];
try {
const saved = JSON.parse(localStorage.getItem("bb_engine_accuracy_log"));
log = (Array.isArray(saved) ? saved : []).filter(e => e && typeof e === "object");
} catch (_) {
engineDebug("bb_engine_accuracy_log parse failed", {
error: _?.message || String(_)
});
}
const decisive = log.filter(e => e.result === "win" || e.result === "loss").slice(-100);
const withProb = decisive.filter(e => e.brierContrib !== null && bbStrictFinite(e.brierContrib));
const badge = document.getElementById("enginePerfPct");
const fill = document.getElementById("enginePerfFill");
const enginePerfWrap = document.getElementById("engineHealthBatteryWrap");
if (decisive.length < MIN_N) {
try { localStorage.removeItem("BB_ENGINE_PERFORMANCE"); } catch (_) {}
if (enginePerfWrap) enginePerfWrap.style.display = "none";
if (badge) badge.textContent = "NaN";
if (fill) {
fill.style.width = "0%";
fill.style.background = "rgba(255,255,255,0.35)";
}
if (badge) badge.title = "Gathering data — needs " + MIN_N + "+ settled picks";
return null;
}
const wins = decisive.filter(e => e.result === "win").length;
const winRate = wins / decisive.length;
const brier = withProb.length >= MIN_N ? withProb.reduce((s, e) => s + e.brierContrib, 0) / withProb.length : null;
const winComponent = Math.max(0, Math.min(1, (winRate - .45) / .2)) * 100;
const brierComponent = brier === null ? winComponent : Math.max(0, Math.min(1, (.3 - brier) / .15)) * 100;
const score = Math.round(brier === null ? winComponent : .6 * winComponent + .4 * brierComponent);
if (enginePerfWrap) enginePerfWrap.style.display = "flex";
const batteryColor = score < 50 ? "#e0433a" : score < 80 ? "#ffffff" : "#49d45f";
if (badge) {
badge.textContent = score + "%";
badge.title = `Rolling ${decisive.length}-pick performance · win rate ${(winRate * 100).toFixed(0)}% · Brier ${brier !== null ? brier.toFixed(3) : "n/a"}`;
}
if (fill) {
fill.style.width = score + "%";
fill.style.background = batteryColor;
}
try {
localStorage.setItem("BB_ENGINE_PERFORMANCE", JSON.stringify({
score: score,
winRate: parseFloat(winRate.toFixed(3)),
brier: brier,
n: decisive.length,
ts: (new Date).toISOString()
}));
} catch (_) {
engineDebug("BB_ENGINE_PERFORMANCE save failed", {
error: _?.message || String(_)
});
}
return score;
} catch (e) {
engineDebug("updateEnginePerformanceScore failed", e);
return null;
}
}
function parseFinalScore(raw) {
if (raw == null || raw === "") return {
home: NaN,
away: NaN,
total: NaN,
raw: raw
};
if (typeof raw === "number") {
return Number.isSafeInteger(raw) && raw >= 0 ? {
home: NaN,
away: NaN,
total: raw,
raw: raw
} : {
home: NaN,
away: NaN,
total: NaN,
raw: raw
};
}
const s = String(raw).trim();
if (/^(tie|push)$/i.test(s)) return {
home: NaN,
away: NaN,
total: NaN,
raw: s,
tie: true
};
if (/^(home|away)$/i.test(s)) return {
home: NaN,
away: NaN,
total: NaN,
raw: s,
side: s.toLowerCase()
};
const m = s.match(/^(\d+)\s*[-–:]\s*(\d+)$/);
if (m) {
const home = Number(m[1]), away = Number(m[2]);
if (Number.isSafeInteger(home) && Number.isSafeInteger(away) && home >= 0 && away >= 0) return {
home: home,
away: away,
total: home + away,
raw: s
};
return {
home: NaN,
away: NaN,
total: NaN,
raw: s
};
}
if (/^\d+$/.test(s)) {
const n = Number(s);
if (Number.isSafeInteger(n) && n >= 0) return {
home: NaN,
away: NaN,
total: n,
raw: s
};
}
return {
home: NaN,
away: NaN,
total: NaN,
raw: s
};
}
