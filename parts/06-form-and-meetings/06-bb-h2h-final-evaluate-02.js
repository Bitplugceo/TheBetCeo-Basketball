/* PART of index.html. */
function bbH2HCurrentFixtureEventIds(root, meta) {
const data = root || (typeof AppState !== "undefined" ? AppState.context && AppState.context.data : null) || {};
const fixture = data.fixtureMeta || data.fixture || data.matchMeta || data.eventMeta || {};
let current = {};
try {
current = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {};
} catch (_e) {}
const auto = typeof bbAutoMetaOfNow === "function" ? bbAutoMetaOfNow() || {} : {};
const given = meta && typeof meta === "object" ? meta : {};
const ids = [ fixture.eventId, fixture.fixtureId, fixture.gameId, fixture.id, data.eventId, data.fixtureId, data.gameId, data.matchId, given.eventId, given.fixtureId, given.gameId, given.id, current.eventId, current.fixtureId, current.gameId, current.id, auto.eventId ];
return new Set(ids.map(bbH2HCleanId).filter(Boolean));
}
/* Design: this second look runs only for a pick that comes here without a verdict of the first check (bbLast5ApplyGate). It is kept on purpose as a safety net. */
function bbH2HFinalMeetings(all) {
var cut = bbLast5CutoffMs(), from = bbLast5H2HFromMs();
if (!Number.isFinite(cut) || !Number.isFinite(from)) return null;
var rows = window.__h2hGateRows, src = Array.isArray(rows) && rows.length ? rows : window.__h2hEntryCache || [], seen = new Set, seenFingerprints = new Set, meetings = [];
var targetIds = bbH2HCurrentFixtureEventIds(), targetPair = bbH2HTargetPair(typeof AppState !== "undefined" ? AppState.context?.data : null);
src.forEach(function(e) {
if (!e || e.id == null || seen.has(String(e.id)) || !bbH2HGateRowCompetitionVerified(e)) return;
if (!targetPair.verified || !bbH2HExactTeamPair(e, targetPair.teamAId, targetPair.teamBId)) return;
var status = String(e.eventStatus || "").toLowerCase();
if (/void|cancel|abandon|postpon|walkover|retired|suspend|not.?played|in.?progress|live/.test(status)) return;
if (targetIds.has(bbH2HCleanId(e.id)) || targetIds.has(bbH2HCleanId(e.eventId))) return;
var ms = bbParseEventTimeMs(e.ts);
if (!(Number.isFinite(ms) && ms >= from) || !bbEventStrictlyBeforeCutoff(Number(e.ts), cut)) return;
var fp = bbH2HCanonicalGameFingerprint(e);
if (bbH2HSeenTwin(seenFingerprints, fp)) return;
seen.add(String(e.id));
if (fp) seenFingerprints.add(fp);
meetings.push({
row: e,
ts: ms
});
});
meetings.sort(function(a, b) {
return b.ts - a.ts;
});
return all ? meetings : meetings.slice(0, BB_H2H_FINAL.window); /* all: the reader stops at five with a score for its market */
}
function bbH2HFinalManual(mk) {
var N = bbLast5BoxNums, out = [];
var qm = /^q([1-4])$/.exec(mk), isMargin = mk === "w_ou" || mk === "winner" || mk === "handicap";
var pick = function(idA, idB) {
var x = N(idA), y = idB ? N(idB) : null;
return {
x: x,
y: y
};
};
var src;
if (isMargin || mk === "ft") src = pick("aFTH2H", "bFTH2H"); else if (mk === "team_a") src = pick("aFTH2H"); else if (mk === "team_b") src = pick("bFTH2H"); else if (mk === "h1") src = pick("a1HH2H", "b1HH2H"); else if (mk === "h1_team_a") src = pick("a1HH2H"); else if (mk === "h1_team_b") src = pick("b1HH2H"); else if (mk === "h2") src = pick("a2HH2H", "b2HH2H"); else if (qm) src = pick("aQ" + qm[1] + "H2H", "bQ" + qm[1] + "H2H"); else if (mk === "q1_team_a") src = pick("aQ1H2H"); else if (mk === "q1_team_b") src = pick("bQ1H2H"); else if (mk === "hq") src = pick("hqH2H"); else if (mk === "lq") src = pick("lqH2H"); else return null;
if (!src.x.length) return null;
if (src.y && src.y.length !== src.x.length) return null;
for (var i = 0; i < Math.min(src.x.length, BB_H2H_FINAL.window); i++) {
var a = src.x[i], b = src.y ? src.y[i] : 0;
if (!(Number.isFinite(a) && a >= 0 && Number.isFinite(b) && b >= 0)) continue;
out.push({
id: "manual" + i,
a: a,
b: src.y ? b : null,
total: src.y ? a + b : a,
margin: src.y ? a - b : NaN
});
}
return out;
}
