/* PART of index.html. Inside installBBOmega, piece 11 of 19. */
function bbALMemoryCompetitionFor(e) {
try {
const b0 = e && Array.isArray(e.batches) ? e.batches[0] : null;
if (!b0) return null;
const F = loadFacts();
if (!F || F.deferred || !Array.isArray(F.games) || !F.games.length) return null;
const expected = String(typeof bbALBatchCompetitionId === "function" ? bbALBatchCompetitionId(b0) || "" : "");
const wantA = bbALNormalizeName(b0.teamAName || ""), wantB = bbALNormalizeName(b0.teamBName || "");
if (!wantA || !wantB) return null;
const glg = factLeague(b0.league || e.league || "?");
const tLo = Number(e.t) - 3 * 36e5, tHi = Number(e.t) + 3 * 36e5;
const cands = [];
F.games.forEach(g => {
if (!g || !g.c || !g.c.ft || !Number.isFinite(Number(g.c.ft[0])) || !Number.isFinite(Number(g.c.ft[1]))) return;
if (!(Number(g.t) >= tLo && Number(g.t) <= tHi)) return;
const gut = String(g.ut || "").toLowerCase();
if (glg && gut && gut !== glg) return;
cands.push(g);
});
if (!cands.length) return null;
let use = null;


{
const byName = cands.filter(g => {
const hn = bbALNormalizeName(F.teamNames && F.teamNames[g.h] || ""), an = bbALNormalizeName(F.teamNames && F.teamNames[g.a] || "");
if (!hn || !an) return false;
return hn === wantA && an === wantB || hn === wantB && an === wantA;
});
if (byName.length === 1) use = byName[0];
}
if (!use) return null;
if (expected && use.competitionId != null && String(use.competitionId) !== expected && String(use.competitionId) !== "UNVERIFIED") return null;
const lines = side => ((side ? use.apAll : use.hpAll) || []).map(Number).filter(Number.isFinite);
const nm = id => String(F.teamNames && F.teamNames[id] || "");
return {
competitionId: use.competitionId != null && String(use.competitionId) !== "UNVERIFIED" ? String(use.competitionId) : expected,
fromMemory: true,
status: {
type: {
completed: true,
state: "post",
name: "STATUS_FINAL",
description: "Final"
}
},
competitors: [ {
id: String(use.h),
homeAway: "home",
name: nm(use.h),
score: Number(use.official[0]),
linescores: lines(0)
}, {
id: String(use.a),
homeAway: "away",
name: nm(use.a),
score: Number(use.official[1]),
linescores: lines(1)
} ]
};
} catch (_eMem) {
return null;
}
}
async function fetchCompetitionFor(lg, id) {
let comp = null;
try {
if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(lg) && typeof fetchIncrowdEuroCompetitionForEvent === "function") comp = await fetchIncrowdEuroCompetitionForEvent(lg, id); else if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(lg) && typeof fetchKblCompetitionForEvent === "function") comp = await fetchKblCompetitionForEvent(lg, id); else if ((typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(lg) || typeof bbIsGenericSrFallbackLeague === "function" && bbIsGenericSrFallbackLeague(lg)) && /^\d+$/.test(id) && typeof fetchSportradarCompetitionForEvent === "function") comp = await fetchSportradarCompetitionForEvent(lg, id); else {
const base = typeof getTrackedLeagueApiBase === "function" ? getTrackedLeagueApiBase(lg) : null;
if (base && /^\d+$/.test(id)) {
const ctl = new AbortController, tm = setTimeout(() => ctl.abort(), 8e3);
try {
const r = await fetch(base + "/summary?event=" + id + "&_=" + nowMs(), {
cache: "no-store",
mode: "cors",
signal: ctl.signal
});
if (r.ok) {
const d = await r.json();
comp = d && d.header && d.header.competitions && d.header.competitions[0] || null;
}
} finally {
clearTimeout(tm);
}
}
}
} catch (_e) {
comp = null;
}
return comp;
}
/* Design: Results are looked up from 2 hours after tip-off, around the clock. */
const SETTLE_GRACE_MS = 2 * MS_H;
const sleepMs = ms => new Promise(r => setTimeout(r, ms));
function pendingLedgerEvents() {
const st = AL(), lim = nowMs() - SETTLE_GRACE_MS, by = new Map;
if (!st || !Array.isArray(st.batches)) return [];
st.batches.forEach(b => {
if (!b || !b.eventId || !fin(b.eventDateMs) || b.eventDateMs >= lim || !Array.isArray(b.markets)) return;
if (!b.markets.some(m => m && !m.result)) return;
const k = norm(b.league) + ":" + String(b.eventId);
if (!by.has(k)) by.set(k, {
k: k,
league: b.league,
eventId: String(b.eventId),
t: b.eventDateMs,
batches: []
});
by.get(k).batches.push(b);
});
return Array.from(by.values());
}
async function catchUpSettle(force, options) {
if (settleBusy) return {
ok: false,
skipped: true,
reason: "settlement already running"
};
if (!alReady()) return {
ok: false,
skipped: true,
reason: "learner ledger not ready"
};
if (typeof window.bbALSettleFromCompetition !== "function") return {
ok: false,
skipped: true,
reason: "settlement adapter unavailable"
};
if (!force && nowMs() - (S.settle.at || 0) < 5 * 6e4) return;
if (window.__engineRunInProgress) return;
settleBusy = true;
try {
S.settle.at = nowMs();
try {
(AL().batches || []).forEach(b => (b.markets || []).forEach(m => {
if (m && !m.result && m.settlementNote && !m.reopenedV9 && /^(q1_team_[ab]|h2)$/.test(String(m.marketKey))) {
m.settlementNote = null;
m.reopenedV9 = true;
}
}));
} catch (_ro) {}
let qxSettled = 0;
try {
qxSettled = typeof window.bbALSettleFromQxStore === "function" ? window.bbALSettleFromQxStore() : 0;
} catch (_qxErr) {
qxSettled = 0;
}
try {
const _vb = typeof window.bbALVenueBackfillFromQxStore === "function" ? window.bbALVenueBackfillFromQxStore() : 0;
if (_vb) log("Settle pass: backfilled venue role (home/away) for " + _vb + " run(s) from the verified game store.");
} catch (_vbErr) {}
try {
if (typeof window.bbALPurgeUnsettledRecords === "function") {
Promise.resolve(window.bbALPurgeUnsettledRecords(7 * 24 * 36e5)).then(function(pr) {
const n = pr && Number(pr.rows) || 0;
if (n) log("Settle pass: auto-removed " + n + " ungraded record(s) for games older than the 7-day settle window (NO PLAY included); nothing graded was touched.");
}).catch(function(_pe) {});
}
} catch (_puErr) {}
/* Design: The server settles learner games; a phone only receives the results. */
const ev = window.__bbShadowRun === true || options && options.user === true ? pendingLedgerEvents().sort((a, b) => a.t - b.t) : [], attempted = new Set;
let settled = 0, i = 0, tried = 0, answered = 0, memSettled = 0, feedMiss = 0;
const missByLeague = new Map;
const worker = async () => {
while (i < ev.length) {
const e = ev[i++];
let comp = null, final = false;
for (let a = 0; a < 2 && !final; a++) {
comp = await fetchCompetitionFor(e.league, e.eventId);
tried++;
if (comp) answered++;
else if (a === 0) await sleepMs(1200);
attempted.add(e.k);
try {
final = !!comp && (typeof bbIsCompetitionFinalStatus === "function" ? bbIsCompetitionFinalStatus(comp) : !!(comp.status && comp.status.type && (comp.status.type.completed || comp.status.type.state === "post")));
} catch (_e) {}
if (comp) break;
}
if (!final) {
try {
const synth = bbALMemoryCompetitionFor(e);
if (synth) {
comp = synth;
final = true;
}
} catch (_eM) {}
}
if (final || (comp && typeof window.bbALExplicitVoid === "function" && window.bbALExplicitVoid(comp, e.batches[0]))) {
try {
if (window.bbALSettleFromCompetition(e.eventId, comp, true)) {
settled++;
if (comp && comp.fromMemory === true) memSettled++;
}
} catch (_e) {}
}
if (!comp) {
feedMiss++;
const lk = norm(e.league || "?");
missByLeague.set(lk, (missByLeague.get(lk) || 0) + 1);
}
if (i % 40 === 0) {
try {
refreshUi(true);
} catch (_u) {}
}
await sleep0();
}
};
await Promise.all([ worker(), worker(), worker(), worker() ]);
const unresolved = allRowsRaw().filter(({b: b, m: m}) => !m.result && num(b && b.eventDateMs) != null && b.eventDateMs < nowMs() - SETTLE_GRACE_MS).length;
S.settle.settled = (S.settle.settled || 0) + settled;
S.settle.memorySettled = (S.settle.memorySettled || 0) + memSettled;
S.settle.lastMissByLeague = Object.fromEntries(missByLeague);
const missTxt = missByLeague.size ? " Events with no result source yet: " + Array.from(missByLeague.entries()).sort((x, y) => y[1] - x[1]).slice(0, 6).map(p => p[0] + " " + p[1]).join(" · ") + "." : "";
if (settled || qxSettled || unresolved || feedMiss) log("Settle pass: settled " + settled + " game(s)" + (memSettled ? " (" + memSettled + " from stored game memory)" : "") + (qxSettled ? " (" + qxSettled + " from verified game store)" : "") + "; retained " + unresolved + " unresolved market record(s) for retry/review." + missTxt);
saveNow();
refreshUi(true);
return {
ok: true,
settled: settled,
attemptedEvents: attempted.size,
requests: tried,
responses: answered,
purged: 0,
unresolvedPreserved: unresolved,
feedOk: tried === 0 || answered > 0
};
} catch (e) {
const message = String(e && e.message || e);
noteError("catchUpSettle: " + message, "omega");
return {
ok: false,
error: message
};
} finally {
settleBusy = false;
}
}
const BB_SETTLE_SERVER_ENABLE_KEY = "BB_SETTLE_SERVER_ENABLE_AT_V1";
async function bbSettleServerEnable(force) {
try {
if (!bbALVaultUser()) return false;
const nowEn = Date.now();
if (!force) {
if (window.__bbSettleServerEnabledAt && nowEn - window.__bbSettleServerEnabledAt < 24 * 60 * 60 * 1000) return false;
let last = 0;
try {
last = Number(localStorage.getItem(BB_SETTLE_SERVER_ENABLE_KEY) || 0);
} catch (_eLs) {}
if (nowEn - last < 24 * 60 * 60 * 1000) return false;
}
await bbALVaultFetch("settle", {
method: "POST",
body: JSON.stringify({
enabled: true
})
});
window.__bbSettleServerEnabledAt = nowEn;
try {
localStorage.setItem(BB_SETTLE_SERVER_ENABLE_KEY, String(nowEn));
} catch (_eLs2) {}
return true;
} catch (_e) {
return false;
}
}
window.__bbSettlePullBusy = false;
function settleResultNotNeeded(id) {
const st = AL(), mine = (st && Array.isArray(st.batches) ? st.batches : []).filter(b => b && String(b.eventId || "") === id);
if (mine.length) return mine.every(b => Array.isArray(b.markets) && b.markets.length > 0 && b.markets.every(m => !m || m.result || m.settlementNote && !/^Actual market value recorded/i.test(String(m.settlementNote))));
const v = st && st.vault || {};
return v.lastMissedCount === 0 && Date.now() - (Date.parse(v.lastRestoreAt || "") || 0) < 9e5;
}
window.bbSettleResultNotNeeded = settleResultNotNeeded;
