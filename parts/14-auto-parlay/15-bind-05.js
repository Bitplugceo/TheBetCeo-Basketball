/* PART of index.html. Inside , piece 14 of 15. */
var L = letters[i], k;
if (!$("apLL_" + L)) {
for (k = i; k < letters.length && !$("apLL_" + letters[k]); k++) ;
if (k >= letters.length) for (k = i; k >= 0 && !$("apLL_" + letters[k]); k--) ;
L = letters[k];
}
if (L && L !== lastJ) {
lastJ = L;
jump(L);
}
}
az.addEventListener("click", function(e) {
var b = e.target && e.target.closest ? e.target.closest("b[data-l]") : null;
if (b && !b.classList.contains("off")) jump(b.dataset.l);
});
az.addEventListener("touchstart", function(e) {
var t = e.touches && e.touches[0];
if (t) {
dragging = true;
lastJ = "";
go(t.clientY);
}
}, {
passive: true
});
az.addEventListener("touchmove", function(e) {
var t = e.touches && e.touches[0];
if (t && dragging) go(t.clientY);
}, {
passive: true
});
az.addEventListener("touchend", function() {
dragging = false;
lastJ = "";
}, {
passive: true
});
az.addEventListener("touchcancel", function() {
dragging = false;
lastJ = "";
}, {
passive: true
});
if (window.PointerEvent) {
az.addEventListener("pointerdown", function(e) {
if (e.pointerType === "touch") return;
dragging = true;
lastJ = "";
try {
az.setPointerCapture(e.pointerId);
} catch (_e) {}
go(e.clientY);
}, {
passive: true
});
az.addEventListener("pointermove", function(e) {
if (e.pointerType !== "touch" && dragging) go(e.clientY);
}, {
passive: true
});
az.addEventListener("pointerup", function() {
dragging = false;
lastJ = "";
}, {
passive: true
});
az.addEventListener("pointercancel", function() {
dragging = false;
lastJ = "";
}, {
passive: true
});
}
})();
$("apLeagueAll").addEventListener("click", function() {
var boxes = $("apLeagueList").querySelectorAll("input[value]");
if (!boxes.length) return;
Array.prototype.forEach.call(boxes, function(cb) {
cb.checked = true;
setLeague(cb.value, true);
});
save();
updateLeagueCount();
});
$("apLeagueNone").addEventListener("click", function() {
Array.prototype.forEach.call($("apLeagueList").querySelectorAll("input[value]"), function(cb) {
cb.checked = false;
setLeague(cb.value, false);
});
save();
updateLeagueCount();
});
$("apStart").addEventListener("click", function() {
apAskNotifyOnce();
ctx.chkNote = "";
