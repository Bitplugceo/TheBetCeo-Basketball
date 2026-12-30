/* PART of index.html. */
(function() {
var orig = window.__bbLockShow; if (typeof orig !== "function") return;
window.__bbLockShow = function(msg) {
var ov = document.getElementById("engineLockOverlay");
if (ov && !ov.classList.contains("hidden")) { var er = document.getElementById("engineLockError"); if (er && msg && !er.textContent) er.textContent = msg; return; }
return orig(msg);
};
})();
