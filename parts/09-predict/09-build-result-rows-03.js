/* PART of index.html. */
/* a line far from what is normal in the league is told under the pick */
const _oddLines = [ ...new Set((Array.isArray(finalPicks) ? finalPicks : []).flatMap(p => p && Array.isArray(p.lineSanityWarnings) ? p.lineSanityWarnings.map(w => w && w.message) : [])) ].filter(Boolean);
if (_oddLines.length) {
const _oddCell = table.insertRow().insertCell();
_oddCell.colSpan = 5;
_oddCell.className = "bb-odd-line";
_oddCell.textContent = "⚠ " + _oddLines.join(" ");
_oddCell.style.cssText = "text-align:left;white-space:normal;padding:6px 9px;color:#d98a00;font-size:11px;";
}
try {
bbEnforceGradeNaN(table);
} catch (_eGn) {}
if (table.classList) table.classList.remove("bb-run-pending");
table.style.display = "table";
table.removeAttribute("aria-busy");
return tracked;
}
