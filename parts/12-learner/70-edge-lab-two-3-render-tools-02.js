/* PART of index.html. Inside bbEdgeLab2Module, piece 3 of 4. */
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
