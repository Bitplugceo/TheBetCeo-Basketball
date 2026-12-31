/* PART of index.html. Inside installBBOmega, piece 8 of 19. */
function applyLabResult(res) {
S.lab.last = res;
S.lab.lastRunAt = nowMs();
S.lab.history.unshift({
at: res.at,
status: res.status,
rows: res.rows
});
S.lab.history = S.lab.history.slice(0, 20);
const prevStatus = S.cfg.status;
if (res.best && res.status === "ARMED") {
const th = res.best.th;
S.cfg = Object.assign(S.cfg, {
status: res.status,
wm: th.wm,
evK: th.evK,
k: res.best.k,
half: res.best.half,
trapP: th.trapP,
provenAt: res.at,
holdout: res.best.hold,
train: res.best.train,
ci: res.best.ci,
ablation: res.best.ablation,
note: res.note
});
} else {
S.cfg = Object.assign(S.cfg, {
status: res.status === "GATHERING" ? "OFF" : res.status,
wm: 0,
trapP: 0,
note: res.note,
holdout: null,
ci: null
});
}
if (prevStatus !== S.cfg.status) log("Policy lab: " + prevStatus + " → " + S.cfg.status + ". " + res.note);
save();
}
const SID = function() {
const out = {};
const add = (mk, p, h2) => {
out[mk] = {
aS: "a" + p + "Scored",
aA: "a" + p + "Allowed",
bS: "b" + p + "Scored",
bA: "b" + p + "Allowed",
aH: h2 ? "a" + h2 : null,
bH: h2 ? "b" + h2 : null
};
};
add("ft", "FT", "FTH2H");
add("h1", "1H", "1HH2H");
add("h2", "2H", "2HH2H");
[ 1, 2, 3, 4 ].forEach(q => add("q" + q, "Q" + q, "Q" + q + "H2H"));
add("team_a", "FT", null);
add("team_b", "FT", null);
add("h1_team_a", "1H", null);
add("h1_team_b", "1H", null);
add("q1_team_a", "Q1", null);
add("q1_team_b", "Q1", null);
add("winner", "FT", "FTH2H");
add("handicap", "FT", "FTH2H");
return out;
}();
const wholeSeries = str => String(str || "").split(/[\s,;]+/).filter(Boolean).every(v => /^\d+$/.test(v) && Number(v) <= 300) ? parseSeries(str) : [];
const parseSeries = str => String(str || "").split(/[\s,;]+/).filter(Boolean).map(Number).filter(v => Number.isFinite(v) && v >= 0).slice(0, 5);
function captureSeries() {
const o = {};
Object.keys(SID).forEach(mk => {
const s = {};
Object.keys(SID[mk]).forEach(k => {
const id = SID[mk][k];
const el = id ? document.getElementById(id) : null;
s[k] = wholeSeries(el ? el.value : "");
});
o[mk] = s;
});
return o;
}
const bbOmegaNormTeamName = v => String(v || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
let _bbOmegaQxSeriesCache = null;
