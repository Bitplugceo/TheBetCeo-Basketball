/* PART of index.html. */
function bbLast5FormSeries(mk, limit) {
var S = null;
try {
S = bbLast5Series(mk, limit);
} catch (_fs) {
S = null;
}
S = S && typeof S === "object" ? S : {
A: null,
B: null
};
var out = {
A: S.A,
B: S.B,
h2h: S.h2h,
reason: S.reason || "",
source: {
A: "stored games",
B: "stored games"
}
};
var fb = null;
try {
fb = bbLast5BoxFallback(mk);
} catch (_fb) {
fb = null;
}
[ "A", "B" ].forEach(function(k) {
var have = bbLast5Valid(out[k] || []).length;
if (have === 0 && fb && fb[k]) {
var alt = bbLast5Valid(fb[k]).length;
if (alt > 0) {
out[k] = fb[k];
out.source[k] = "last-5 boxes (no stored same-competition games)";
}
}
});
return out;
}
function bbLast5H2HMargins() {
try {
var cut = bbLast5CutoffMs(), from = bbLast5H2HFromMs();
if (!Number.isFinite(cut)) return null;
var rows = window.__h2hGateRows, src = Array.isArray(rows) && rows.length ? rows : window.__h2hEntryCache || [], seen = new Set, seenFingerprints = new Set, meetings = [];
var _mTargetPair = bbH2HTargetPair(typeof AppState !== "undefined" ? AppState.context?.data : null), _mTargetIds = bbH2HCurrentFixtureEventIds();
src.forEach(function(e) {
if (!e || e.id == null || seen.has(String(e.id)) || !bbH2HGateRowCompetitionVerified(e)) return;
if (!_mTargetPair.verified || !bbH2HExactTeamPair(e, _mTargetPair.teamAId, _mTargetPair.teamBId)) return;
if (_mTargetIds.has(bbH2HCleanId(e.id)) || _mTargetIds.has(bbH2HCleanId(e.eventId))) return;
if (/void|cancel|abandon|postpon|walkover|retired|suspend|not.?played|in.?progress|live|schedul|not.?started|pre.?game|upcoming/.test(String(e.eventStatus || "").toLowerCase()) || !bbH2HPossible(e)) return;
var ms = bbParseEventTimeMs(e.ts);
if (!(Number.isFinite(ms) && ms >= from) || !bbEventStrictlyBeforeCutoff(Number(e.ts), cut)) return;
var _mfp = bbH2HCanonicalGameFingerprint(e);
if (bbH2HSeenTwin(seenFingerprints, _mfp)) return;
seen.add(String(e.id));
if (_mfp) seenFingerprints.add(_mfp);
meetings.push({
row: e,
ts: ms
});
});
meetings.sort(function(x, y) {
return y.ts - x.ts;
});
var latest = meetings;
if (latest.length < BB_H2H_MIN_MEETINGS) return null;
var out = [];
for (var i = 0; i < latest.length && out.length < BB_H2H_WINDOW; i++) {
var e = latest[i].row;
var full = bbStrictFinite(e.aFull) && bbStrictFinite(e.bFull) && Number(e.aFull) >= 0 && Number(e.bFull) >= 0;
var _noOT = e.ot !== true && e.overtime !== true;
var a = bbStrictFinite(e.aFT) ? Number(e.aFT) : _noOT && full ? Number(e.aFull) : NaN;
var b = bbStrictFinite(e.bFT) ? Number(e.bFT) : _noOT && full ? Number(e.bFull) : NaN;
if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
out.push({
ts: latest[i].ts,
m: a - b
});
}
return out.map(function(x) {
return x.m;
});
} catch (_hm) {
return null;
}
}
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
