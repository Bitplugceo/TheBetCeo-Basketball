/* PART of index.html. Inside , piece 9 of 15. */
function apIntentGet() {
try {
var it = JSON.parse(localStorage.getItem(AP_INTENT_KEY) || "null");
if (!it || typeof it !== "object" || !it.dk || !(Number(it.at) <= Date.now() + 6e4 && Date.now() - Number(it.at) < AP_INTENT_MAX_MS)) return null;
return it;
} catch (e) {
return null;
}
}
function apAutoResume(triesLeft) {
var it = apIntentGet();
if (!it) {
apIntentClear();
return;
}
if (!S || ctx.running) return;
var engineReady = !!($("leagueSelect") && typeof loadFixtures === "function" && typeof bbSportyLookup === "function");
if (!engineReady) {
if (triesLeft > 0) setTimeout(function() {
apAutoResume(triesLeft - 1);
}, 1e3);
return;
}
var dk = dayKeyOf(S.cfg.day);
if (it.dk !== dk) {
var off = keyToOffset(it.dk);
if (!isFinite(off) || off < 0 || off > 1) {
apIntentClear();
return;
}
S.cfg.day = off;
dk = dayKeyOf(off);
}
if (!S.cfg.leagues.length) {
apIntentClear();
return;
}
ctx.chkDay = dayKeyOf(S.cfg.day); ctx.chkNote = "Continued automatically after the app was closed";
runLoop(false).catch(function(e) {
ctx.lastErr = String(e && e.message || e);
render();
});
}
function apAutoResumeSoon() {
if (apIntentGet()) setTimeout(function() {
apAutoResume(30);
}, 3e3); else apIntentClear();
}
function apNotifyDone() {
try {
if (!root.Notification || Notification.permission !== "granted") return;
var c = counts(dayKeyOf(S.cfg.day)), body = c.play + " play" + (c.play === 1 ? "" : "s") + " found out of " + c.total + " game" + (c.total === 1 ? "" : "s");
if (!c.total) body = apNoGamesText(dayKeyOf(S.cfg.day));
if (typeof window.bbApDone === "function") { window.bbApDone(body); return; }
if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(function(reg) {
reg.showNotification("Auto Parlay finished", {
body: body,
tag: "bb-ap-done"
});
}).catch(function() {
try {
new Notification("Auto Parlay finished", {
body: body
});
} catch (e) {}
}); else new Notification("Auto Parlay finished", {
body: body
});
} catch (e) {}
}
function apAskNotifyOnce() {
try {
if (!root.Notification || Notification.permission !== "default" || localStorage.getItem("BB_AP_NOTIF_ASKED")) return;
localStorage.setItem("BB_AP_NOTIF_ASKED", "1");
Notification.requestPermission();
} catch (e) {}
}
