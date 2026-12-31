/* PART of index.html. */
/* LOCKED INPUT bbEspnNotPlayed: owner order, do not change. */
function bbEspnNotPlayed(status) {
try {
var t = status && typeof status === "object" && status.type || status || {};
var name = String(typeof t === "string" ? t : t.name || t.state || "").toUpperCase();
var desc = String(typeof t === "object" ? t.description || t.shortDetail || "" : "").toUpperCase();
var invalid = /POSTPONED|CANCEL|SUSPEND|ABANDON|FORFEIT|DELAY|WALKOVER|VOID|NO[ _-]?CONTEST|NOT[ _-]?PLAYED/;
return invalid.test(name) || invalid.test(desc);
} catch (_e) {
return true;
}
}
/* END LOCKED INPUT */
/* Design: A part of a running game is settled early only when the feed gave the same score of that part in two reads at least a minute apart, or at the first read when the
   next part has points already and all part scores add up to the total. When the final is there, every early result is worked out again from it and corrected. */
const BB_EARLY_GAP_MS = 6e4, BB_EARLY_SOURCES = new Set([ "api_period_live", "api_period", "api_line_live" ]), g_bbEarlySeen = new Map, g_bbFinalAsked = new Map;
function bbEarlySure(eventId, marketKey, competition, league, at) {
const id = String(eventId || ""), mk = String(marketKey || "").toLowerCase(), now = Number(at) || Date.now();
/* in a game of two halves the first half is the first score of the list, not the first two */
const halves = !!league && getLeagueRegulationPeriods(league) === 2;
const upTo = /^q1/.test(mk) ? 1 : /^q[2-4]$/.test(mk) ? Number(mk.charAt(1)) : mk === "h1" || mk.startsWith("h1_") ? halves ? 1 : 2 : 0;
const comps = competition && Array.isArray(competition.competitors) ? competition.competitors : [];
if (!id || !upTo || comps.length < 2) return false;
const num = v => v && typeof v === "object" ? v.value ?? v.displayValue : v;
const sig = [ "home", "away" ].map((side, i) => {
const c = comps.find(x => x && x.homeAway === side) || comps[i], ls = Array.isArray(c.linescores) ? c.linescores.slice(0, upTo).map(num) : [];
return ls.length < upTo ? ls.concat("total " + num(c.score)).join(",") : ls.join(",");
}).join("|");
const _g = bbLiveGame(competition, league), _r = _g && _g.read(1, upTo);
if (_r && _r.firm) return true;
const key = id + ":" + upTo, seen = g_bbEarlySeen.get(key);
if (!seen || seen.sig !== sig) {
if (g_bbEarlySeen.size > 600) g_bbEarlySeen.delete(g_bbEarlySeen.keys().next().value);
g_bbEarlySeen.set(key, { sig: sig, at: now });
window.Decided.again(now + BB_EARLY_GAP_MS);
return false;
}
return now - seen.at >= BB_EARLY_GAP_MS;
}
function bbLiveGame(competition, league) {
const cs = competition && Array.isArray(competition.competitors) ? competition.competitors : [];
const h = cs.find(c => c && c.homeAway === "home") || cs[0], a = cs.find(c => c && c.homeAway === "away") || cs[1];
if (!h || !a || h === a) return null;
return window.Decided.game({ part: competition.status && competition.status.period, h: h.linescores || [], a: a.linescores || [], H: h.score, A: a.score, of: getLeagueRegulationPeriods(league || "") || 0 });
}
/* Design: the points that count for a pick in a running game, always the smaller of the two books (total, sum of the quarters): null when it can not be said for sure.
   A first half or a quarter that has ended is not judged here but by isPickPeriodComplete; over is true only for the second half and the last quarter when overtime is played. */
function bbCountNow(pick, competition) {
if (!pick || !competition || pick.nowOff === true || bbEspnNotPlayed(competition.status) || bbIsCompetitionFinalStatus(competition) || !isEspnCompetitionLive(competition.status).live) return null;
const mk = String(pick.marketKey || "").toLowerCase(), lg = pick.league || "", of = getLeagueRegulationPeriods(lg);
if (!getLeagueMarketEligibility(lg, mk).playable || !bbCompetitionMatchesTrackedPick(pick, competition)) return null;
const g = bbLiveGame(competition, lg);
if (!g) return null;
const q = /^q([1-4])(?:_team_[ab])?$/.exec(mk), half = of === 2 ? 1 : 2;
let r = null;
if (/^(ft|team_a|team_b)$/.test(mk)) r = g.total();
else if (of !== 2 && of !== 4) return null;
else if (/^h1(_team_[ab])?$/.test(mk)) r = g.read(1, half);
else if (mk === "h2") r = g.read(half + 1, of);
else if (q && of === 4) r = g.read(Number(q[1]), Number(q[1]));
else if (mk === "hq" && of === 4) r = [ 1, 2, 3, 4 ].map(i => g.read(i, i)).filter(Boolean).sort((x, y) => y.n - x.n)[0] || null;
if (!r) return null;
const over = r.over && (mk === "h2" || mk === "q4") && g.extra(), team = /team_([ab])$/.exec(mk);
const cs = competition.competitors, h = cs.find(c => c && c.homeAway === "home") || cs[0], a = cs.find(c => c && c.homeAway === "away") || cs[1];
/* which side is Team A: the same reading as for the final */
const sl = bbPeriodScorelineForPick(Object.assign({}, pick, { marketKey: "ft" }), { competitors: [ Object.assign({}, h, { homeAway: "home", score: r.h }), Object.assign({}, a, { homeAway: "away", score: r.a }) ] });
if (team && !sl) return null;
return { n: team ? team[1] === "a" ? sl.a : sl.b : r.n, over: over, firm: over && r.firm, text: sl ? sl.text : "" };
}
function bbTotalSide(pick) {
const s = String(pick && pick.side != null ? pick.side : "").toUpperCase();
if (/NO[_ ]?PLAY/.test(s)) return "";
const t = /OVER|UNDER/.test(s) ? s : typeof getPickSideFromText === "function" ? String(getPickSideFromText(pick.predictionText || pick.pick || "") || "").toUpperCase() : "";
return /OVER/.test(t) === /UNDER/.test(t) ? "" : /OVER/.test(t) ? "OVER" : "UNDER";
}
/* Design: the line of a running game was passed, or its last part is over because overtime is played. The score at that moment is only shown ("so far"), never learned from: the real
   number comes with the final. */
function bbSettleDecided(pick, competition) {
const c = bbCountNow(pick, competition), key = [pick.eventId, pick.marketKey, pick.line, bbTotalSide(pick)].join("|"), D = window.Decided;
const st = c ? D.grade(bbTotalSide(pick), pick.line, c.n, c.over) : "";
if (!st) { if (c) D.forget(key); return false; }
if (!c.firm && !D.sure(key, c.n > Number(pick.line) ? "past" : "over " + c.text + " " + c.n, c.n)) return false;
if (!applyAutoSettleStatus(pick, st, c.over ? "api_period_live" : "api_line_live")) return false;
pick.engineResultStatus = st;
if (c.over) pick.actualScore = pick.marketKey === "h2" && c.text ? c.text : c.n; else pick.soFar = (/^(ft|team_[ab]|h1|h1_team_[ab]|h2)$/.test(pick.marketKey) && c.text ? c.text : String(c.n)) + " so far";
return true;
}
