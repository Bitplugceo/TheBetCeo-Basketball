/* PART of index.html. */
function measure() {
var keep = list.scrollTop;
list.scrollTop = 0;
offs = {};
Array.prototype.forEach.call(list.querySelectorAll(".bbh"), function(h) {
offs[h.textContent] = h.offsetTop;
});
list.scrollTop = keep;
}
function jump(L) {
if (offs[L] == null) measure();
var y = offs[L];
if (y != null) list.scrollTop = y;
}
var lastV = sel.value, labelPollTimer = null;
function startLabelPolling() {
if (labelPollTimer !== null) return;
labelPollTimer = setInterval(function() {
if (document.hidden) return;
if (sel.value !== lastV) {
lastV = sel.value;
label();
}
}, 700);
}
startLabelPolling(); /* for good: the league can change while the window is closed */
var back = null; /* the window takes the keyboard when it opens and gives it back when it closes; the search box is not chosen, or a phone would open its keys */
function open() {
back = document.activeElement; search.value = "";
render("");
modal.classList.add("open");
measure();
label();
var s = list.querySelector(".bbo.sel");
if (s) list.scrollTop = s.offsetTop - 80;
modal.querySelector("#bbLeagueClose").focus({ preventScroll: true });
}
function close() {
if (!modal.classList.contains("open")) return;
modal.classList.remove("open");
if (back && back.focus) back.focus({ preventScroll: true });
}
document.addEventListener("keydown", function(e) {
if (e.key === "Escape") close();
});
btn.addEventListener("click", open);
modal.querySelector("#bbLeagueClose").addEventListener("click", close);
modal.addEventListener("click", function(e) {
if (e.target === modal) close();
});
search.addEventListener("input", function() {
render(search.value);
list.scrollTop = 0;
measure();
});
list.addEventListener("keydown", function(e) {
var d = e.key === "Enter" || e.key === " " ? e.target.closest(".bbo") : null;
if (d) { e.preventDefault(); d.click(); }
});
search.addEventListener("keydown", function(e) {
var d = e.key === "Enter" && search.value.trim() ? list.querySelector(".bbo") : null;
if (d) { e.preventDefault(); d.click(); }
});
list.addEventListener("click", function(e) {
var d = e.target.closest ? e.target.closest(".bbo") : null;
if (!d) return;
/* Design: a tap on the league that is already chosen loads its games once more. */
/* LOCKED NOTE #17: chosen by the owner, see LOCKED-NOTES.md. */
if (d.dataset.v || sel.value !== d.dataset.v) {
sel.value = d.dataset.v;
label();
sel.dispatchEvent(new Event("input", {
bubbles: true
}));
sel.dispatchEvent(new Event("change", {
bubbles: true
}));
}
label();
close();
});
var letters = [], dragging = false;
function letterAtY(y) {
letters = Array.prototype.map.call(az.children, function (b) { return b.dataset.l; }); var r = az.getBoundingClientRect();
var i = Math.floor((y - r.top) / (r.height / letters.length));
i = Math.max(0, Math.min(letters.length - 1, i));
return letters[i];
}
