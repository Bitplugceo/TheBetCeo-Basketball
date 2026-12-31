/* PART of index.html. */
function bbLast5EvaluateMargin(p, mk) {
var txt = String(p.pick || p.displayPick || "").trim().toUpperCase(), pickA;
if (/^TEAM A\b/.test(txt)) pickA = true; else if (/^TEAM B\b/.test(txt)) pickA = false; else if (/^(HOME|AWAY)\b/.test(txt)) {
var roleA = "";
try {
roleA = typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "";
} catch (_r) {}
if (roleA !== "home" && roleA !== "away") return {
ok: false,
fails: [ "SIDE_UNKNOWN" ],
info: {
margin: true
}
};
pickA = /^HOME\b/.test(txt) === (roleA === "home");
} else return null;
var line = mk === "handicap" ? Number(p.line) : 0;
if (!Number.isFinite(line)) return {
ok: false,
fails: [ "LINE_INVALID" ],
info: {
margin: true
}
};
var info = {
margin: true,
pickTeam: pickA ? "A" : "B",
line: line,
recentFormGateRequired: false
};
return {
ok: true,
fails: [],
info: info
};
}
