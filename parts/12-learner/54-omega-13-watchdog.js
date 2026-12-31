/* PART of index.html. Inside installBBOmega, piece 13 of 19. */
async function bbRenderWaitingGames(force) {
const body = document.getElementById("waitingGamesBody");
if (!body) return;
/* a saved list is looked for once after the page has loaded */
if (!bbWaitingGamesEnabled && !bbWaitingGamesCache && !bbWaitingGamesLoadTried) {
bbWaitingGamesLoadTried = true;
const saved = await bbWaitingGamesLoad();
if (saved && saved.games.length && !bbWaitingGamesCache) {
bbWaitingGamesEnabled = true;
bbWaitingGamesCache = saved;
}
}
if (!bbWaitingGamesEnabled) {
if (bbWaitingGamesRowsKey !== "off") {
bbWaitingGamesRowsKey = "off";
bbWaitingGamesRowsHtml = "";
body.innerHTML = "";
}
return;
}
if (!bbWaitingGamesCache) bbWaitingGamesCache = await bbWaitingGamesLoad();
if (!bbWaitingGamesCache) {
try {
const snap = bbWaitingGamesCapture();
if (snap && snap.games.length) {
await bbWaitingGamesSave(snap);
bbWaitingGamesCache = snap;
}
} catch (_cE) {}
}
if (!bbWaitingGamesCache || !Array.isArray(bbWaitingGamesCache.games) || !bbWaitingGamesCache.games.length) {
if (bbWaitingGamesRowsKey !== "empty") {
bbWaitingGamesRowsKey = "empty";
bbWaitingGamesRowsHtml = "";
body.innerHTML = "";
}
return;
}
const live = new Map;
try {
const st = AL();
(st && Array.isArray(st.batches) ? st.batches : []).forEach(b => {
if (!b || !b.eventId) return;
const k = norm(b.league) + ":" + String(b.eventId);
const mkts = Array.isArray(b.markets) ? b.markets : [];
const prev = live.get(k);
const entry = prev || { raw: [] };
mkts.forEach(m => {
if (!m) return;
const nm = {
k: String(m && m.marketKey || ""),
ln: m && m.line != null && Number.isFinite(Number(m.line)) ? Number(m.line) : null,
av: m && m.actualValue != null && Number.isFinite(Number(m.actualValue)) ? Number(m.actualValue) : null,
r: m && m.result ? String(m.result) : ""
};
const idx = entry.raw.findIndex(x => x && x.k === nm.k && x.ln === nm.ln);
if (idx < 0) entry.raw.push(nm);
else {
const cur = entry.raw[idx];
const curRank = (cur.r ? 2 : 0) + (cur.av != null ? 1 : 0);
const nmRank = (nm.r ? 2 : 0) + (nm.av != null ? 1 : 0);
if (nmRank > curRank) entry.raw[idx] = nm;
}
});
if (!prev) live.set(k, entry);
});
} catch (_lE) {}
const games = bbWaitingGamesCache.games;
let records = 0, pending = 0, resolved = 0;
const gameRows = [];
games.forEach(g => {
const lv = live.get(String(g.l || norm(g.l)) + ":" + String(g.i));
const recs = [];
let hasPending = false;
(g.m || []).forEach(m => {
if (!m) return;
records++;
const lm = lv && Array.isArray(lv.raw) ? (lv.raw.find(x => x && x.k === m.k && x.ln === m.ln && x.r) || lv.raw.find(x => x && x.k === m.k && x.ln === m.ln) || null) : null;
const res = lm && lm.r ? String(lm.r) : (m.r || "");
const av = lm && lm.av != null ? lm.av : m.av;
if (res) resolved++;
else {
pending++;
hasPending = true;
}
const statusCls = !res ? "track-pending" : res === "WIN" ? "track-win" : res === "LOSS" ? "track-loss" : res === "PUSH" ? "track-push" : "track-pending";
let statusHtml = '<div style="font-weight:900; font-size:10px;">' + esc(res ? res.toUpperCase() : "PENDING") + '</div>';
if (res && av != null) {
statusHtml += '<div class="tracker-status-score" style="font-size:9px; font-weight:800; line-height:1.15; margin-top:2px; color:inherit; opacity:0.95;">' + esc(String(av)) + '</div>';
}
const _npPk = /^NO\s*PLAY$/i.test(String(m.pk || ""));
const _showPk = _npPk && m.op ? m.op : String(m.pk || "NaN").replace(/^[—–-]+$/, "NaN");
const _pkMain = typeof formatTotalsPickWithLine === "function" ? formatTotalsPickWithLine(_showPk, m.k, m.ln) : _showPk;
let _pickCell;
if (_npPk && m.op) {
const _pkWas = typeof formatTotalsPickWithLine === "function" ? formatTotalsPickWithLine(m.op, m.k, m.ln) : m.op;
_pickCell = '<span style="font-weight:800;">NO PLAY</span> <span style="opacity:0.65;font-size:9px;">was ' + esc(_pkWas) + '</span>';
} else {
_pickCell = esc(_pkMain);
}
