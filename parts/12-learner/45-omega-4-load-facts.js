/* PART of index.html. Inside installBBOmega, piece 4 of 19. */
const AL = () => {
try {
return window.bbALGetState ? window.bbALGetState() : null;
} catch (_e) {
return null;
}
};
const BR = () => window.__bbALBridge || {};
function alReady() {
const st = AL();
return !!(st && Array.isArray(st.batches) && st.dbStatus && st.dbStatus !== "opening");
}
function cfgSnapshot() {
const o = {};
try {
const reg = typeof TUNABLE_PARAM_REGISTRY === "object" ? TUNABLE_PARAM_REGISTRY : {};
Object.keys(reg).sort().forEach(k => {
o[k] = JSON.stringify(reg[k] && reg[k].value);
});
} catch (_e) {}
try {
const ov = typeof g_tunableParamLeagueOverrides === "object" ? g_tunableParamLeagueOverrides : null;
if (ov) o.__leagueOverrides = JSON.stringify(ov);
} catch (_e) {}
return o;
}
/* Design: an era is one version of the formula, as in the other engines. Before, every change anywhere in the page started a new one and halved the learned corrections. */
function checkEra() {
const id = window.BBEvidence && window.BBEvidence.FORMULA_ID;
if (!id) return false;
const last = S.eras[S.eras.length - 1];
if (last && last.sig === id) return false;
const first = !last || !!last.fns; /* an era of before had no formula version */
S.eraNo = (Number(S.eraNo) || S.eras.length) + 1;
S.eras.push({ id: "E" + S.eraNo, sig: id, at: nowMs(), fns: null, diffs: last ? [ (last.fns ? "an engine without a version number" : "formula " + last.sig) + " became formula " + id ] : [] });
S.eras = S.eras.slice(-8);
S.probation = first ? null : { eraId: "E" + S.eraNo, since: nowMs(), settledAtStart: AL() ? settledPlayCount() : 0, needed: 25, scale: .5 };
S.lab.lastSig = "";
log((last ? "NEW FORMULA " : "First formula recorded: ") + id + ". The record keeps every pick." + (S.probation ? " Learned corrections count half until 25 new results are in." : ""));
save();
return true;
}
function checkCfg() {
const cur = cfgSnapshot(), sig = cyrb53(JSON.stringify(cur));
if (S.lastCfgHash && S.lastCfgHash === sig) return false;
const prev = S._cfgPrev || null;
if (S.lastCfgHash) {
const diffs = [];
if (prev) Object.keys(Object.assign({}, prev, cur)).forEach(k => {
if (prev[k] !== cur[k]) diffs.push(k + ": " + String(prev[k]).slice(0, 30) + " → " + String(cur[k]).slice(0, 30));
});
S.cfgChanges.unshift({
at: nowMs(),
diffs: diffs.slice(0, 12)
});
log("Engine settings changed (" + diffs.length + "): " + diffs.slice(0, 3).join(" | "));
}
S.lastCfgHash = sig;
S._cfgPrev = cur;
save();
return true;
}
function probationActive() {
const p = S.probation;
if (!p) return false;
const now = settledPlayCount(p.since);
if (now - 0 >= p.needed) {
log("Probation over: " + now + " new-era results recorded; learned corrections back at full strength.");
S.probation = null;
save();
return false;
}
return true;
}
function corrScale() {
try {
return S.level >= 2 && probationActive() ? S.probation.scale : 1;
} catch (_e) {
return 1;
}
}
function allRowsRaw() {
const st = AL();
const out = [];
if (!st) return out;
st.batches.forEach(b => {
if (!b || !Array.isArray(b.markets)) return;
b.markets.forEach(m => {
if (m) out.push({
b: b,
m: m
});
});
});
return out;
}
function latestPerEventMarket(rows) {
const by = new Map;
(Array.isArray(rows) ? rows : []).forEach(r => {
if (!r || !r.b || !r.m) return;
const eventKey = String(r.b.eventKey || "").trim();
const marketKey = String(r.m.marketKey || "").trim().toLowerCase();
if (!eventKey || !marketKey) return;
const competitionId = String(histCompetition(r.b).id || "").trim();
const k = competitionId + "|" + eventKey + "|" + marketKey;
const prev = by.get(k), cap = Number(r.b.capturedAtMs) || 0;
if (!prev || cap > (Number(prev.b.capturedAtMs) || 0)) by.set(k, r);
});
return Array.from(by.values());
}
function settledPlayCount(sinceMs) {
const eligible = allRowsRaw().filter(({b: b, m: m}) => {
if (!b || !m || String(m.decision || "PLAY").toUpperCase() === "NO PLAY") return false;
if (!/^(WIN|LOSS)$/i.test(String(m.result || ""))) return false;
if (!b.eventKey || !b.eventId || !histCompetition(b).id) return false;
if (!fin(b.eventDateMs) || !fin(b.capturedAtMs) || !(Number(b.capturedAtMs) < Number(b.eventDateMs))) return false;
if (!b.eventDateVerified || !b.eventIdVerified || b.eventIdentityVerified !== true || b.homeAwayReversedWarning) return false;
if (!m.settledAt || !Number.isFinite(Date.parse(m.settledAt))) return false;
if (sinceMs && (!(Number(b.capturedAtMs) >= sinceMs) || !(Date.parse(m.settledAt) >= sinceMs))) return false;
return true;
});
return latestPerEventMarket(eligible).length;
}
function settledAnyCount() {
let n = 0;
allRowsRaw().forEach(r => {
if (r.m.result && r.m.actualValue != null) n++;
});
return n;
}
function labRows() {
const raw = allRowsRaw().filter(({b: b, m: m}) => {
if (!SUP.has(String(m.marketKey || "").toLowerCase())) return false;
if (!fin(b.eventDateMs) || !fin(b.capturedAtMs) || !(b.capturedAtMs < b.eventDateMs)) return false;
if (!(b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified === true && !b.homeAwayReversedWarning)) return false;
if (!b.eventKey || !histCompetition(b).id) return false;
if (!fin(m.line) || !fin(m.actualValue) || !(fin(m.baseProjection) || fin(m.projection))) return false;
if (!fin(m.thresholdUsed) && !fin(m.baseThreshold)) return false;
if (!m.settledAt || !Number.isFinite(Date.parse(m.settledAt))) return false;
if (!/^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""))) return false;
const g = String(m.gateClass || "");
if (g) {
if (g === "PLAY" || g === "THRESHOLD_BLOCK") return true;
return g === "MARGIN_BLOCK" || g === "FORM_H2H_BLOCK" || g === "GRADE_BLOCK" || g === "OTHER_NO_PLAY";
}
return String(m.decision || "").toUpperCase() === "PLAY";
});
const rows = latestPerEventMarket(raw).map(({b: b, m: m}) => {
const mk = String(m.marketKey).toLowerCase();
const _omBl = m.features && m.features.omega && m.features.omega.blend;
const _omDelta = _omBl && Number.isFinite(Number(_omBl.delta)) ? Number(_omBl.delta) : 0;
const p0 = (fin(m.projection) ? Number(m.projection) : Number(m.baseProjection) + (Number(m.appliedCorrection) || 0)) - _omDelta;
const thr = fin(m.thresholdUsed) ? Number(m.thresholdUsed) : Number(m.baseThreshold);
const gRaw = String(m.gateClass || "");
const played = (gRaw === "PLAY" || gRaw === "") && String(m.decision || "PLAY").toUpperCase() !== "NO PLAY";
const baseRes = /^(WIN|LOSS|PUSH)$/i.test(String(m.result || "")) ? String(m.result).toUpperCase() : null;
return {
b: b,
m: m,
mk: mk,
t: b.eventDateMs,
line: Number(m.line),
p0: p0,
thr: thr,
actual: Number(m.actualValue),
played: played,
baseRes: baseRes,
teamA: b.teamAName,
teamB: b.teamBName,
roleA: b.roleA,
relaxed: !!b.provenanceRelaxed || !(b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified === true && !b.homeAwayReversedWarning),
rep: !!(m.repairedInputs && Number(m.repairedInputs.version) >= 1),
cap: Number(b.capturedAtMs),
league: b.league,
competitionId: String(histCompetition(b).id)
};
});
rows.sort((a, c) => a.t - c.t);
return rows;
}
function factLeague(v) {
const rawLeague = String(v || "unknown").trim();
try {
if (typeof normalizeLeagueKey === "function") {
const k = normalizeLeagueKey(rawLeague);
if (k) return String(k).toLowerCase().trim();
}
} catch (_e) {}
return rawLeague.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "unknown";
}
let FB = null;
let _fbRawHash = {
src: null,
hash: ""
};
function bbFactRawHash(str) {
if (str === _fbRawHash.src) return _fbRawHash.hash;
let h = "";
try {
h = String(str.length) + ":" + cyrb53(str);
} catch (_e) {
h = String(str.length);
}
_fbRawHash = {
src: str,
hash: h
};
return h;
}
function loadFacts(force) {
if (window.__bbAutoParlayRunning === true || typeof window.bbBgOk === "function" && !window.bbBgOk()) {
if (FB) return FB;
return {
deferred: true,
key: "deferred-during-foreground-work",
games: [],
byTeam: new Map,
teamTs: new Map,
nameToId: new Map,
teamNames: {},
uts: new Map,
pref: new Map,
sourceCounts: {},
competitionCounts: {},
missingCompetitionIdentity: {
count: 0,
byLeague: {}
},
diagnostics: {
deferred: true
},
builtAt: nowMs(),
rtCache: new Map
};
}
if (FB && !force && FB.checkedAt && Date.now() - FB.checkedAt < 5e3) return FB;
let raw = "", qRaw = "", key = "", qStoreObj = null;
try {
raw = window.bbDurable && window.bbDurable.getBig("BB_TEAM_RESULTS_V1") || localStorage.getItem("BB_TEAM_RESULTS_V1") || "";
const qStore = typeof bbQxStoreLoad === "function" ? bbQxStoreLoad() : null;
qStoreObj = qStore;
qRaw = qStore ? "" : window.bbDurable && window.bbDurable.getBig("BB_QX_STORE_V1") || localStorage.getItem("BB_QX_STORE_V1") || "";
const learnerState = window.bbALGetState && window.bbALGetState();
const ledgerBatches = learnerState && Array.isArray(learnerState.batches) ? learnerState.batches : [];
const ledgerSettled = ledgerBatches.reduce((n, b) => n + (b.markets || []).filter(m => m && m.actualValue != null && m.settledAt).length, 0);
const ledgerLatest = ledgerBatches.reduce((n, b) => Math.max(n, Number(b.capturedAtMs) || 0, ...(b.markets || []).map(m => Date.parse(m && m.settledAt) || 0)), 0);
key = bbFactRawHash(raw) + ":" + raw.length + ":" + raw.slice(-40) + "|Q:" + (qStoreObj ? (Number(window.__bbQxVer) || 0) + ":" + Object.keys(qStoreObj.games || {}).length : qRaw.length + ":" + qRaw.slice(-40) + ":" + bbFactRawHash(qRaw)) + "|L:" + ledgerBatches.length + ":" + ledgerSettled + ":" + ledgerLatest;
} catch (_e) {}
if (FB && !force && FB.key === key) {
FB.checkedAt = Date.now();
return FB;
}
if (qStoreObj) {
try {
qRaw = JSON.stringify(qStoreObj);
} catch (_e) {
qRaw = "";
}
}
let store = {};
let qx = {};
try {
store = JSON.parse(raw || "{}") || {};
} catch (_e) {
store = {};
}
try {
qx = typeof qRaw === "string" ? JSON.parse(qRaw || "{}") || {} : qRaw || {};
} catch (_e) {
qx = {};
}
store.games = store.games || {};
store.teams = store.teams || {};
Object.keys(qx.teams || {}).forEach(id => {
if (!store.teams[id]) store.teams[id] = qx.teams[id];
});
Object.keys(qx.games || {}).forEach(id => {
const g = qx.games[id];
if (!g) return;
const regulation = typeof bbQxRegOnlyRecord === "function" ? bbQxRegOnlyRecord(g, g.league || g.utn || g.ut) : null;
if (!regulation) return;
const h = String(g.hKey || (g.ns ? g.ns + "::" + g.h : g.h || ""));
const a = String(g.aKey || (g.ns ? g.ns + "::" + g.a : g.a || ""));
if (!h || !a) return;
const qid = "qx:" + id;
if (!store.games[qid]) store.games[qid] = {
t: g.t,
ut: factLeague(g.utn || g.league || g.ut || "?"),
h: h,
a: a,
hr: regulation.hr,
ar: regulation.ar,
fh: regulation.hr,
fa: regulation.ar,
hp: regulation.hp,
ap: regulation.ap,
rv: true,
official: [ Number(g.fh != null ? g.fh : g.hr), Number(g.fa != null ? g.fa : g.ar) ],
hpAll: (g.hp || []).slice(),
apAll: (g.ap || []).slice(),
ot: false,
fr: !!g.fr,
rp: regulation.rp,
competitionId: g.competitionId == null ? null : String(g.competitionId),
competitionName: g.competitionName || null,
seasonId: g.seasonId != null ? String(g.seasonId) : g.se != null ? String(g.se) : null,
src: g.src || "quarter-store"
};
if (g.teams) Object.keys(g.teams).forEach(tid => {
if (!store.teams[tid]) store.teams[tid] = g.teams[tid];
});
});
Object.keys(store.games || {}).forEach(id => {
const rawGame = store.games[id];
const regulation = typeof bbQxRegOnlyRecord === "function" ? bbQxRegOnlyRecord(rawGame, rawGame && (rawGame.utn || rawGame.league || rawGame.ut)) : null;
if (!regulation) {
delete store.games[id];
return;
}
store.games[id] = Object.assign({}, rawGame, {
official: rawGame.official || [ Number(rawGame.fh != null ? rawGame.fh : rawGame.hr), Number(rawGame.fa != null ? rawGame.fa : rawGame.ar) ],
hpAll: rawGame.hpAll || (rawGame.hp || []).slice(),
apAll: rawGame.apAll || (rawGame.ap || []).slice(),
hr: regulation.hr,
ar: regulation.ar,
fh: regulation.hr,
fa: regulation.ar,
hp: regulation.hp,
ap: regulation.ap,
rp: regulation.rp,
rv: true,
ot: false
});
});
const recovery = store.factDiagnostics || {};
try {
const cp = window.__bbOmegaHistoricalRecoveryState || null;
if (cp) Object.assign(recovery, cp);
} catch (_e) {}
store.factDiagnostics = recovery;
{
const __fb = FB = buildFacts(store, key);
try {
__fb.checkedAt = Date.now();
} catch (_e) {}
return __fb;
}
}
