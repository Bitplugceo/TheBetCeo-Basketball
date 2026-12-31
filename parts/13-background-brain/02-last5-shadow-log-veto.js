/* PART of index.html. */
function bbLast5ShadowMarginSide(pickTeam) {
var roleA = "";
try {
roleA = typeof getFixtureSideRole === "function" ? String(getFixtureSideRole("A") || "") : "";
} catch (_shadowRoleErr) {
roleA = "";
}
if (roleA !== "home" && roleA !== "away") return "";
var pickA = String(pickTeam).toUpperCase() === "A";
return pickA === (roleA === "home") ? "HOME" : "AWAY";
}
function bbLast5ShadowLogVeto(p, mk, info, detail) {
try {
if (typeof bbShadowLog !== "function" || !p || typeof p !== "object") return;
var form = p.formWindowDiagnostics || {};
var entry = {
ts: Date.now(),
eventId: null,
league: String(p.league || bbLast5LeagueKey() || ""),
marketKey: String(mk || "").toLowerCase(),
side: "",
line: NaN,
proj: p.proj,
reason: "H2H QUALIFICATION: H2H_SUPPORT_FAIL" + (detail ? " — " + detail : ""),
roleA: "",
origin: "BB_LAST5_H2H_VETO",
noPlayReason: p.noPlayReason || null,
h2h: null
};
try {
entry.eventId = (typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {}).eventId || null;
} catch (_shadowMetaErr) {}
if (entry.marketKey === "w_ou") entry.pickTeam = /B$/i.test(String(p.side || p.pickTeam || "")) ? "B" : "A";
try {
entry.roleA = (typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "") || "";
} catch (_shadowRoleErr2) {}
var h2h = info && info.h2h || p.lastFive && p.lastFive.h2h || null;
if (h2h) entry.h2h = {
hits: h2h.hits,
used: h2h.used,
requiredHits: h2h.requiredHits,
pushes: h2h.pushes,
decided: h2h.decided,
supportShare: h2h.supportShare,
reason: h2h.reason || null
};
var pickText = String(p.pick || p.displayPick || p.blockedPick || "").trim();
var dirMatch = /\b(OVER|UNDER)\b/i.exec(pickText);
if (dirMatch && bbStrictFinite(p.line)) {
entry.side = dirMatch[1].toUpperCase();
entry.line = Number(p.line);
} else if (form.team === "A" || form.team === "B") {
var side = bbLast5ShadowMarginSide(form.team), line = Number(form.line);
if (side && bbStrictFinite(line)) {
entry.side = side;
entry.line = (form.team === "A" ? 1 : -1) * line;
}
}
if (!entry.side || !bbStrictFinite(entry.line)) return;
bbShadowLog(entry);
} catch (_shadowLogErr) {}
}
