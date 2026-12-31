/* PART of index.html. Inside , piece 14 of 15. */
var resumePending = counts(dayKeyOf(S.cfg.day)).pending > 0;
runLoop(!resumePending).catch(function(e) {
ctx.lastErr = String(e && e.message || e);
render();
});
});
$("apPause").addEventListener("click", pauseRun);
bindMulti();
$("apClear").addEventListener("click", clearAll);
$("apForget").addEventListener("click", forgetAll);
document.addEventListener("visibilitychange", function() {
if (document.visibilityState === "visible" && ctx.running) acquireWake();
});
}
