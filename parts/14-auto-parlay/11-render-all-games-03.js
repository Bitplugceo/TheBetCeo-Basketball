/* PART of index.html. Inside , piece 10 of 15. */
function row(it, g, isBackup, rank, pickCount) {
var b = it;
var match = MatchOpen.link({ league: g.league, id: g.value, home: g.home, away: g.away, start: startMs(g) });
if (!isBackup && ctx.fullView !== true && Number(pickCount) > 1) {
match += '<span class="apMk">' + Number(pickCount) + " markets qualified</span>";
}
var first = isBackup ? "<td>↳ Backup<br>" + esc(fmtTime(g)) + "</td><td>" + esc(g.leagueLabel || g.league || "NaN") + "</td><td>" + MatchOpen.link({ league: g.league, id: g.value, home: g.home, away: g.away, start: startMs(g) }) + "</td>" : "<td>" + (rank ? "<b>#" + Number(rank) + "</b><br>" : "") + esc(fmtTime(g)) + "</td><td>" + esc(g.leagueLabel || g.league || "NaN") + "</td><td>" + match + "</td>";
return "<tr" + (isBackup ? ' class="apSub"' : b.lock ? ' class="apTop apMain"' : ' class="apMain"') + ">" + first + "<td>" + esc(marketLabel(b, g)) + "</td>" + "<td>" + esc(lineOf(b)) + "</td>" + "<td>" + esc(pickLabel(b, g)) + (isLocked(b, g) ? ' <span class="lock">🔒</span>' : "") + (b.lineNote ? '<div style="font-size:9px;font-weight:600;opacity:.75;white-space:normal">' + esc(b.lineNote) + "</div>" : "") + "</td>" + "<td>" + esc(b.grade || "NaN") + DataQuality.html(b) + "</td>" + '<td class="apWin">' + (fin(b.win) ? Math.round(Number(b.win) * 100) + "%" : "NaN") + "</td></tr>";
}
var AP_TABLE_ROW_CAP = 60;
var shownGroups = groups;
if (ctx.fullView !== true && groups.length > AP_TABLE_ROW_CAP) {
if (ctx.showAllDk !== dk) {
ctx.showAllRows = false;
}
if (ctx.showAllRows === true) {
ctx.showAllDk = dk;
} else shownGroups = groups.slice(0, AP_TABLE_ROW_CAP);
} else {
ctx.showAllRows = false;
}
ctx.showAllDk = dk;
var capNote = ctx.fullView !== true && shownGroups.length < groups.length ? '<div class="apMuted" style="padding:0 12px 8px;font-size:12px;line-height:1.35">Showing first ' + shownGroups.length + " of " + groups.length + ' games &middot; <a href="#" style="color:inherit;text-decoration:underline" onclick="event.preventDefault();window.__bbApShowAllRows&&window.__bbApShowAllRows()">Show all ' + groups.length + "</a></div>" : "";
var rows = [];
shownGroups.forEach(function(gr, i) {
rows.push(row(gr.main, gr.g, false, i + 1, new Set(gr.picks.map(function(p) { return String(p && p.marketKey || ""); })).size));
if (ctx.fullView === true) {
gr.backups.forEach(function(b) {
rows.push(row(b, gr.g, true, 0, 0));
});
}
});
if (ctx.fullView !== true && liveRows.length) rows.push.apply(rows, liveRows);
var countHead = ctx.fullView !== true && groups.length ? '<div class="apSectionTitle">Qualifying plays · ' + groups.length + " · Selected legs · " + ctx.tableSel.length + " (" + activeRankMode + SlipMix.said(parlaySelection.low || 0) + ")</div>" + "" /* Design: No notes above the Auto Parlay table. */ : "";
wrap.innerHTML = countHead + capNote + '<div class="apTblWrap"><table id="apAllTbl"' + (ctx.fullView === true ? ' class="apFull"' : "") + "><thead><tr>" + "<th>Time</th><th>League</th><th>Match</th><th>Market</th><th>Line</th><th>Pick</th><th>Grade</th><th>Win%</th>" + "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div>";
}
function makeSlipSnapshot(sel) {
return Object.freeze((Array.isArray(sel) ? sel : []).map(function(g) {
g = g || {};
var b = g.best || {}, k = b.book || {};
var bk = Object.freeze({
eventId: String(k.eventId || ""),
marketId: String(k.marketId || ""),
specifier: k.specifier == null ? null : String(k.specifier),
outcomeId: String(k.outcomeId || "")
});
var best = Object.freeze({
market: b.market,
marketKey: String(b.marketKey || ""),
sel: b.sel || undefined,
pick: String(b.pick || ""),
side: String(b.side || ""),
line: b.line,
providerLine: b.providerLine == null || b.providerLine === "" ? undefined : b.providerLine,
providerSide: String(b.providerSide || ""),
reach: b.reach,
dq: b.dq || null,
grade: b.grade,
win: b.win,
evp: g.cal && fin(g.cal.p) ? Number(g.cal.p) : Number(b.win),
push: b.push,
projection: b.projection == null ? null : b.projection,
book: bk
});
return Object.freeze({
key: String(g.key || ""),
value: String(g.value || ""),
league: String(g.league || ""),
leagueLabel: String(g.leagueLabel || g.league || ""),
home: String(g.home || ""),
away: String(g.away || ""),
eventDate: String(g.eventDate || ""),
best: best
});
}));
}
function slipSnapshotKey(sel) {
return JSON.stringify((Array.isArray(sel) ? sel : []).map(function(g) {
var b = g && g.best || {}, k = b.book || {};
return [ String(g && g.key || ""), String(g && g.home || ""), String(g && g.away || ""), String(g && g.eventDate || ""), String(b.marketKey || ""), String(b.pick || ""), String(b.line == null ? "" : b.line), String(b.providerLine == null ? "" : b.providerLine), String(b.providerSide || ""), String(k.eventId || ""), String(k.marketId || ""), String(k.specifier || ""), String(k.outcomeId || ""), String(b.market || ""), String(b.side || ""), String(b.grade || ""), b.win == null ? "" : Number(b.win).toFixed(4), String(b.reach == null ? "" : JSON.stringify(b.reach)), String(b.projection == null ? "" : b.projection) ];
}));
}
