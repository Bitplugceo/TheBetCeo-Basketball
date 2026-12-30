/* PART of index.html. */
function bbEnforceGradeNaN(table) {
if (!table || !table.rows) return;
for (let i = 1; i < table.rows.length; i++) {
const cells = table.rows[i].cells;
if (!cells || cells.length < 5) continue;
const grade = String(cells[3].textContent || "").replace(/\s+/g, "").toUpperCase();
const prediction = String(cells[4].textContent || "").toUpperCase();
const passed = !/NO\s*PLAY/.test(prediction) && prediction.replace(/\s+/g, "") !== "" && prediction.replace(/\s+/g, "") !== "NAN" && (grade === "A" || grade === "B" || grade === "C");
if (passed) continue;
if (grade !== "NAN" || cells[3].className !== "conf-none") {
cells[3].textContent = "NaN";
cells[3].className = "conf-none";
}
}
}
(function bbGradeNaNObserver() {
if (typeof document === "undefined" || typeof MutationObserver === "undefined") return;
let busy = false, again = false;
function arm() {
const t = document.getElementById("results");
if (!t) return;
new MutationObserver(function() {
if (busy) {
again = true;
return;
}
busy = true;
try {
bbEnforceGradeNaN(t);
} catch (_e) {}
setTimeout(function() {
busy = false;
if (!again) return;
again = false;
try {
bbEnforceGradeNaN(t);
} catch (_e) {}
}, 0);
}).observe(t, {
childList: true,
subtree: true,
characterData: true
});
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arm); else arm();
})();
