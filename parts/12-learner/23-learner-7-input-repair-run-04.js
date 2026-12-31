/* PART of index.html. Inside installBBAutonomousLearner, piece 7 of 26. */
window.bbALPurgeNoLineRecords = bbALPurgeNoLineRecords;
(function() {
try {
const KEY = "BB_AL_NOLINE_PURGE_DONE_V1";
let tries = 0;
const attempt = function() {
try {
tries++;
if (localStorage.getItem(KEY) === "1") return;
if ((typeof bbALVaultUser !== "function" || !bbALVaultUser()) && tries < 6) {
setTimeout(attempt, 5 * 60 * 1000);
return;
}
Promise.resolve(bbALPurgeNoLineRecords()).then(function(r) {
if (r && r.failed) throw new Error("not all deleted");
try {
localStorage.setItem(KEY, "1");
} catch (_sE) {}
}).catch(function() {
setTimeout(attempt, 15 * 60 * 1000);
});
} catch (_e) {}
};
setTimeout(attempt, 2 * 60 * 1000);
} catch (_e) {}
})();
