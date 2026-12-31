/* PART of index.html. Inside installBBOmega, piece 13 of 19. */
const _gradeCell = typeof bbNormalizeGradeLabel === "function" ? bbNormalizeGradeLabel(m.g || "NaN") : (m.g || "NaN");
recs.push({
isPend: !res,
html: '<tr>' +
'<td>' + esc(formatTrackedDate(Number(g.t) || 0)) + '</td>' +
'<td style="font-weight:800; text-transform:uppercase; font-size:10px;">' + (g.l || g.n ? esc(String(typeof bbTrackerLeagueLabel === "function" && g.l ? bbTrackerLeagueLabel(g.l) : (g.n || g.l)).toUpperCase()) : '<span style="text-transform:none">NaN</span>') + '</td>' +
'<td style="font-weight:900; text-transform:uppercase;">' + esc(String(g.a || "A") + " vs " + String(g.b || "B")) + '</td>' +
'<td style="font-weight:800;">' + esc(bbWaitingGamesMarketLabel(m.k)) + '</td>' +
'<td>' + esc(typeof formatPickLine === "function" ? formatPickLine({ line: m.ln }) : (m.ln != null ? String(m.ln) : "NaN")) + '</td>' +
'<td style="white-space: nowrap; font-size: 11px;">' + _pickCell + '</td>' +
'<td class="conf-none">' + esc(_gradeCell) + '</td>' +
'<td class="' + statusCls + '"><div class="tracker-status-stack">' + statusHtml + '</div></td>' +
'</tr>'
});
});
gameRows.push({
t: Number(g.t) || 0,
hasPending: hasPending,
recs: recs
});
});
gameRows.sort((a, b) => (b.hasPending - a.hasPending) || (a.t - b.t));
const rows = [];
gameRows.forEach(gr => {
gr.recs.filter(r => r.isPend).forEach(r => rows.push(r.html));
gr.recs.filter(r => !r.isPend).forEach(r => rows.push(r.html));
});
const headKey = (bbWaitingGamesCache.at || 0) + ":" + records + ":" + pending + ":" + resolved + ":" + cyrb53(rows.join(""));
if (force !== true && headKey === bbWaitingGamesRowsKey && bbWaitingGamesRowsHtml) return;
bbWaitingGamesRowsKey = headKey;
const sep = '<tr><td colspan="8" style="padding:8px 10px;text-align:left;">' +
'<span style="color:#d4af37;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.6px;">\u23f3 Waiting for result \u2014 ' + records + ' record(s) \u00b7 ' + pending + ' pending \u00b7 ' + resolved + ' settled \u00b7 ' + games.length + ' game(s)</span>' +
'<span style="font-size:9px;color:#888;margin-left:8px;">one-time frozen snapshot of the stagnant backlog \u00b7 captured ' + esc(new Date(Number(bbWaitingGamesCache.at) || Date.now()).toLocaleString()) + ' \u00b7 new games are never added automatically \u00b7 rows stay listed after settlement until you clear them \u00b7 settled by the browser settler + the 24/7 Worker, never by hand</span>' +
'<button type="button" onclick="bbWaitingGamesRecapture().then(t => alert(t))" style="font-size:9px;padding:2px 8px;margin-left:8px;">Update snapshot</button>' +
'<button type="button" onclick="if (confirm(\'Remove the waiting records from this table? Ledger data is not touched.\')) bbWaitingGamesClear().then(t => alert(t))" style="font-size:9px;padding:2px 8px;margin-left:4px;">Clear list</button>' +
'</td></tr>';
bbWaitingGamesRowsHtml = sep + rows.join("");
body.innerHTML = bbWaitingGamesRowsHtml;
};
window.bbRenderWaitingGames = bbRenderWaitingGames;
let lastStoreGuard = 0;
function storageGuard(force) {
if (!force && nowMs() - lastStoreGuard < 10 * 6e4) return;
lastStoreGuard = nowMs();
try {
if (typeof window.bbLsChars === "function" && window.bbLsChars() * 2 > 3.6 * 1048576) {
const freed = window.bbFreeStorage();
log("Storage steward freed " + (freed * 2 / 1048576).toFixed(2) + " MB of browser storage.");
save();
}
} catch (_e) {}
}
function changepoints(rows) {
const out = {}, by = {};
rows.forEach(r => {
(by[r.mk] = by[r.mk] || []).push(r);
});
Object.keys(by).forEach(mk => {
const a = by[mk].map(r => ({
t: r.t,
e: r.actual - r.p0
}));
const n = a.length;
if (n < 40) return;
const pre = [ 0 ], sq = [ 0 ];
a.forEach(x => {
pre.push(pre[pre.length - 1] + x.e);
sq.push(sq[sq.length - 1] + x.e * x.e);
});
let best = null;
for (let k = 15; k <= n - 15; k++) {
const n1 = k, n2 = n - k, m1 = pre[k] / n1, m2 = (pre[n] - pre[k]) / n2, v1 = sq[k] / n1 - m1 * m1, v2 = (sq[n] - sq[k]) / n2 - m2 * m2, se = Math.sqrt(Math.max(.25, v1) / n1 + Math.max(.25, v2) / n2), t = (m2 - m1) / se;
if (!best || Math.abs(t) > Math.abs(best.t)) best = {
k: k,
t: t,
d: m2 - m1
};
}
if (best && Math.abs(best.t) >= 3.5 && Math.abs(best.d) >= .5) out[mk] = {
at: a[best.k].t,
shift: +best.d.toFixed(2),
t: +best.t.toFixed(1),
n: n
};
});
return out;
}
