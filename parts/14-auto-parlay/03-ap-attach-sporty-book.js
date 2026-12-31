/* PART of index.html. Inside , piece 2 of 15. */
function saveNow(keepStamp) {
var json;
try {
if (!keepStamp) S.savedAt = Date.now();
/* Design: a ready prediction is not saved a second time; its file stands in the phone's large storage and fills the table again. Only its best pick stays here, so the
   game is still in the table after it started. */
var own = {};
Object.keys(S.games).forEach(function(k) {
var g = S.games[k];
if (!g || g.src !== "shadow") own[k] = g; else if (g.best) own[k] = Object.assign({}, g, { alts: [ g.best ], projections: [], light: 1 });
});
json = JSON.stringify(Object.assign({}, S, { games: own }));
} catch (e) {
return;
}
try {
localStorage.setItem(LS_KEY, json);
_lsFailed = false;
} catch (e) {
_lsFailed = true;
}
_idbLatest = json;
_idbDirty = true;
_idbTries = 0;
if (!_idbT) _idbT = setTimeout(idbFlush, 300);
}
var _apSaveTimer = null, _apKeepStamp = true;
function save(keepStamp) {
if (!keepStamp) _apKeepStamp = false;
if (_apSaveTimer) return;
_apSaveTimer = setTimeout(function() {
_apSaveTimer = null;
var keep = _apKeepStamp;
_apKeepStamp = true;
saveNow(keep);
}, 350);
}
function flushSaveNow() {
if (_apSaveTimer) {
clearTimeout(_apSaveTimer);
_apSaveTimer = null;
var keep = _apKeepStamp;
_apKeepStamp = true;
saveNow(keep);
}
try {
if (_idbT || _idbDirty) {
clearTimeout(_idbT);
_idbT = null;
idbFlush();
}
} catch (e) {}
}
function hydrateFromIdb() {
idbGet().then(function(json) {
if (!json || !S || ctx.running) return;
var o = null;
try {
o = JSON.parse(json);
} catch (e) {
o = null;
}
if (!o || typeof o !== "object" || o.v !== 1 || !(Number(o.savedAt) > Number(S.savedAt || 0))) return;
S = load(o);
S.run.active = false;
save(true);
render();
apShowReady();
}).catch(function() {});
}
root.addEventListener && root.addEventListener("pagehide", flushSaveNow);
document.addEventListener && document.addEventListener("visibilitychange", function() {
if (document.visibilityState === "hidden") flushSaveNow();
});
var GRADE_RANK = {
A: 8,
B: 5,
C: 1
};
function gradeRank(g) {
var k = typeof bbNormalizeGradeLabel === "function" ? bbNormalizeGradeLabel(g) : String(g || "").trim().toUpperCase();
return GRADE_RANK[k] != null ? GRADE_RANK[k] : /^A[+-]?$/.test(k) ? 8 : /^B[+-]?$/.test(k) ? 5 : 0;
}
function usedLine(p) {
return fin(p.displayLineUsed) ? Number(p.displayLineUsed) : fin(p.line) ? Number(p.line) : NaN;
}
function isFullPlay(p) {
if (!p || typeof p !== "object") return false;
var pk = String(p.pick || "").trim().toUpperCase();
var dp = String(p.displayPick || p.bufferedPickText || p.pick || "").trim().toUpperCase();
if (!pk || pk === "NO PLAY" || pk === "NAN") return false;
if (!dp || dp === "NO PLAY" || dp === "NAN") return false;
if (/^LEAN\b/.test(pk) || /^LEAN\b/.test(dp) || String(p.recommendationTier || "").toLowerCase() === "lean") return false;
if (p.fullModel === false || p.projectionOnly === true || p.isShadow === true) return false;
if (typeof bbCanonicalPredictionGrade === "function" && bbCanonicalPredictionGrade(p) === "UNRATED") return false;
if (String(p.validationStatus || "").toUpperCase() === "ERROR") return false;
if (!fin(p.winProbability) || !(Number(p.winProbability) > 0 && Number(p.winProbability) <= 1) || fin(p.pushProbability) && !(Number(p.pushProbability) >= 0 && Number(p.pushProbability) < 1)) return false; /* a chance lies between 0 and 1 */
var mkLine = String(p.marketKey || "").toLowerCase();
if (mkLine === "winner") return false; /* a winner alone is never played here */
var ln = usedLine(p);
if (MoreMarkets.has(mkLine)) return !!MoreMarkets.words(p) && (MoreMarkets.noLine(mkLine) || isFinite(ln));
if (!isFinite(ln) || (mkLine === "handicap" ? false : ln <= 0)) return false;
return true;
}
function strength(p) {
var w = Number(p.winProbability), push = bbResolveKnownPushProbability(p);
if (typeof bbConditionalWinProbability === "function") {
var c = bbConditionalWinProbability(w, push);
if (isFinite(c)) return c;
}
return NaN;
}
function edgeMult(p) {
var e = Math.abs(Number(p.highEdgeMultiple));
return isFinite(e) ? e : 0;
}
function cmpPick(a, b) {
return Number(!!b.p.isLock) - Number(!!a.p.isLock) || b.s - a.s || gradeRank(b.p.confidence) - gradeRank(a.p.confidence) || edgeMult(b.p) - edgeMult(a.p);
}
function marketName(p) {
var n = String(p.name || ""), i = n.indexOf("<span");
if (i >= 0) n = n.slice(0, i);
return n.replace(/<[^>]*>/g, "").trim() || String(p.marketKey || "").toUpperCase();
}
function pickText(p, meta) {
var raw = p.bufferedPickText || p.displayPick || p.pick;
try {
if (typeof formatMarginPickForDisplay === "function") raw = formatMarginPickForDisplay(raw, p.marketKey, meta && meta.homeTeam || "Home", meta && meta.awayTeam || "Away", p.line);
} catch (e) {}
return String(raw || "").trim();
}
function resolveMarketIdentity(candidate) {
var rawKey = String(candidate && candidate.marketKey || "").trim().toLowerCase();
var label = String(candidate && (candidate.market || candidate.name || candidate.marketName) || "").trim();
return bbResolveMarketIdentity(label, rawKey);
}
function canonicalParlayMarketKey(candidate) {
var r = resolveMarketIdentity(candidate);
return r.ok ? String(r.key).toLowerCase() : "other";
}
var BAD_STATUS_RE = /^(?:noplay|no[\s_-]play|invalid|error|stale|suspended|closed|inactive|expired|unavailable|removed)$/;
function candidateRejectReason(c, g, o, nowMs) {
o = o || {};
if (!c || typeof c !== "object") return "invalid";
var BADTXT = /^(?:NO PLAY|NAN|NULL|UNDEFINED)$/;
var pk = String(c.pick == null ? "" : c.pick).trim().toUpperCase();
if (!pk || BADTXT.test(pk) || /^LEAN\b/.test(pk)) return "noplay";
var dp = [ c.displayPick, c.bufferedPickText ];
for (var i = 0; i < dp.length; i++) {
if (dp[i] != null && String(dp[i]).trim() !== "") {
var d = String(dp[i]).trim().toUpperCase();
if (BADTXT.test(d) || /^LEAN\b/.test(d)) return "noplay";
}
}
if (c.noPlay === true || c.isNoPlay === true) return "noplay";
if (typeof bbCanonicalPredictionGrade === "function" && bbCanonicalPredictionGrade(c) === "UNRATED") return "unrated";
if (String(c.recommendationTier || "").toLowerCase() === "lean") return "noplay";
if (c.fullModel === false || c.projectionOnly === true || c.isShadow === true) return "invalid";
if (c.invalid === true || c.valid === false || c.playable === false) return "invalid";
if (c.stale === true) return "stale";
if (c.suspended === true || c.isSuspended === true || c.marketSuspended === true) return "suspended";
var st = [ c.status, c.validationStatus, c.state ].map(function(v) { return String(v == null ? "" : v).trim().toLowerCase(); }).find(function(v) { return v && BAD_STATUS_RE.test(v); }) || "";
if (st && BAD_STATUS_RE.test(st)) return /susp/.test(st) ? "suspended" : /stale|expired/.test(st) ? "stale" : /no/.test(st) && /play/.test(st) ? "noplay" : "invalid";
var w = Number(c.win);
if (!(fin(c.win) && w > 0 && w <= 1)) return "invalid";
var _candLine = c.displayLineUsed != null ? c.displayLineUsed : c.lineAtPick != null ? c.lineAtPick : c.line;
if (bbUnsupportedSplitSettlementLine(_candLine)) return "unsupported_split_settlement_line";
if (!Number.isFinite(bbResolveKnownPushProbability(c))) return "push_probability_unavailable";
if (o.requireBookIdentity) {
var bk = c.book || {};
var mk = String(c.marketKey || "").toLowerCase();
if (!apCompleteBook(c)) return "incomplete_book";
if (mk !== "winner" && !MoreMarkets.noLine(mk) && !fin(c.line)) return "line_mismatch";
if (mk !== "handicap" && !MoreMarkets.has(mk) && fin(c.line)) {
var sm = /(?:^|[|,;&\s])total=(-?\d+(?:\.\d+)?)(?=$|[|,;&\s])/i.exec(String(bk.specifier));
if (sm && Math.abs(Number(sm[1]) - Number(c.line)) > 1e-9) return "line_mismatch";
}
}
return "";
}
function candFromPick(p, s, meta) {
var ln = usedLine(p);
return {
market: marketName(p),
marketKey: canonicalParlayMarketKey(p),
pick: pickText(p, meta),
line: isFinite(ln) && (String(p.marketKey || "").toLowerCase() === "handicap" || MoreMarkets.has(p.marketKey) || ln > 0) ? ln : null,
sel: MoreMarkets.words(p) || (String(p.marketKey || "").toLowerCase() === "w_ou" ? bbWouWords(p) : "") || undefined,
paid: PriceRule.price(p.paid),
grade: bbCanonicalPredictionGrade(p),
reach: engineRule.hard() ? p.reach || null : undefined,
dq: DataQuality.pack(p),
win: s,
honest: p.bbCentreOn === true || undefined, /* a chance that was learnt from finished games already is not corrected a second time */
push: bbStrictFinite(p.pushProbability) ? Number(p.pushProbability) : null,
edge: fin(p.edge) ? Number(p.edge) : null,
lock: !!p.isLock,
providerLine: fin(p.providerHandicapLine) ? Number(p.providerHandicapLine) : null,
providerSide: String(p.providerHandicapSide || ""),
side: function() {
var mk = String(p.marketKey || "").toLowerCase();
return (mk === "handicap" || mk === "winner") && typeof bbPickSide === "function" ? bbPickSide(p) : "";
}(),
projection: fin(p.proj) ? Number(p.proj) : fin(p.projection) ? Number(p.projection) : fin(p.projectedTotal) ? Number(p.projectedTotal) : null,
reason: String(p.noPlayReason || p.whyPick || p.note || ""),
lineNote: String(p.lineNote || ""),
lineNoteLong: String(p.lineNoteLong || ""),
h2hStatus: function() {
try {
var _st = p && p.lastFive, _hh = _st && _st.h2h;
var _s = String(_st && _st.rule === "MEETINGS_AND_FORM" && _st.status || _hh && _hh.status || _st && _st.status || "").toUpperCase();
return _s === "PASS" || _s === "FAIL" || _s === "UNAVAILABLE" ? _s : "";
} catch (_h2hStatusErr) {
return "";
}
}(),
book: p.sportyBook && p.sportyBook.eventId && p.sportyBook.marketId && p.sportyBook.outcomeId ? {
eventId: p.sportyBook.eventId,
marketId: p.sportyBook.marketId,
specifier: p.sportyBook.specifier,
outcomeId: p.sportyBook.outcomeId,
providerLine: fin(p.providerHandicapLine) ? Number(p.providerHandicapLine) : null,
providerSide: String(p.providerHandicapSide || "")
} : null
};
}
function apAttachSportyBook(picks, meta, g) {
var stash = window.__bbLineStash, map = { ft: "ftMarket", h1: "h1Market", h2: "h2Market", team_a: "teamAMarket", team_b: "teamBMarket", h1_team_a: "h1TeamAMarket", h1_team_b: "h1TeamBMarket", q1: "q1Market", q2: "q2Market", q3: "q3Market", q4: "q4Market", q1_team_a: "teamAQ1Market", q1_team_b: "teamBQ1Market", hq: "hqMarket", lq: "lqMarket" };
if (!stash || !map || !Array.isArray(picks)) return 0;
var norm = function(v) {
var t = String(v == null ? "" : v).trim().replace(/^sr:match:/i, "");
return /^\d{1,12}$/.test(t) ? t : "";
};
var tn = function(v) {
return String(v == null ? "" : v).toLowerCase().replace(/[øæœßłđðþı]/gi, (c) => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c.toLowerCase()]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
};
var fixIds = [ meta && meta.eventId, g && g.value, g && g.eventId ].map(function(v) {
return String(v == null ? "" : v).trim();
}).filter(Boolean);
var evIds = fixIds.map(norm).filter(Boolean);
var homeN = tn(meta && (meta.homeTeam || meta.homeTeamName) || g && g.home), awayN = tn(meta && (meta.awayTeam || meta.awayTeamName) || g && g.away);
var lg = String(g && g.league || "").toLowerCase();
var entry = null, rank = 0, turned = new Map;
Object.keys(stash).forEach(function(k) {
var e = stash[k];
if (!e || !e.lines) return;
var r = e.fixture && fixIds.indexOf(String(e.fixture)) >= 0 ? 3 : evIds.indexOf(norm(e.eventId)) >= 0 ? 2 : 0;
if (!r && homeN && awayN && e.teamA && e.teamB && (!lg || !e.league || String(e.league).toLowerCase() === lg)) {
var a = tn(e.teamA), b = tn(e.teamB);
if (a === homeN && b === awayN || a === awayN && b === homeN) r = 1;
}
if (r) turned.set(e, !!homeN && !!awayN && tn(e.teamA) === awayN && tn(e.teamB) === homeN && homeN !== awayN);
if (r && (r > rank || r === rank && Number(e.at) > Number(entry.at))) {
entry = e;
rank = r;
}
});
if (!entry) return 0; /* the three bookmakers use one number for a game, so its lines can be booked as they stand */
var evId = norm(entry.sbEventId || entry.eventId);
if (!evId) return 0;
var n = 0;
picks.forEach(function(p) {
if (!p || typeof p !== "object" || p.sportyBook) return;
var mk = String(p.marketKey || "").toLowerCase();
if (turned.get(entry)) mk = mk.replace(/team_([ab])$/, function(_m, t) { return t === "a" ? "team_b" : "team_a"; });
var id = map[mk], rec = id ? entry.lines[id] : null;
if (!rec || !rec.marketId || !rec.specifier) return;
var ln = usedLine(p);
if (!isFinite(ln) || Math.abs(Number(rec.line) - ln) > 1e-6) return;
var up = String(p.displayPick || p.pick || "").toUpperCase();
var side = /\bOVER\b/.test(up) ? "12" : /\bUNDER\b/.test(up) ? "13" : "";
if (!side) return;
p.sportyBook = { eventId: "sr:match:" + evId, marketId: String(rec.marketId), specifier: String(rec.specifier), outcomeId: side };
n++;
});
return n;
}
