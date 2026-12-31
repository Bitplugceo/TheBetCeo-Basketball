/* PART of index.html. */
var t = Date.now();
if (t < window.__bbQuietUntil) return false;
if (t - window.__bbLastInteract < 2500) return false;
} catch (_e) {}
return true;
};
function quiet(ms) {
window.__bbQuietUntil = Date.now() + ms;
}
function touched() {
window.__bbLastInteract = Date.now();
}
document.addEventListener("visibilitychange", function() {
if (!document.hidden) quiet(8e3);
});
window.addEventListener("pageshow", function() {
quiet(8e3);
});
quiet(6e3);
[ "touchstart", "touchmove", "pointerdown", "keydown", "wheel" ].forEach(function(ev) {
document.addEventListener(ev, touched, {
passive: true,
capture: true
});
});
window.addEventListener("scroll", touched, {
passive: true,
capture: true
});
})();
