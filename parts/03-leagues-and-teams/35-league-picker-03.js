/* PART of index.html. */
function go(y) {
var L = letterAtY(y);
if (offs[L] == null) {
var i = letters.indexOf(L), k;
for (k = i; k < letters.length && offs[letters[k]] == null; k++) ;
if (k >= letters.length) for (k = i; k >= 0 && offs[letters[k]] == null; k--) ;
L = letters[k];
}
if (L && L !== lastJ) {
lastJ = L;
jump(L);
}
}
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
}, {
passive: true
});
az.addEventListener("touchcancel", function() {
dragging = false;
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
}, {
passive: true
});
az.addEventListener("pointercancel", function() {
dragging = false;
}, {
passive: true
});
}
sel.addEventListener("input", label);
sel.addEventListener("change", label);
window.addEventListener("pageshow", label);
document.addEventListener("visibilitychange", function() {
if (!document.hidden) label();
});
label();
btn.style.display = "flex";
sel.style.display = "none";
window.bbLeaguePicker = {
open: open,
close: close,
jump: jump,
refresh: label
};
setTimeout(label, 0);
setTimeout(label, 250);
setTimeout(label, 900);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
