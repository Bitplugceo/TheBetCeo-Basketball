/* PART of index.html. */
const note = "NO PLAY \u2014 INCOMPLETE VERIFIED L5: " + missing.join(", ");
picks.forEach(p => {
try {
if (!p || p.pick === "NO PLAY" || p.pick === "\u2014") return;
p.blockedPick = p.blockedPick || p.pick;
forcePickNoPlayWithNote(p, note);
} catch (_eGate) {}
});
return picks;
}
