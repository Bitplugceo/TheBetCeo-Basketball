/* PART of index.html. Inside installBBOmega, piece 12 of 19. */
window.bbSettlePull = async function() {
try {
if (window.__bbSettlePullBusy) return {
ok: false,
skipped: true,
reason: "settle pull already running"
};
try { bbSettleServerEnable(false); } catch (_seE) {}
if (!bbALVaultUser() || !alReady()) return {
ok: false,
skipped: true
};
if (typeof window.bbALSettleFromCompetition !== "function") return {
ok: false,
skipped: true
};
if (window.__engineRunInProgress) return {
ok: false,
skipped: true
};
const pending = pendingLedgerEvents();
/* results of the last 72 hours: the hourly job leaves a file when their score was corrected */
const againIds = new Set((AL() && AL().batches || []).filter(b => b && b.eventId && Array.isArray(b.markets) && b.markets.some(m => window.bbALRecheckable && window.bbALRecheckable(m))).map(b => String(b.eventId)));
const againNow = againIds.size > 0 && nowMs() - (window.__bbSettleAgainAt || 0) > 3 * 36e5;
if (!pending.length && !againNow) return {
ok: false,
skipped: true
};
if (againNow) window.__bbSettleAgainAt = nowMs();
const pendingIds = new Set(pending.map(e => String(e.eventId)));
againIds.forEach(id => { if (pendingIds.has(id)) againIds.delete(id); });
window.__bbSettlePullBusy = true;
try {
const ids = [];
for (let round = 0; round < 6; round++) {
const list = await bbALVaultFetch("settle");
const got = (list && Array.isArray(list.ids) ? list.ids : []).map(String);
/* Design: a saved result is cleared only when this device holds the game and it is already settled, or when the whole
   learner is loaded here and no record of the game exists. A device with a partial copy must never clear results. */
const stale = got.filter(id => !pendingIds.has(id) && !againIds.has(id) && settleResultNotNeeded(id));
got.forEach(id => { if ((pendingIds.has(id) || againIds.has(id)) && ids.indexOf(id) < 0) ids.push(id); });
for (let i = 0; i < stale.length; i += 100) {
try { await bbALVaultFetch("settleack", { method: "POST", body: JSON.stringify({ ids: stale.slice(i, i + 100) }) }); } catch (_sa) {}
}
if (!(list && list.truncated) || !stale.length) break;
}
if (!ids.length) return {
ok: true,
applied: 0
};
let applied = 0;
const ack = [];
for (let i = 0; i < ids.length; i += 25) {
const part = ids.slice(i, i + 25);
let rows = [];
try {
const res = await bbALVaultFetch("settle?ids=" + encodeURIComponent(part.join(",")));
rows = res && Array.isArray(res.rows) ? res.rows : [];
} catch (_fe) {
rows = [];
}
for (const row of rows) {
try {
if (!row || row.eventId == null || !row.payload) continue;
const comp = String(row.source || "") === "sportradar" ? srMatchToEspnCompetition(row.payload, row.league || "") : row.payload;
if (!comp) continue;
if (window.bbALSettleFromCompetition(String(row.eventId), comp, true)) {
applied++;
ack.push(String(row.eventId));
} else if (againIds.has(String(row.eventId))) ack.push(String(row.eventId));
} catch (_re) {}
}
}
if (ack.length) {
for (let i = 0; i < ack.length; i += 100) {
try {
await bbALVaultFetch("settleack", {
method: "POST",
body: JSON.stringify({
ids: ack.slice(i, i + 100)
})
});
} catch (_aE) {}
}
try {
saveNow();
} catch (_sE) {}
try {
refreshUi(true);
} catch (_uE) {}
log("Worker settle pull: applied " + applied + " pre-fetched result(s) — the Worker settled these while the app was closed.");
}
return {
ok: true,
applied: applied
};
} finally {
window.__bbSettlePullBusy = false;
}
} catch (e) {
return {
ok: false,
error: String(e && e.message || e)
};
}
};
window.pendingLedgerEvents = pendingLedgerEvents;
window.loadFacts = loadFacts;
const BB_WAITING_GAMES_KV_KEY = "bbWaitingGamesSnapshotV3";
let bbWaitingGamesCache = null;
async function bbWaitingGamesSave(snap) {
return await kvSet(BB_WAITING_GAMES_KV_KEY, snap);
}
async function bbWaitingGamesLoad() {
try {
const o = await kvGet(BB_WAITING_GAMES_KV_KEY);
if (o && typeof o === "object" && Number(o.v) === 3 && Array.isArray(o.games)) return o;
} catch (_eKv) {}
return null;
}
function bbWaitingGamesCapture() {
try { if (typeof alReady === "function" && !alReady()) return null; } catch (_eR) {}
const st = AL();
const batches = st && Array.isArray(st.batches) ? st.batches : [];
const lim = nowMs() - SETTLE_GRACE_MS;
const byEv = new Map;
batches.forEach(b => {
if (!b || !b.eventId || !fin(b.eventDateMs) || b.eventDateMs >= lim || !Array.isArray(b.markets)) return;
if (!b.markets.some(m => m && !m.result)) return;
const k = norm(b.league) + ":" + String(b.eventId);
let ev = byEv.get(k);
if (!ev) {
ev = {
i: String(b.eventId),
l: norm(b.league),
n: String(b.league || ""),
a: String(b.teamAName || ""),
b: String(b.teamBName || ""),
t: Number(b.eventDateMs) || 0,
m: []
};
byEv.set(k, ev);
}
if (!ev.a && b.teamAName) ev.a = String(b.teamAName);
if (!ev.b && b.teamBName) ev.b = String(b.teamBName);
if (!ev.t && b.eventDateMs) ev.t = Number(b.eventDateMs) || 0;
b.markets.forEach(m => {
if (!m || m.result) return;
const mk2 = String(m.marketKey || "");
const ln2 = m.line != null && Number.isFinite(Number(m.line)) ? Number(m.line) : null;
if (ev.m.some(x => x && x.k === mk2 && x.ln === ln2 && String(x.pk || "").toUpperCase() === String(m.pick || "").toUpperCase())) return;
ev.m.push({
k: mk2,
ln: ln2,
pk: String(m.pick || ""),
op: m.originalPick && String(m.originalPick).toUpperCase() !== String(m.pick || "").toUpperCase() ? String(m.originalPick).toUpperCase() : "",
g: m.confidence ? String(m.confidence) : "",
av: null,
r: ""
});
});
});
if (!byEv.size) return null;
const games = Array.from(byEv.values()).sort((x, y) => x.t - y.t);
return {
v: 3,
at: nowMs(),
games: games
};
}
window.bbWaitingGamesRecapture = async function() {
try {
bbWaitingGamesEnabled = true;
try { if (typeof alReady === "function" && !alReady()) return "the records are not loaded yet; the list stays as it is"; } catch (_eR) {}
const snap = bbWaitingGamesCapture();
if (!snap) {
bbWaitingGamesCache = { v: 3, at: nowMs(), games: [], cleared: true };
await bbWaitingGamesSave(bbWaitingGamesCache);
bbRenderWaitingGames(true);
return "nothing waiting right now";
}
await bbWaitingGamesSave(snap);
bbWaitingGamesCache = snap;
bbRenderWaitingGames(true);
return "captured " + snap.games.reduce((n, g) => n + (g.m || []).length, 0) + " waiting record(s) across " + snap.games.length + " game(s)";
} catch (e) {
return "capture failed: " + String(e && e.message || e);
}
};
window.bbWaitingGamesClear = async function() {
try {
bbWaitingGamesEnabled = false;
bbWaitingGamesCache = { v: 3, at: nowMs(), games: [], cleared: true };
await bbWaitingGamesSave(bbWaitingGamesCache);
bbRenderWaitingGames(true);
return "cleared";
} catch (e) {
return "clear failed: " + String(e && e.message || e);
}
};
let bbWaitingGamesRowsHtml = "";
let bbWaitingGamesRowsKey = "";
function bbWaitingGamesMarketLabel(mk) {
const labels = {
winner: "Winner",
ft: "FT Total",
h1: "1H Total",
h2: "2H Total",
team_a: "Team A Total",
team_b: "Team B Total",
h1_team_a: "Team A 1H",
h1_team_b: "Team B 1H",
handicap: "FT Handicap",
w_ou: "Winner & Total",
q1: "Q1 Total O/U",
q2: "Q2 Total O/U",
q3: "Q3 Total O/U",
q4: "Q4 Total O/U",
q1_team_a: "Team A Q1",
q1_team_b: "Team B Q1",
hq: "Highest Quarter O/U",
lq: "Lowest Quarter O/U"
};
const k = String(mk || "").toLowerCase().trim();
return labels[k] || (mk && !/^(?:nan%?|[—–-]+|--:--|\?)$/i.test(String(mk).trim()) ? String(mk).toUpperCase() : "NaN");
}
let bbWaitingGamesEnabled = false, bbWaitingGamesLoadTried = false;
