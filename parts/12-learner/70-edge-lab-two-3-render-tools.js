/* PART of index.html. Inside bbEdgeLab2Module, piece 3 of 4. */
function toCsv(head, rows) {
return [ head.join(",") ].concat(rows.map(function(r) {
return r.map(csvCell).join(",");
})).join("\n");
}
function stamp() {
var d = new Date;
function z(n) {
return ("0" + n).slice(-2);
}
return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + "-" + z(d.getHours()) + z(d.getMinutes());
}
async function deliver(name, text, mime) {
try {
var file = new File([ text ], name, {
type: mime
});
if (navigator.canShare && navigator.canShare({
files: [ file ]
})) {
await navigator.share({
files: [ file ],
title: name
});
return "Shared";
}
} catch (e) {
if (e && e.name === "AbortError") return "Cancelled";
}
try {
var url = URL.createObjectURL(new Blob([ text ], {
type: mime
})), a = document.createElement("a");
a.href = url;
a.download = name;
document.body.appendChild(a);
a.click();
setTimeout(function() {
a.remove();
URL.revokeObjectURL(url);
}, 4e3);
return "Downloaded";
} catch (e) {}
try {
await navigator.clipboard.writeText(text);
return "Copied to clipboard";
} catch (e) {}
return "Could not save";
}
function exportPicksCsv() {
var head = [ "date", "league", "home", "away", "market", "pick", "line", "grade", "status", "final_score", "closing_line", "clv", "data_quality", "created_at" ];
var rows = pool().map(function(p) {
var d = dqOfPick(p);
return [ p.eventDate || "", p.league || "", p.homeTeam || "", p.awayTeam || "", p.marketName || p.marketKey || "", p.pick || p.displayPick || "", lineOf(p), gradeOf(p), p.resultStatus || "pending", p.finalScore || (p.actualScore != null && p.actualScore !== "" ? p.actualScore : p.actualValue != null ? p.actualValue : ""), p.closingLine, p.clv, d ? d.level : "", p.createdAt || "" ];
});
return deliver("thebetceo-picks-" + stamp() + ".csv", toCsv(head, rows), "text/csv");
}
function exportLedgerCsv() {
var head = [ "league", "market", "grade", "result", "win_probability", "edge", "event_date", "settled_at", "type" ];
var rows = H.ledgerRows(H.alState()).map(function(r) {
return [ r.league, r.market, r.grade, r.result, r.p, r.edge, r.t ? new Date(r.t).toISOString() : "", r.settled ? new Date(r.settled).toISOString() : "", r.shadow ? "auto-paused" : "play" ];
});
return deliver("thebetceo-ledger-" + stamp() + ".csv", toCsv(head, rows), "text/csv");
}
function exportBackup() {
var st = AppState.tracker.state, f = fingerprint();
var body = {
kind: "bb-tracker-backup",
version: 1,
exportedAt: (new Date).toISOString(),
fingerprint: f.code,
counts: f.c,
state: {
activePicks: st.activePicks || [],
archivedPicks: st.archivedPicks || [],
deletedSignatures: st.deletedSignatures || [],
lifetimeLedger: st.lifetimeLedger || null
},
history: typeof bbTrackerHistoryMeta === "function" ? bbTrackerHistoryMeta(st) : null
};
return deliver("thebetceo-backup-" + stamp() + ".json", JSON.stringify(body, function(k, v) {
return k === "diagnostics" ? undefined : v;
}), "application/json");
}
async function restoreFrom(text) {
var o = JSON.parse(text), st = o && o.state ? o.state : o;
var listOk = function(a) { return a == null || Array.isArray(a) && a.every(function(p) { return p && typeof p === "object" && !Array.isArray(p); }); };
if (!st || !Array.isArray(st.activePicks) && !Array.isArray(st.archivedPicks) || !listOk(st.activePicks) || !listOk(st.archivedPicks)) throw new Error("This file is not a tracker backup.");
var before = AppState.tracker.state, live0 = { activePicks: before.activePicks || [], archivedPicks: before.archivedPicks || [], deletedSignatures: before.deletedSignatures || [] };
var total = (st.activePicks || []).length + (st.archivedPicks || []).length;
if (!confirm("Restore " + total + " picks from this backup?\n\nThey are merged with what you have now; nothing is erased. Picks you deleted on purpose stay deleted.")) return "Cancelled";
var incoming = {
activePicks: st.activePicks || [],
archivedPicks: st.archivedPicks || [],
deletedSignatures: st.deletedSignatures || [],
lifetimeLedger: st.lifetimeLedger || null
};
var held = live0.activePicks.concat(live0.archivedPicks), goneList = (live0.deletedSignatures || []).concat((Array.isArray(st.deletedSignatures) ? st.deletedSignatures : []).filter(function(d) { return !held.some(function(p) { return isPickDeleted(p, [ d ]); }); }));
var merged = mergeTrackerStates(AppState.tracker.state, Object.assign({}, AppState.tracker.state, incoming, {
deletedSignatures: goneList
}));
AppState.tracker.state = normalizeTrackerState(merged);
if (typeof rebuildTrackerStats === "function") rebuildTrackerStats();
if (typeof saveTrackerStateToLocal === "function") await saveTrackerStateToLocal();
if (typeof scheduleTrackerSave === "function") scheduleTrackerSave();
if (typeof renderTrackedPicks === "function") renderTrackedPicks();
var added = (AppState.tracker.state.activePicks || []).length + (AppState.tracker.state.archivedPicks || []).length - live0.activePicks.length - live0.archivedPicks.length;
return "Added " + Math.max(0, added) + " of " + total + " picks; the others were already here or were deleted on purpose";
}
function pickBackupFile(cb) {
var inp = document.createElement("input");
inp.type = "file";
inp.accept = ".json,application/json";
inp.onchange = function() {
var f = inp.files && inp.files[0];
if (!f) return;
var r = new FileReader;
r.onload = function() {
cb(String(r.result || ""));
};
r.readAsText(f);
};
inp.click();
}
function renderTools() {
var f = fingerprint(), s = syncState(), s2 = loadS(), w = W.status(), perm = notifPerm(), h = "";
var tag = s.level === "ok" ? '<b class="el-pos">In sync</b>' : s.level === "bad" ? '<b class="el-neg">Sync problem</b>' : s.level === "wait" ? "Waiting for first sync" : '<b class="el-neg">Stale</b>';
h += '<div class="el-card"><div class="el-k">Sync status</div><p class="el-p">' + tag + " · last pull " + ago(sync.lastPull) + " · last push " + ago(sync.lastPush) + (sync.lastErr ? " · " + esc(sync.lastErr) : "") + "</p>";
h += '<div class="el-grid"><div><span>Fingerprint</span><b>#' + f.code + "</b></div><div><span>Picks in pool</span><b>" + f.n + "</b></div><div><span>Record</span><b>" + f.c.w + "-" + f.c.l + "-" + f.c.p + "</b></div><div><span>Open</span><b>" + f.c.open + (f.c.v ? " · " + f.c.v + " void" : "") + "</b></div></div>";
h += '<p class="el-p">Open this on both devices. If the <b>#</b> codes are identical, Safari and the home-screen app hold the same picks, results and closing lines.</p><button type="button" class="el-btn" id="tlSync">Sync now</button></div>';
h += '<div class="el-card"><div class="el-k">Backup and export</div><p class="el-p">Your pick history drives the automatic decisions, so keep a copy. The backup file restores everything; the CSV files open in any spreadsheet.</p>' + '<button type="button" class="el-btn" id="tlBackup">Backup (JSON)</button> <button type="button" class="el-btn" id="tlPicks">Picks (CSV)</button> <button type="button" class="el-btn" id="tlLedger">Ledger (CSV)</button> <button type="button" class="el-btn" id="tlRestore">Restore…</button><p class="el-p" id="tlMsg"></p></div>';
h += '<div class="el-card"><div class="el-k">Notifications</div><p class="el-p">Status: <b>' + (perm === "granted" ? "on" : perm === "denied" ? "blocked in iPhone settings" : perm === "unsupported" ? "not supported here" : "off") + "</b>. You get alerts when a pick settles, a line has moved against you when you press Check lines now, or a market is paused or reopened.</p>";
h += '<label class="el-chk"><input type="checkbox" id="ntAlerts"' + (s2.notify.alerts ? " checked" : "") + '> Line alerts</label><label class="el-chk"><input type="checkbox" id="ntSettled"' + (s2.notify.settled ? " checked" : "") + '> Pick settled</label><label class="el-chk"><input type="checkbox" id="ntPause"' + (s2.notify.pause ? " checked" : "") + "> Pause / reopen</label>";
h += '<button type="button" class="el-btn" id="ntEnable">' + (perm === "granted" ? "Send test" : "Enable notifications") + "</button>";
h += '<p class="el-p"><small>With the app closed, only settled picks can reach you, and only when background notifications are on (the bell on the debug page). Line and pause alerts arrive while the app is open.</small></p></div>';
h += '<div class="el-card"><div class="el-k">Background worker</div><p class="el-p">Heavy statistics (the learning scans and the pause calculation) run on a separate thread so scrolling and taps stay smooth. Worker: <b>' + (w.running ? "running" : w.broken ? "unavailable, using the normal path" : "idle") + "</b> · jobs " + w.jobs + " · fallbacks " + w.fallbacks + ".</p></div>";
return h;
}
function afterTools(body) {
function on(id, fn) {
var el = body.querySelector("#" + id);
if (el) el.onclick = fn;
}
function msg(t) {
var m = body.querySelector("#tlMsg");
if (m) m.textContent = t;
}
on("tlSync", function() {
syncNow();
});
on("tlBackup", async function() {
msg(await exportBackup());
});
on("tlPicks", async function() {
msg(await exportPicksCsv());
});
on("tlLedger", async function() {
msg(await exportLedgerCsv());
});
on("tlRestore", function() {
pickBackupFile(async function(t) {
try {
msg(await restoreFrom(t));
} catch (e) {
msg("Restore failed: " + (e && e.message || e));
}
});
});
[ "ntAlerts:alerts", "ntSettled:settled", "ntPause:pause" ].forEach(function(x) {
var p = x.split(":"), el = body.querySelector("#" + p[0]);
if (el) el.onchange = function() {
var s = loadS();
s.notify[p[1]] = el.checked;
saveS(s);
};
});
on("ntEnable", async function() {
if (notifPerm() === "granted") {
var ok = await notify("test", "TheBetCeo", "Notifications are working.", "test");
var b = body.querySelector("#ntEnable");
if (b) b.textContent = ok ? "Sent ✓" : "Could not send";
return;
}
try {
if (typeof Notification !== "undefined") await Notification.requestPermission();
} catch (e) {}
EL.refresh();
});
}
EL.registerTab("lines", "Lines", renderLines, function(body) {
var b = body.querySelector("#elLineNow");
if (b) b.onclick = async function() {
b.disabled = true;
b.textContent = "Checking…";
await lineWatchTick(true);
EL.refresh();
};
});
EL.registerTab("dq", "Quality", renderQuality);
EL.registerTab("tools", "Tools", renderTools, afterTools);
EL.dq = {
dq: dq,
dqOfPick: dqOfPick
};
EL.sync = {
fingerprint: fingerprint,
now: syncNow
};
EL._pure2 = {
dq: dq,
fingerprint: fingerprint,
toCsv: toCsv,
fnv: fnv
};
function init() {
wrap("pushTrackerStateToServer", function(r, e) {
if (e) {
sync.lastErr = String(e.message || e).slice(0, 100);
} else if (r && r.ok === false) {
sync.lastErr = "push rejected";
} else {
sync.lastPush = Date.now();
}
});
wrap("hydrateTrackedPicks", function(r, e) {
if (e) sync.lastErr = String(e.message || e).slice(0, 100); else if (typeof g_bbHydrateMiss !== "undefined" && g_bbHydrateMiss) sync.lastErr = "the server did not answer"; else {
sync.lastPull = Date.now();
sync.lastErr = "";
}
});
setTimeout(function() {
try {
refreshScopes();
} catch (e) {}
}, 15e3);
setInterval(function() {
if (!document.hidden && (!window.bbBgOk || window.bbBgOk())) {
try {
EL.scopes(false);
} catch (e) {}
}
}, 3e5);
setInterval(function() {
settledWatch();
}, 3e4);
setTimeout(settledWatch, 5e3);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
