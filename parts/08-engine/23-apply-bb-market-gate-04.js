/* PART of index.html. */
const warningThreshold = Number(_cetW.effective) * 1.25;
if (bbStrictFinite(p.edge) && Math.abs(Number(p.edge)) < warningThreshold) {
p.integrityWarningNote = "Soft warning: edge " + Number(p.edge).toFixed(1) + " cleared " + baseThreshold.toFixed(1) + " but not the caution bar " + warningThreshold.toFixed(1) + ".";
if (p.isLock) p.isLock = false;
} else {
p.integrityWarningNote = "Integrity warning on this pick (grade is not capped).";
}
}
if (status === "BLOCK") {
const why = "TRAP BLOCK: " + sig.filter(x => x.level !== "INFO").map(x => "[" + x.level + "] " + x.note).join("; ");
p.blockedPick = p.pick;
forcePickNoPlayWithNote(p, why);
bbShadowLog({
ts: Date.now(),
eventId: (typeof getCurrentFixtureMeta === "function" ? (getCurrentFixtureMeta() || {}).eventId : null) || null,
league: league,
marketKey: mk,
side: side,
line: L,
proj: p.proj,
reason: why,
roleA: (typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "") || "",
marketIntegrity: p.marketIntegrity || null,
noPlayReason: p.noPlayReason || why
});
}
} catch (_ge) {
if (typeof engineDebug === "function") engineDebug("applyBBMarketGate failed", {
error: String(_ge && _ge.message || _ge)
});
try {
if (p && p.pick && p.pick !== "NO PLAY" && (p.pick !== "—" && p.pick !== "NaN")) {
const _t = String(p.pick).toUpperCase();
const _msg = "trap gate error: " + String(_ge && _ge.message || _ge);
p.marketIntegrity = {
status: "BLOCK",
side: _t.startsWith("UNDER") ? "UNDER" : _t.startsWith("OVER") ? "OVER" : _t,
signals: [ {
id: "GATE_ERROR",
level: "BLOCK",
note: _msg
} ],
baitAligned: false
};
p.blockedPick = p.pick;
forcePickNoPlayWithNote(p, "Market integrity check failed; pick blocked: " + _msg);
p.status = "NO PLAY";
p.noPlay = true;
p.lockRestricted = true;
p.isLock = false;
p.eligibility = false;
p.winProbability = null;
p.confidence = null;
p.confidenceGrade = null;
}
} catch (_ge2) {}
}
});
return picks;
}
function getRawMarketInputMap() {
return {
ft: document.getElementById("ftMarket")?.value || "",
h1: document.getElementById("h1Market")?.value || "",
h2: document.getElementById("h2Market")?.value || "",
h1_team_a: document.getElementById("h1TeamAMarket")?.value || "",
h1_team_b: document.getElementById("h1TeamBMarket")?.value || "",
q1_team_a: document.getElementById("teamAQ1Market")?.value || "",
q1_team_b: document.getElementById("teamBQ1Market")?.value || "",
team_a: document.getElementById("teamAMarket")?.value || "",
team_b: document.getElementById("teamBMarket")?.value || "",
hq: document.getElementById("hqMarket")?.value || "",
lq: document.getElementById("lqMarket")?.value || "",
q1: document.getElementById("q1Market")?.value || "",
q2: document.getElementById("q2Market")?.value || "",
q3: document.getElementById("q3Market")?.value || "",
q4: document.getElementById("q4Market")?.value || ""
};
}
