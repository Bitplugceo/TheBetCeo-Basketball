/* PART of index.html. Inside , piece 10 of 15. */
function lineOf(b) {
if (!b) return "NaN";
if (typeof b.line === "number" && isFinite(b.line) || typeof b.line === "string" && b.line.trim() !== "" && isFinite(Number(b.line))) return String(Number(b.line));
var t = String(b.pick || "");
var m = t.match(/-?\d+(?:\.\d+)?/g);
return m && m.length ? m[m.length - 1] : "NaN";
}
function apStoredHasH2HFail(g) {
var stored = [];
if (g && Array.isArray(g.alts)) stored = stored.concat(g.alts);
if (g && g.best) stored.push(g.best);
if (g && g.cal && g.cal.backup) stored.push(g.cal.backup);
if (g && g.backup) stored.push(g.backup);
if (g && g.backupPick) stored.push(g.backupPick);
return stored.some(function(c) {
return bbH2HHides(c);
});
}
/* why the table is empty, in one sentence */
function apNoGamesText(dk) {
var day = S.cfg.day === 1 ? "tomorrow" : "today", n = S.cfg.leagues.length;
if (!n) return "Choose a league. Its ready games stand here at once.";
if (S.run.forgot) return "All predictions are forgotten. Tap Predict to analyse the games again.";
return "No games found " + day + " in " + (n === 1 ? leagueLabel(S.cfg.leagues[0]) : "the " + n + " leagues you chose") + ".";
}
function renderAllGames(dk, c) {
var wrap = $("apAllWrap");
if (!wrap) return;
var all = scopeGames(dk).slice();
if (!all.length) {
ctx.tableSel = [];
wrap.innerHTML = '<div class="apEmpty">' + esc(ctx.running ? "Looking for games…" : apNoGamesText(dk)) + "</div>";
return;
}
function candidates(g) {
var src = [];
function addCandidate(v) {
if (!v) return;
var c = v.c && typeof v.c === "object" ? Object.assign({}, v.c) : v.pick && typeof v === "object" ? Object.assign({}, v) : null;
if (!c) return;
if (!fin(c.win) && fin(v.p)) c.win = Number(v.p);
var normalizedLegacyGrade = bbCanonicalPredictionGrade(c);
c.grade = normalizedLegacyGrade;
if (normalizedLegacyGrade !== "UNRATED") {
c.confidence = normalizedLegacyGrade;
c.confidenceDisplay = normalizedLegacyGrade;
c.confidenceGrade = normalizedLegacyGrade;
} else return;
var pick = String(c.pick || "").trim();
if (!pick || /^NO PLAY$/i.test(pick) || /^LEAN\b/i.test(pick) || !fin(c.win)) return;
if (candidateRejectReason(c, g, {}, Date.now())) return;
var _identR = resolveMarketIdentity(c);
var mkCandidate = _identR.ok ? _identR.key : "other";
if (!mkCandidate || mkCandidate === "other") {
return;
}
c.marketKey = mkCandidate;
c.marketIdentity = {
key: _identR.key,
labelKey: _identR.labelKey,
storedKey: _identR.storedKey,
verified: true
};
var allowed = typeof getAllowedMarketsForLeague === "function" ? getAllowedMarketsForLeague(g.league) : null;
if (allowed && !allowed.has(mkCandidate)) {
return;
}
if (typeof getLeagueMarketEligibility === "function") {
var marketEligibility = getLeagueMarketEligibility(g.league, mkCandidate);
if (!marketEligibility || !marketEligibility.playable) {
return;
}
}
if (bbH2HHides(c)) return;
src.push(c);
}
if (Array.isArray(g.alts)) g.alts.forEach(addCandidate);
addCandidate(g.best);
addCandidate(g.cal && g.cal.backup);
addCandidate(g.best && g.best.backup);
addCandidate(g.backup);
addCandidate(g.backupPick);
var seen = {};
src = src.filter(function(x) {
if (gradeRank(x.grade) < gradeRank(S.cfg.minGrade || "C")) return false;
var k = String(x.marketKey || "") + "|" + String(x.pick || "") + "|" + String(x.line == null ? "" : x.line);
if (seen[k]) return false;
seen[k] = 1;
return true;
});
function candidateRank(x) {
var mode = String(S.cfg.rankBy || "WIN").toUpperCase();
if (mode === "TIME") return -startMs(g);
return Number(x.win);
}
return src.sort(function(a, b) {
var ar = candidateRank(a), br = candidateRank(b);
if (ctx.sortTime === true || String(S.cfg.rankBy || "WIN").toUpperCase() === "TIME") {
return (startMs(g) || 9e15) - (startMs(g) || 9e15) || Number(b.win) - Number(a.win);
}
if (Number.isFinite(ar) !== Number.isFinite(br)) return Number.isFinite(br) ? 1 : -1;
if (Number.isFinite(ar) && Math.abs(br - ar) > 1e-9) return br - ar;
return Number(!!b.lock) - Number(!!a.lock) || gradeRank(b.grade) - gradeRank(a.grade);
});
}
var hardHiddenGames = 0;
var groups = all.map(function(g) {
var picks = g && g.status === "play" ? candidates(g) : [];
var main = picks.filter(function(x) {
return !!x.lock;
})[0] || picks[0] || null;
if (g && g.status === "play" && !picks.length && apStoredHasH2HFail(g)) hardHiddenGames++;
return {
g: g,
picks: picks,
main: main,
backups: main ? picks.filter(function(x) {
return x !== main;
}) : []
};
}).filter(function(gr) {
return !!gr.main;
});
groups.sort(function(a, b) {
var mode = ctx.sortTime === true ? "TIME" : String(S.cfg.rankBy || "WIN").toUpperCase();
if (mode === "TIME") return (startMs(a.g) || 9e15) - (startMs(b.g) || 9e15) || Number(b.main.win) - Number(a.main.win);
return Number(b.main.win) - Number(a.main.win) || gradeRank(b.main.grade) - gradeRank(a.main.grade) || (startMs(a.g) || 9e15) - (startMs(b.g) || 9e15);
});
var configuredLegCount = SlipMix.keep(S.cfg);
var activeRankMode = ctx.sortTime === true ? "TIME" : String(S.cfg.rankBy || "WIN").toUpperCase();
var parlaySelection = selectParlayEx(all, configuredLegCount, {
now: Date.now(),
track: getTrackCached(),
rankBy: activeRankMode,
minGrade: S.cfg.minGrade || "C",
requireBookIdentity: false
});
var selectedOrder = new Map;
var selectedLegs = Array.isArray(parlaySelection.sel) ? parlaySelection.sel : [];
selectedLegs.forEach(function(leg, index) {
selectedOrder.set(String(leg.key || ""), index);
var gr = groups.find(function(x) {
return String(x.g && x.g.key || "") === String(leg.key || "");
});
if (gr) {
gr.main = leg.best;
var selectedIdentity = [ leg.best && leg.best.marketKey, leg.best && leg.best.pick, leg.best && leg.best.line, leg.best && leg.best.book && leg.best.book.eventId, leg.best && leg.best.book && leg.best.book.marketId, leg.best && leg.best.book && leg.best.book.specifier, leg.best && leg.best.book && leg.best.book.outcomeId ].map(function(v) {
return String(v == null ? "" : v);
}).join("|");
gr.backups = gr.picks.filter(function(candidate) {
var candidateIdentity = [ candidate && candidate.marketKey, candidate && candidate.pick, candidate && candidate.line, candidate && candidate.book && candidate.book.eventId, candidate && candidate.book && candidate.book.marketId, candidate && candidate.book && candidate.book.specifier, candidate && candidate.book && candidate.book.outcomeId ].map(function(v) {
return String(v == null ? "" : v);
}).join("|");
return candidateIdentity !== selectedIdentity;
});
gr.selectedCal = leg.cal;
}
});
groups.sort(function(a, b) {
var ai = selectedOrder.has(String(a.g.key || "")) ? selectedOrder.get(String(a.g.key || "")) : Infinity;
var bi = selectedOrder.has(String(b.g.key || "")) ? selectedOrder.get(String(b.g.key || "")) : Infinity;
if (ai !== bi) return ai - bi;
if (activeRankMode === "TIME") return (startMs(a.g) || 9e15) - (startMs(b.g) || 9e15);
return Number(b.main && b.main.win) - Number(a.main && a.main.win) || gradeRank(b.main && b.main.grade) - gradeRank(a.main && a.main.grade);
});
ctx.tableSel = selectedLegs; ctx.canLegs = parlaySelection.games; /* how many legs there could be */
function liveStatusRows() {
if (ctx.fullView === true) return [];
return all.filter(function(g) {
return g && [ "pending", "error", "nodata", "noline", "gone" ].indexOf(g.status) >= 0 && (ctx.running || g.status !== "pending"); /* what failed stays in the table with its reason when the run is over */
}).map(function(g) {
var st = g.status === "pending" ? "PENDING" : g.status === "error" ? "ERROR" : g.status === "noline" ? "NO LINES — SKIPPED" : g.status === "gone" ? "DROPPED" : "NO DATA";
return '<tr class="apStatusRow"><td>' + esc(fmtTime(g)) + "</td><td>" + esc(g.leagueLabel || g.league || "NaN") + "</td><td>" + esc((g.home || "NaN") + " vs " + (g.away || "NaN")) + '</td><td colspan="4" style="opacity:.65">' + st + (g.err ? " · " + esc(g.err) : "") + "</td><td>NaN</td></tr>";
});
}
ctx.shown = groups.length;
var liveRows = liveStatusRows();
if (!groups.length && !liveRows.length) {
ctx.tableSel = [];
wrap.innerHTML = '<div class="apEmpty">No picks available.' + (hardHiddenGames ? " " + esc(hardHiddenGames + " game" + (hardHiddenGames === 1 ? "" : "s") + " left out in Hard: the meetings or the last five games are against the pick.") : "") + "</div>";
return;
}
/* the lock of the game; when a setting hides that pick, the pick that is shown first carries it */
function isLocked(b, g) {
var gr = groups.find(function(x) { return x.g === g; });
if (!gr) return false;
var real = [ gr.main ].concat(gr.backups).filter(function(x) { return x && x.lock; })[0];
return real ? b === real : b === gr.main && [].concat(g.alts || [], g.best || []).some(function(x) { return x && !!(x.lock || x.c && x.c.lock); }); /* a game without a lock shows none */
}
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
var countHead = ctx.fullView !== true && groups.length ? '<div class="apSectionTitle">Qualifying plays · ' + groups.length + " · Selected legs · " + ctx.tableSel.length + " (" + activeRankMode + SlipMix.said(Math.max(0, groups.length - parlaySelection.games)) + ")</div>" + "" /* Design: No notes above the Auto Parlay table. */ : "";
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
function renderBook() {
var bar = $("apBookBar"), out = $("apBookOut"), sum = $("apBookSum");
if (!bar) return;
var sel = Array.isArray(ctx.tableSel) ? ctx.tableSel : [];
var snapshot = makeSlipSnapshot(sel), key = slipSnapshotKey(snapshot);
if (ctx.bookKey !== key) {
ctx.bookKey = key;
if (out) out.innerHTML = "";
var so = $("apSplitOut");
if (so) so.innerHTML = "";
}
renderMultiTools(sel.length);
var anyPlay = false;
try {
anyPlay = ctx.shown > 0 && scopeGames(dayKeyOf(S.cfg.day)).some(function(g) {
return g && g.status === "play" && (g.best || Array.isArray(g.alts) && g.alts.length);
});
} catch (_e) {
anyPlay = false;
}
var layout = "restored-two-view-v2|" + (sel.length ? "slip" : "none") + "|" + (anyPlay ? "t" : "-");
if (bar.dataset.h !== layout) {
bar.dataset.h = layout;
var toggle = anyPlay ? '<button type="button" class="apTool" id="apAllToggle" title="All predictions and backups" aria-label="All predictions and backups" aria-pressed="false"><span>☰</span><small>C</small></button>' : "";
bar.innerHTML = sel.length ? '<button type="button" class="apTool pri" id="apBook">🎫 Book on SportyBet</button>' + toggle + '<button type="button" class="apTool" id="apCopySlip">📋 Copy slip</button>' : toggle;
}
var tg = $("apAllToggle");
if (tg) {
var onNow = ctx.fullView === true;
tg.className = "apTool" + (onNow ? " on" : "");
tg.setAttribute("aria-pressed", onNow ? "true" : "false");
tg.onclick = function() {
ctx.fullView = ctx.fullView !== true;
render();
};
}
if (!sel.length) {
if (sum) sum.textContent = "";
return;
}
if (sum) sum.textContent = "Slip · " + snapshot.length + " leg" + (snapshot.length === 1 ? "" : "s");
var bk = $("apBook");
if (bk && ctx.bookBusy && !bk.disabled) { bk.disabled = true; bk.textContent = "Checking the legs…"; } /* made anew while a booking runs */
if (bk) bk.onclick = function() {
bookSlip(snapshot, bk, $("apBookOut"), key);
};
var cp = $("apCopySlip");
if (cp) cp.onclick = function() {
copyText(parlayText(sel, dayKeyOf(S.cfg.day)), function(ok) {
cp.textContent = ok ? "✅ Copied" : "Copy not available";
clearTimeout(cp._back); cp._back = setTimeout(function () { cp.textContent = "📋 Copy slip"; }, 1800); /* only the newest tap turns the words back */
});
};
}
