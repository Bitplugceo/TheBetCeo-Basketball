/* PART of index.html. */
var BB_H2H_FINAL = {
enabled: true,
window: BB_H2H_WINDOW,
minMeetings: 2
};
function bbH2HFinalFin(x) {
return bbStrictFinite(x) && Number(x) >= 0;
}
function bbH2HFinalQ4(arr) {
return Array.isArray(arr) && arr.length >= 4 && arr.slice(0, 4).every(function(x) { return bbH2HFinalFin(x) && Number.isSafeInteger(Number(x)) && Number(x) >= 0; });
}
function bbH2HFinalFT(e) {
if (bbH2HFinalFin(e.aFT) && bbH2HFinalFin(e.bFT)) return {
a: Number(e.aFT),
b: Number(e.bFT)
};
if (e.ot === true || e.overtime === true) return null;
if (bbH2HFinalFin(e.aFull) && bbH2HFinalFin(e.bFull)) return {
a: Number(e.aFull),
b: Number(e.bFull)
};
return null;
}
function bbH2HFinalRowValue(e, mk) {
var isA = /_a$/.test(mk), isB = /_b$/.test(mk), v = NaN;
if (/^q[1-4]|^[hl]q$/.test(mk)) {
var ftQ = bbH2HFinalFT(e), sumQ = function(q) { return q.slice(0, 4).reduce(function(z, x) { return z + Number(x); }, 0); };
if (!ftQ || !bbH2HFinalQ4(e.aQ) || !bbH2HFinalQ4(e.bQ) || Math.abs(sumQ(e.aQ) - ftQ.a) >= .5 || Math.abs(sumQ(e.bQ) - ftQ.b) >= .5) return NaN;
}
if (/^q[1-4]$/.test(mk) || mk === "hq" || mk === "lq") {
if (!bbH2HFinalQ4(e.aQ) || !bbH2HFinalQ4(e.bQ)) return NaN;
v = bbQxActualFromQuarters(mk, e.aQ.slice(0, 4).map(function(x, i) {
return Number(x) + Number(e.bQ[i]);
}));
} else if (/^q1_team_[ab]$/.test(mk)) {
if (!bbH2HFinalQ4(e.aQ) || !bbH2HFinalQ4(e.bQ)) return NaN;
v = isA ? Number(e.aQ[0]) : Number(e.bQ[0]);
} else if (mk === "h2") {
var a2 = NaN, b2 = NaN;
if (bbH2HFinalQ4(e.aQ) && bbH2HFinalQ4(e.bQ) && bbH2HFinalFin(e.aFT) && bbH2HFinalFin(e.bFT) && Math.abs(e.aQ.slice(0, 4).reduce(function(z, x) {
return z + Number(x);
}, 0) - Number(e.aFT)) < .5 && Math.abs(e.bQ.slice(0, 4).reduce(function(z, x) {
return z + Number(x);
}, 0) - Number(e.bFT)) < .5) {
a2 = Number(e.aQ[2]) + Number(e.aQ[3]);
b2 = Number(e.bQ[2]) + Number(e.bQ[3]);
} else if (bbH2HFinalFin(e.aH2) && bbH2HFinalFin(e.bH2)) {
a2 = Number(e.aH2);
b2 = Number(e.bH2);
}
if (!Number.isFinite(a2) || !Number.isFinite(b2)) return NaN;
v = a2 + b2;
} else if (mk === "h1" || mk === "h1_team_a" || mk === "h1_team_b") {
if (!e.hasH1 || !bbH2HFinalFin(e.aH1) || !bbH2HFinalFin(e.bH1)) return NaN;
var ftH = bbH2HFinalFT(e);
if (!Number.isInteger(Number(e.aH1)) || !Number.isInteger(Number(e.bH1)) || Number(e.aH1) < 0 || Number(e.bH1) < 0 || ftH && (Number(e.aH1) > ftH.a || Number(e.bH1) > ftH.b)) return NaN;
v = isA ? Number(e.aH1) : isB ? Number(e.bH1) : Number(e.aH1) + Number(e.bH1);
} else if (mk === "ft" || mk === "team_a" || mk === "team_b") {
var ft = bbH2HFinalFT(e);
if (!ft) return NaN;
v = isA ? ft.a : isB ? ft.b : ft.a + ft.b;
}
return bbH2HFinalFin(v) ? Number(v) : NaN;
}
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
function bbH2HFinalObservations(mk, needMargin, needTotal) {
var meetings = null;
try {
meetings = bbH2HFinalMeetings(true);
} catch (_m) {
meetings = null;
}
var totalKey = mk === "w_ou" ? "ft" : mk, obs = [], skipped = 0;
if (meetings && meetings.length) {
meetings.forEach(function(m) {
if (obs.length >= BB_H2H_FINAL.window) return;
var e = m.row, o = {
id: String(e.id),
ts: m.ts,
total: NaN,
margin: NaN,
value: NaN
};
if (needTotal) o.total = bbH2HFinalRowValue(e, totalKey);
if (needMargin) {
var ft = bbH2HFinalFT(e);
o.margin = ft ? ft.a - ft.b : NaN;
}
o.value = needTotal ? o.total : o.margin;
var ok = (!needTotal || Number.isFinite(o.total)) && (!needMargin || Number.isFinite(o.margin));
if (ok) obs.push(o); else skipped++;
});
meetings = meetings.slice(0, obs.length + skipped);
var dated = { obs: obs, inWindow: meetings.length, skipped: skipped, source: "dated H2H meetings" };
if (obs.length >= BB_H2H_FINAL.minMeetings) return dated;
obs = []; skipped = 0;
}
var man = null;
try {
man = bbH2HFinalManual(mk === "w_ou" ? "ft" : mk);
} catch (_mm) {
man = null;
}
if (man && man.length) {
man.forEach(function(o) {
o.value = needTotal ? o.total : o.margin;
if ((!needTotal || Number.isFinite(o.total)) && (!needMargin || Number.isFinite(o.margin))) obs.push(o); else skipped++;
});
if (!dated || obs.length > dated.obs.length) return {
obs: obs,
inWindow: man.length,
skipped: skipped,
source: "manual H2H boxes"
};
}
if (dated) return dated;
return {
obs: [],
inWindow: 0,
skipped: 0,
source: "none"
};
}
function bbH2HFinalPickTeam(p) {
var txt = String(p.pick || p.displayPick || "").trim().toUpperCase();
if (/^TEAM A\b/.test(txt)) return "A";
if (/^TEAM B\b/.test(txt)) return "B";
if (/^(HOME|AWAY)\b/.test(txt)) {
var roleA = "";
try {
roleA = typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "";
} catch (_s) {}
if (roleA !== "home" && roleA !== "away") return "";
return /^HOME\b/.test(txt) === (roleA === "home") ? "A" : "B";
}
return "";
}
var BB_H2H_FINAL_TOTAL_MARKETS = [ "ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "q1", "q2", "q3", "q4", "hq", "lq", "q1_team_a", "q1_team_b" ];
var BB_H2H_FINAL_MARGIN_MARKETS = [ "winner", "handicap" ];
function bbH2HFinalEvaluate(p) {
var mk = String(p.marketKey || "").toLowerCase().trim();
var res = {
rule: "SCALED_SAME_MARKET_H2H_FINAL_GATE",
market: mk,
status: "NOT_APPLICABLE",
vetoApplied: false
};
var isTotal = BB_H2H_FINAL_TOTAL_MARKETS.indexOf(mk) >= 0, isMargin = BB_H2H_FINAL_MARGIN_MARKETS.indexOf(mk) >= 0, isWou = mk === "w_ou";
if (!isTotal && !isMargin && !isWou) {
res.reason = "NO_H2H_SERIES_FOR_THIS_MARKET";
return res;
}
var txt = String(p.pick || p.displayPick || ""), dm = /\b(OVER|UNDER)\b/i.exec(txt), dir = dm ? dm[1].toUpperCase() : "";
if (isWou && !dir && p.wouDir) dir = String(p.wouDir).toUpperCase();
var team = isMargin || isWou ? bbH2HFinalPickTeam(p) : "";
var lineSrc = bbStrictFinite(p.displayLineUsed) ? p.displayLineUsed : p.line, line = Number(lineSrc);
if (isTotal || isWou) {
if (!dir || !(Number.isFinite(line) && line > 0)) {
res.status = "SUPPORT_ONLY";
res.reason = "PICK_DIRECTION_OR_LINE_UNAVAILABLE_FOR_H2H_CHECK";
return res;
}
}
if (isMargin || isWou) {
if (!team) {
res.status = "SUPPORT_ONLY";
res.reason = "PICK_SIDE_UNAVAILABLE_FOR_H2H_CHECK";
return res;
}
}
if (isMargin && mk !== "handicap") line = 0;
var S = bbH2HFinalObservations(mk, isMargin || isWou, isTotal || isWou), obs = S.obs.slice(0, BB_H2H_FINAL.window);
res.direction = dir || null;
res.team = team || null;
res.line = line;
res.inWindow = S.inWindow;
res.skipped = S.skipped;
res.source = S.source;
res.used = obs.length;
if (bbLast5H2HGap()) {
res.status = "GAP";
res.vetoApplied = true;
res.reason = "H2H_PROVIDER_INCOMPLETE";
return res;
}
if (obs.length < BB_H2H_FINAL.minMeetings) {
res.status = "NOT_APPLICABLE";
res.required = null;
res.vetoApplied = false;
res.reason = "FEWER_THAN_2_VALID_SAME_MARKET_MEETINGS_H2H_NOT_APPLIED";
return res;
}
var hits = 0, pushes = 0, decided = 0, detail = [];
obs.forEach(function(o) {
var hit = false, push = false;
if (isTotal) {
if (o.value === line) push = true; else hit = dir === "OVER" ? o.value > line : o.value < line;
} else if (isMargin) {
var v = o.margin + line;
if (v === 0) push = true; else hit = team === "A" ? v > 0 : v < 0;
} else {
var wl = team === "A" ? o.margin > 0 : o.margin < 0, tl = dir === "OVER" ? o.total > line : o.total < line;
hit = wl && tl;
push = !hit && (o.total === line || o.margin === 0);
}
if (hit) hits++;
if (push) pushes++;
if (!push) decided++;
detail.push({
id: o.id,
value: Number.isFinite(o.value) ? o.value : null,
margin: Number.isFinite(o.margin) ? o.margin : null,
hit: hit,
push: push
});
});
res.hits = hits;
res.pushes = pushes;
res.decided = decided;
res.meetings = detail;
if (decided < 2) {
res.status = "NOT_APPLICABLE";
res.required = null;
res.vetoApplied = false;
res.reason = "FEWER_THAN_2_DECIDED_SAME_MARKET_MEETINGS_H2H_NOT_APPLIED";
return res;
}
res.required = bbLast5H2HRequiredHits(decided);
res.supportShare = hits / decided;
res.vetoApplied = true;
res.status = hits >= res.required ? "PASS" : "FAIL";
res.reason = "VERIFIED_SAME_MARKET_MEETINGS_" + obs.length;
return res;
}
/* the last five games of both teams for a pick of any market */
function bbFormFinalCheck(p) {
const mk = String(p.marketKey || "").toLowerCase().trim(), line = Number(bbStrictFinite(p.displayLineUsed) ? p.displayLineUsed : p.line);
if (mk === "winner" || mk === "handicap") {
const team = bbH2HFinalPickTeam(p);
return team ? bbLast5MarginFormCheck(team, mk === "handicap" ? line : 0) : engineRule.form(null, 0, "");
}
const dir = /\b(OVER|UNDER)\b/i.exec(String(p.pick || p.displayPick || ""));
const tot = bbLast5FormCheck(mk, line, dir ? dir[1] : p.wouDir);
if (mk !== "w_ou") return tot;
const wt = bbH2HFinalPickTeam(p), win = wt ? bbLast5MarginFormCheck(wt, 0) : engineRule.form(null, 0, "");
return Object.assign({}, tot, { status: tot.status === "FAIL" || win.status === "FAIL" ? "FAIL" : tot.status === "PASS" && win.status === "PASS" ? "PASS" : "UNAVAILABLE", text: "total: " + tot.text + "; winner: " + win.text, winner: win });
}
function bbH2HFinalGate(picks, league) {
if (!Array.isArray(picks) || BB_H2H_FINAL.enabled === false || !engineRule.hard()) return picks;
picks.forEach(function(p) {
try {
if (!p || typeof p !== "object" || !p.marketKey) return;
var cur = String(p.pick == null ? "" : p.pick).trim();
if (!cur || cur === "NO PLAY" || cur === "—" || cur === "NaN") return;
var lineChecked = String(p.displayLineUsed != null ? p.displayLineUsed : p.line);
if (p.h2hFinalGate && p.h2hFinalGate.pickChecked === cur && p.h2hFinalGate.lineChecked === lineChecked) return;
var q = p.lastFive && p.lastFive.rule === "MEETINGS_AND_FORM" && p.lastFive.form && p.lastFive.form.status === "PASS" && p.lastFive.h2h ? p.lastFive.h2h : null;
if (q && q.status === "PASS") {
p.h2hFinalGate = { rule: "MEETINGS_AND_FORM", status: "PASS", vetoApplied: true, sharedWithQualification: true, hits: q.hits, used: q.used, required: q.requiredHits, pushes: q.pushes, decided: q.decided, pickChecked: cur, lineChecked: lineChecked, summary: "H2H supports " + q.hits + " of " + (q.decided != null ? q.decided : q.used) + " decided meetings (need " + q.requiredHits + ")" };
return;
}
var r = bbH2HFinalEvaluate(p), form = bbFormFinalCheck(p);
const notAgreed = engineRule.agree(r, form);
if (notAgreed === "form") r.formStatus = form.status;
const alone = !notAgreed && r.status !== "PASS";
r.status = notAgreed ? "FAIL" : "PASS";
r.form = form;
r.pickChecked = cur;
r.lineChecked = lineChecked;
p.h2hFinalGate = r;
if (r.status === "PASS") {
r.summary = alone ? "Fewer than two meetings that decide: the last five games decide alone (" + form.text + ")" : "H2H supports " + r.hits + " of " + r.decided + " decided meetings (need " + r.required + " of " + r.decided + "; " + r.pushes + " push(es) excluded)";
return;
}
var why = r.reason === "H2H_PROVIDER_INCOMPLETE" ? "H2H QUALIFICATION: H2H_PROVIDER_INCOMPLETE — the list of past meetings is not complete." : r.formStatus ? "RECENT FORM: FORM_FAIL — the last five games do not back this pick: " + form.text + "." : "H2H QUALIFICATION: H2H_SUPPORT_FAIL — only " + r.hits + " of " + r.decided + " decided same-market meetings support this pick; " + r.required + " of " + r.decided + " required (" + r.pushes + " push(es) excluded).";
r.summary = why;
forcePickNoPlayWithNote(p, why);
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
p.isLock = false;
p.lockRestricted = true;
try {
if (typeof bbSetFinalConfidenceGrade === "function") bbSetFinalConfidenceGrade(p, null);
} catch (_g) {}
p.note = why;
} catch (e) {
p.h2hFinalGate = {
rule: "SCALED_SAME_MARKET_H2H_FINAL_GATE",
status: "FAIL",
vetoApplied: true,
reason: "H2H_CHECK_ERROR",
error: String(e && e.message || e)
};
forcePickNoPlayWithNote(p, "H2H QUALIFICATION: H2H_CHECK_ERROR — the meetings and the recent form could not be checked.");
}
});
return picks;
}
window.bbH2HFinalGate = bbH2HFinalGate;
window.bbH2HFinalEvaluate = bbH2HFinalEvaluate;
