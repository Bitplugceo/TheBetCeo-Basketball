/* PART of index.html. */
var sup = e.h2h && known(e.h2h.hits) && of != null ? e.h2h.hits + "/" + of + (known(e.h2h.requiredHits) ? " (need " + e.h2h.requiredHits + ")" : "") : "NaN";
return "<tr><td>" + esc(new Date(e.ts || 0).toLocaleString([], { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })) + "</td><td>" + esc(e.origin === "BB_LAST5_H2H_VETO" ? "H2H veto" : !e.origin || e.origin === "BB_TRAP_GATE" ? "Trap gate" : "Other") + "</td><td>" + esc(String(e.marketKey || "").toUpperCase()) + "</td><td>" + esc((e.side || "") + " " + (Number.isFinite(Number(e.line)) ? e.line : "")) + "</td><td>" + esc(sup) + "</td><td>" + esc(e.result || "pending") + "</td></tr>";
}));
}
h += "</div>";
return h;
}
try {
if (window.bbEdgeLab && typeof window.bbEdgeLab.registerTab === "function") window.bbEdgeLab.registerTab("shadow", "Shadow", renderTab);
} catch (e) {}
})();
