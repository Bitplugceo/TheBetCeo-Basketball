/* PART of index.html. */
/* LOCKED INPUT bbEuroGameSideCode: owner order, do not change. */
function bbEuroGameSideCode(side) {
if (!side || typeof side !== "object") return "";
const nodes = typeof _euroSideIdentityNodes === "function" ? _euroSideIdentityNodes(side) : [ side ];
const raw = nodes.map(node => node && [ node.code, node.teamCode, node.clubCode, node.tlaCode, node.abbreviation, node.shortCode ].find(v => (typeof v === "string" || typeof v === "number") && String(v).trim() !== "")).find(v => v != null);
return raw == null ? "" : String(raw).trim().toUpperCase();
}
/* END LOCKED INPUT */
function buildEuroleagueH2H(teamACode, teamBCode, allGames, league) {
const tA = String(teamACode || "").toUpperCase();
const tB = String(teamBCode || "").toUpperCase();
if (!tA || !tB) return [];
const minTs = typeof BB_GAME_HISTORY_MIN_TS === "number" ? BB_GAME_HISTORY_MIN_TS : new Date(2022, 0, 1).getTime();
let _euFeedIds = [];
const _euSelectedIds = bbH2HSelectedCompetitionIds(league || "", null, _euFeedIds);
const games = (allGames || []).filter(g => euroleagueGameIsPlayed(g)).filter(g => {
const codes = new Set([ bbEuroGameSideCode(g?.home || g?.local), bbEuroGameSideCode(g?.away || g?.road) ]);
return codes.has(tA) && codes.has(tB);
}).map(g => {
const homeSide = g?.home || g?.local;
const awaySide = g?.away || g?.road;
const hc = bbEuroGameSideCode(homeSide);
const homeIsA = hc === tA;
const sideA = homeIsA ? homeSide : awaySide;
const sideB = homeIsA ? awaySide : homeSide;
const regulationA = bbH2HRegScore(sideA, Number(sideA?.score), g.overtime === true);
const regulationB = bbH2HRegScore(sideB, Number(sideB?.score), g.overtime === true);
const finalA = Number(sideA?.score);
const finalB = Number(sideB?.score);
const scoreA = regulationA.verified ? regulationA.v : NaN;
const scoreB = regulationB.verified ? regulationB.v : NaN;
const date = g.date || "";
if (typeof isGameOnOrAfter2022 === "function" ? !isGameOnOrAfter2022(date) : date && Date.parse(date) < minTs) return null;
if (!regulationA.verified || !regulationB.verified || !Number.isFinite(scoreA) || !Number.isFinite(scoreB) || scoreA <= 0 || scoreB <= 0 || finalA === finalB) return null;
const _euActualId = bbH2HEventCompetitionId(g);
const _euFeedScope = bbH2HVerifyIncrowdEuroFeedScope(g, league || "euroleague");
if (!_euFeedScope.verified) return null;
return {
eventId: String(g.id || g.identifier || ""),
competition: String(league || "euroleague"),
competitionName: String(league || "euroleague"),
competitionClass: "european",
competitionId: _euActualId,
competitionScoped: bbH2HVerifyEventCompetition(_euActualId, _euSelectedIds).verified,
feedScopeVerified: true,
feedScopeKey: _euFeedScope.key,
feedScopeProvider: "incrowd-euro:" + _euFeedScope.competitionCode,
feedCompetitionCode: _euFeedScope.competitionCode,
feedSeasonCode: _euFeedScope.seasonCode,
teamAId: tA,
teamBId: tB,
scoreA: Math.round(scoreA),
scoreB: Math.round(scoreB),
regulationScoreA: Number.isInteger(regulationA.v) ? regulationA.v : null,
regulationScoreB: Number.isInteger(regulationB.v) ? regulationB.v : null,
regulationScoreVerified: regulationA.verified === true && regulationB.verified === true,
overtime: regulationA.verified && regulationB.verified ? finalA > regulationA.v || finalB > regulationB.v : null,
h1A: bbQuarterH1(sideA) ?? NaN,
h1B: bbQuarterH1(sideB) ?? NaN,
qA: bbQuartersOf(sideA),
qB: bbQuartersOf(sideB),
date: date
};
}).filter(Boolean).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
return bbH2HAttachSelectedIds(games.slice(0, 20), _euSelectedIds);
}
function _euroNormName(v) {
return String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}
/* LOCKED INPUT bbEuroNameTokens: owner order, do not change. */
function bbEuroNameTokens(v) {
const stop = new Set([ "KK", "BC", "BK", "FC", "CB", "BASKETBALL", "CLUB", "TEAM", "THE" ]);
return String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().split(/[^A-Z0-9]+/).filter(x => x && !stop.has(x));
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroAliasMatch: owner order, do not change. */
function bbEuroAliasMatch(a, b) {
const aa = Array.from(new Set(bbEuroNameTokens(a))), bb = Array.from(new Set(bbEuroNameTokens(b)));
if (!aa.length || !bb.length) return false;
if (aa.length === bb.length && aa.every(x => bb.includes(x))) return true;
const qualifiers = new Set([ "B", "II", "III", "U16", "U17", "U18", "U19", "U20", "U21", "U22", "U23", "W", "WOMEN", "WOMENS", "WOMEN'S", "YOUTH", "RESERVES", "JUNIORS" ]);
const unmatchedA = aa.filter(x => !bb.includes(x)), unmatchedB = bb.filter(x => !aa.includes(x));
if (unmatchedA.concat(unmatchedB).some(x => qualifiers.has(x))) return false;
const overlap = aa.filter(x => bb.includes(x) && x.length >= 5);
if (overlap.length < 2) return false;
const smaller = Math.min(aa.length, bb.length);
const union = new Set(aa.concat(bb)).size;
return overlap.length / smaller >= 2 / 3 && overlap.length / union >= .5;
}
/* END LOCKED INPUT */
function _euroSideIdentityNodes(side) {
if (!side || typeof side !== "object") return [];
const out = [], seen = new Set, queue = [ {
node: side,
depth: 0
} ];
const childKeys = [ "club", "team", "teamInfo", "participant", "competitor", "entity", "organization" ];
while (queue.length) {
const current = queue.shift(), node = current.node;
if (!node || typeof node !== "object" || seen.has(node)) continue;
seen.add(node);
out.push(node);
if (current.depth >= 3) continue;
childKeys.forEach(key => {
const child = node[key];
if (child && typeof child === "object" && !seen.has(child)) queue.push({
node: child,
depth: current.depth + 1
});
});
}
return out;
}
function _euroSideNames(side) {
const fields = [ "name", "fullName", "displayName", "abbreviatedName", "shortName", "editorialName", "clubPermanentName", "clubPermanentAlias", "tla", "tvCode", "nickname" ];
const names = [];
_euroSideIdentityNodes(side).forEach(node => {
fields.forEach(field => {
if (node[field]) names.push(node[field]);
});
});
const out = [];
names.filter(Boolean).forEach(raw => {
const text = String(raw).trim();
const norm = _euroNormName(text);
if (text && out.indexOf(text) < 0) out.push(text);
if (norm && out.indexOf(norm) < 0) out.push(norm);
});
return out;
}
function _euroCollectClubEntries(clubs, allGames) {
const map = new Map;
const add = side => {
if (!side || typeof side !== "object") return;
const nodes = _euroSideIdentityNodes(side);
const codeValue = nodes.map(node => node.code || node.teamCode || node.clubCode || node.tlaCode).find(v => v != null && String(v).trim() !== "");
const fallbackId = codeValue == null ? nodes.map(node => node.teamId || node.clubId || node.id).find(v => v != null && String(v).trim() !== "") : null;
const code = String(codeValue != null ? codeValue : fallbackId != null ? fallbackId : "").trim().toUpperCase();
if (!code) return;
if (!map.has(code)) map.set(code, new Set);
const set = map.get(code);
_euroSideNames(side).forEach(n => set.add(n));
nodes.forEach(node => {
[ node.tvCode, node.tla ].forEach(x => {
if (x) set.add(_euroNormName(x));
});
});
};
(clubs || []).forEach(add);
(allGames || []).forEach(g => {
add(g && (g.home || g.local));
add(g && (g.away || g.road));
});
return map;
}
const BB_EURO_TEAM_MARKS = new Set([ "B", "II", "III", "U16", "U17", "U18", "U19", "U20", "U21", "U22", "U23", "W", "WOMEN", "WOMENS", "YOUTH", "RESERVES", "JUNIORS" ]);
/* LOCKED INPUT euroleagueCodeMatchesName: owner order, do not change. */
function euroleagueCodeMatchesName(code, name, clubs, allGames) {
const c = String(code || "").toUpperCase();
const n = _euroNormName(name);
if (!c || !n) return false;
const entries = _euroCollectClubEntries(clubs, allGames);
const names = entries.get(c);
if (!names || !names.size) return false;
if (n === c) return true;
const parts = v => bbEuroNameTokens(v).filter(t => BB_EURO_TEAM_MARKS.has(t)).sort().join(" "), own = parts(name);
for (const x of names) {
const xn = _euroNormName(x);
if (xn === n) return true;
/* the women, the second and the youth team of a club are other teams */
if (x === xn && Array.from(names).some(y => y !== x && _euroNormName(y) === x) || parts(x) !== own) continue;
if (xn.length >= 5 && n.length >= 5 && (xn.includes(n) || n.includes(xn))) return true;
if (bbEuroAliasMatch(name, x)) return true;
}
return false;
}
/* END LOCKED INPUT */
function resolveEuroleagueTeamCode(nameOrCode, clubs, allGames) {
const raw = String(nameOrCode || "").trim();
if (!raw) return null;
const norm = _euroNormName(raw);
if (!norm) return null;
const entries = _euroCollectClubEntries(clubs, allGames);
if (!entries.size) return null;
const upper = raw.toUpperCase();
if (entries.has(upper)) return upper;
const exactCodes = [];
for (const [code, names] of entries) if (names.has(norm)) exactCodes.push(code);
if (exactCodes.length === 1) return exactCodes[0];
if (exactCodes.length > 1) return null;
if (norm.length < 5) return null;
const ranked = [];
for (const [code, names] of entries) {
let score = 0;
for (const candidate of names) {
if (candidate.length < 5) continue;
const alias = bbEuroAliasMatch(raw, candidate) ? .96 : 0;
const fuzzy = typeof bbSportyNameScore2 === "function" && typeof bbStrictTeamNameMatch === "function" && bbStrictTeamNameMatch(raw, candidate) ? bbSportyNameScore2(raw, candidate) : 0;
if (Math.max(alias, fuzzy) > score) score = Math.max(alias, fuzzy);
}
ranked.push({
code: code,
score: score
});
}
ranked.sort((a, b) => b.score - a.score);
return ranked.length && ranked[0].score >= .92 && (!ranked[1] || ranked[0].score - ranked[1].score >= .12) ? ranked[0].code : null;
}
/* why the matches could not be loaded, and what to do about it */
function bbFixtureFailMsg(e) {
const m = String(e && e.message || e || ""), s = Number(e && (e.status ?? e.statusCode)) || Number((/\b([45]\d\d)\b/.exec(m) || [])[1]) || 0;
return "Unable to load matches: " + (s === 401 || s === 403 ? "enter the PIN again, then tap the league again" : s === 429 ? "asked too often, wait a minute and tap the league again" : s >= 500 ? "the feed is down, tap the league again later" : /json|unexpected token|not valid|unexpected response/i.test(m) ? "bad answer from the feed, tap the league again" : "no connection, check it and tap the league again");
}
/* LOCKED INPUT loadFixturesEuroleague: owner order, do not change. */
async function loadFixturesEuroleague(league, offset, myToken, absoluteDateKey) {
const sel = document.getElementById("fixtureSelect");
const targetLocalKey = absoluteDateKey || getLocalDateKey(offset);
const meta = typeof getIncrowdEuroCompetition === "function" ? getIncrowdEuroCompetition(league) : {
competition: "E",
source: "euroleague",
label: "EuroLeague"
};
try {
if (myToken !== _fixtureLoadToken) return;
const {primary: primary, previous: previous, competition: competition} = getEuroleagueSeasonCodes(league);
let games = [];
let _primaryErr = null;
try {
games = await fetchEuroleagueSeasonGames(primary, competition);
} catch (e1) {
_primaryErr = e1;
games = [];
}
if (myToken !== _fixtureLoadToken) return;
if (!games.length) {
try {
games = await fetchEuroleagueSeasonGames(previous, competition);
} catch (e2) {
if (_primaryErr) throw _primaryErr;
throw e2;
}
}
if (myToken !== _fixtureLoadToken) return;
const events = (games || []).filter(g => {
if (!g?.date || !bbIsFutureFixtureDate(g.date)) return false;
if (!euroleagueGameIsUpcoming(g) || euroleagueGameIsLive(g)) return false;
if (getLocalDateKeyFromISO(g.date) !== targetLocalKey) return false;
const sides = euroleagueGameSides(g);
return !!(sides.home && sides.away);
}).sort((a, b) => new Date(a.date) - new Date(b.date));
if (!events.length) {
sel.innerHTML = '<option value="">No upcoming matches</option>';
return;
}
sel.innerHTML = '<option value="">— Select match —</option>';
events.forEach(g => {
const homeSide = g.home || g.local || {};
const awaySide = g.away || g.road || {};
const homeClub = homeSide.club || homeSide.team || homeSide.participant || homeSide;
const awayClub = awaySide.club || awaySide.team || awaySide.participant || awaySide;
const homeName = homeClub.name || homeClub.fullName || homeClub.abbreviatedName || homeSide.name || homeSide.abbreviatedName || "Home";
const awayName = awayClub.name || awayClub.fullName || awayClub.abbreviatedName || awaySide.name || awaySide.abbreviatedName || "Away";
const homeId = String(homeClub.code || homeClub.teamCode || homeClub.id || homeSide.code || homeSide.teamCode || homeSide.id || resolveEuroleagueTeamCode(homeName, [], games) || "").toUpperCase();
const awayId = String(awayClub.code || awayClub.teamCode || awayClub.id || awaySide.code || awaySide.teamCode || awaySide.id || resolveEuroleagueTeamCode(awayName, [], games) || "").toUpperCase();
const tipoff = formatFixtureTime(g.date);
const opt = document.createElement("option");
opt.value = String(g.id || g.identifier || "");
opt.textContent = tipoff + " — " + homeName + " vs " + awayName;
opt.dataset.home = homeName;
opt.dataset.away = awayName;
opt.dataset.homeId = homeId;
opt.dataset.awayId = awayId;
opt.dataset.eventDate = g.date || "";
opt.dataset.eventTimestamp = "";
opt.dataset.source = meta.source || "euroleague";
opt.dataset.teamIdentitySource = "incrowd-euro-club-record";
opt.dataset.feedSeasonCode = String(g.__bbSeasonCode || g.seasonCode || "");
opt.dataset.feedProvider = String(g.__bbSourceProvider || "");
opt.dataset.feedCompetitionCode = String(g.__bbFeedCompetitionCode || "");
bbApplyFixtureVenueMeta(opt, g);
sel.appendChild(opt);
});
} catch (e) {
if (myToken !== _fixtureLoadToken) return;
logDebug("loadFixturesEuroleague failed", e);
sel.innerHTML = '<option value="">' + bbFixtureFailMsg(e) + "</option>";
}
}
/* END LOCKED INPUT */
