/* PART of index.html. Inside installBBOmega, piece 12 of 19. */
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
