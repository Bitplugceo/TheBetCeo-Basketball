/* PART of index.html. */
var BB_FIXTURE_NON_NORMAL_RE = /pre[\s\-_]?season|friendl(?:y|ies)|exhibition|summer[\s\-_]?league|all[\s\-_]?stars?|rising[\s\-_]?stars|celebrity|skills? challenge|three[\s\-_]?point (?:contest|shootout)|slam[\s\-_]?dunk|training|practice|scrimmage|warm[\s\-_]?up|test (?:game|match)|charity|testimonial|virtual|simulated|\bsrl\b|\be[\s\-_]?basketball|\be[\s\-_]?sports?|\b3\s?x\s?3\b|\b4\s?x\s?4\b/i;
var BB_FIXTURE_NON_NORMAL_LEAGUES = {
usa_nba_preseason: 1,
wnba_pre: 1,
china_cba_preseason: 1,
aba_pre: 1,
nba_summer: 1
};
function bbFixtureLeagueIsNonNormal(league) {
try {
var k = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase();
if (BB_FIXTURE_NON_NORMAL_LEAGUES[k]) return true;
if (/preseason|_pre$|friendl|summer_league/.test(k)) return true;
var o = document.querySelector('#leagueSelect option[value="' + String(league || "").replace(/"/g, "") + '"]');
return !!(o && BB_FIXTURE_NON_NORMAL_RE.test(String(o.textContent || "")));
} catch (_e) {
return false;
}
}
/* LOCKED INPUT bbAppendBookFixtures: owner order, do not change. */
async function bbAppendBookFixtures(league, targetLocalKey, myToken, sel) {
  try {
    const list = await bbSportyGetList(bbWorkerBase(), BB_SP_LOOKUP_PAGES, false);
    if (myToken !== _fixtureLoadToken || !sel || !list || !Array.isArray(list.events)) return { added: 0, available: 0 };
    const target = String(targetLocalKey || getLocalDateKey(0)), leagueFor = window.BBAutoParlay.leagueForTournament, leagueMemo = Object.create(null);
    const matched = list.events.filter(function (e) {
      if (!e) return false;
      const ts = Number(e.estimateStartTime) || 0;
      if (!(ts > Date.now()) || getLocalDateKeyFromISO(new Date(ts).toISOString()) !== target) return false;
      const tk = [ e.__tid || "", e.__tn || e.tournamentName || e.competitionName || "", e.__tcat || e.categoryName || e.country || "" ].join("|");
      if (!(tk in leagueMemo)) leagueMemo[tk] = String(leagueFor({ id: e.__tid, name: String(e.__tn || e.tournamentName || e.competitionName || ""), category: { name: String(e.__tcat || e.categoryName || e.country || "") }, sport: { name: "Basketball" } }) || "");
      const leagueKey = leagueMemo[tk];
      return String(leagueKey || "") === String(league);
    });
    let added = 0;
    const num = function (v) { const m = /^(?:sr:match:)?(\d{1,12})$/.exec(String(v == null ? "" : v).trim()); return m ? m[1] : ""; };
    const board = Array.prototype.filter.call(sel.options, function (o) { return o && o.value && o.dataset.home && o.dataset.away && Number.isFinite(Date.parse(String(o.dataset.eventDate || ""))); }).map(function (o) {
      return { o: o, t: Date.parse(o.dataset.eventDate), h: o.dataset.home, a: o.dataset.away, id: num(o.dataset.source === "espn" ? o.dataset.sbEventId : o.dataset.srMatchId || o.value), espn: o.dataset.source === "espn" ? String(o.value) : "" };
    });
    const oneOf = Array.from(sel.options).find(function (o) { return o && o.value && String(o.dataset.competitionId || "") && o.dataset.source !== "books"; });
    /* Design: the competition of a game only the bookmakers list is the league's own number, never their text, or no earlier meeting would count. */
    const spec = typeof SR_LEAGUES === "object" && SR_LEAGUES ? SR_LEAGUES[normalizeLeagueKey(league)] : null, espnLeague = !!(typeof isUsEspnLeague === "function" && isUsEspnLeague(league));
    const compId = oneOf ? String(oneOf.dataset.competitionId) : espnLeague && typeof bbEspnCompetitionIdentity === "function" ? bbEspnCompetitionIdentity(null, null, league, { stype: window.__bbResolvedSeasonType || 2 }) : spec && spec.ut && spec.ut.length ? "sportradar:ut:" + spec.ut[0] : "";
    matched.forEach(function (e) {
      const home = String(e.homeTeamName || "").trim(), away = String(e.awayTeamName || "").trim(), ts = Number(e.estimateStartTime) || 0;
      if (!home || !away || !(ts > Date.now())) return;
      const cloudId = String(e.cloudbetEventId || e.eventId || ""), swapped = /sportybet-snapshot/.test(String(e.provider || "")), sportyId = num(e.sbEventId) ? "sr:match:" + num(e.sbEventId) : swapped && num(e.eventId) ? "sr:match:" + num(e.eventId) : "", espnId = String(e.espnEventId || "");
      /* Design: the same game is found by its number first, then by the one name rule: both teams, or one team surely the same at the same start. */
      const byId = board.find(function (g) { return sportyId && g.id === num(sportyId) || espnId && g.espn === espnId; });
      const byName = byId ? null : window.BBTeams ? window.BBTeams.findGame(board, { t: ts, h: home, a: away }, { sameLeague: true }) : null;
      const existing = byId ? byId.o : byName ? byName.g.o : null;
      if (existing) {
        if (cloudId) existing.dataset.cloudbetEventId = cloudId;
        if (sportyId) existing.dataset.sbEventId = sportyId;
        if (sportyId) existing.dataset.srMatchId = sportyId;
        existing.dataset.fixtureProvider = String(e.provider || "three-books");
        return;
      }
      if (!cloudId) return;
      const opt = document.createElement("option");
      /* Design: a game is saved under the number its final score is found under; the bookmakers' number is only the last way out. */
      opt.value = (espnLeague ? espnId : "") || num(sportyId) || String(e.eventId || cloudId);
      opt.textContent = formatFixtureTime(new Date(ts).toISOString()) + " — " + home + " vs " + away;
      opt.dataset.home = home; opt.dataset.away = away;
      opt.dataset.eventDate = new Date(ts).toISOString();
      opt.dataset.eventTimestamp = String(Math.floor(ts / 1000));
      opt.dataset.source = "books";
      opt.dataset.sourceProvider = String(e.provider || "three-books");
      opt.dataset.fixtureProvider = String(e.provider || "three-books");
      opt.dataset.cloudbetEventId = cloudId;
      opt.dataset.sportyEventId = sportyId; opt.dataset.srMatchId = sportyId; opt.dataset.sbEventId = sportyId;
      opt.dataset.tournamentName = String(e.__tn || "");
      opt.dataset.tournamentId = ""; opt.dataset.competitionId = compId;
      opt.dataset.homeId = String(e.homeId || ""); opt.dataset.awayId = String(e.awayId || ""); /* the team's number at the source this league is read at, never the bookmakers' own text */
      board.push({ o: opt, t: ts, h: home, a: away, id: num(sportyId), espn: espnLeague ? espnId : "" });
      sel.appendChild(opt); added++;
    });
    const head = sel.options[0];
    if (added && head && !head.value) head.textContent = "— Select match —";
    /* the list stands in the order the games start, and what was chosen stays chosen */
    if (added) {
      const chosen = sel.value, at = function (o) { const t = Number(o.dataset.eventTimestamp) * 1000 || Date.parse(o.dataset.eventDate || ""); return t > 0 ? t : Infinity; }, first = head && !head.value ? head : null;
      Array.from(sel.options).filter(function (o) { return o !== first; }).map(function (o, i) { return [at(o), i, o]; }).sort(function (x, y) { return x[0] === y[0] ? x[1] - y[1] : x[0] - y[0]; }).forEach(function (x) { sel.appendChild(x[2]); });
      if (chosen) sel.value = chosen;
    }
    if (list.partial || (list.failedPages || []).length) {
      try { engineDebug("Fixture coverage is partial; retaining returned games", { league: league, available: matched.length, added: added, failedPages: list.failedPages || [] }); } catch (_d) {}
    }
    return { added: added, available: matched.length, partial: !!list.partial };
  } catch (e) {
    try { engineDebug("Fixture supplement failed", { league: league, error: String(e && e.message || e).slice(0, 180) }); } catch (_d) {}
    return { added: 0, available: 0, error: String(e && e.message || e) };
  }
}
/* END LOCKED INPUT */
/* LOCKED INPUT loadFixtures: owner order, do not change. */
async function loadFixtures(offsetOrDate = 0) {
const myToken = ++_fixtureLoadToken;
const league = document.getElementById("leagueSelect")?.value || "";
const toolbar = document.getElementById("fixtureToolbar");
if (typeof bbIsRetiredNoHistoryLeague === "function" && bbIsRetiredNoHistoryLeague(league)) {
  setStatusHTML("This competition has been permanently removed because no historical-results provider is configured.", "err");
  return;
}
if (typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(league)) {
engineDebug("women's competition blocked at fetch time", {
leagueKey: league
});
return;
}
const sel = document.getElementById("fixtureSelect");
if (!toolbar || !sel) return;
const isAbs = typeof offsetOrDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(offsetOrDate);
const offset = isAbs ? 0 : Number(offsetOrDate) || 0;
const absoluteDateKey = isAbs ? dateStringToLocalKey(offsetOrDate) : "";
toolbar.style.display = "flex";
sel.style.display = "block";
setFixtureDay(isAbs ? offsetOrDate : offset);
sel.innerHTML = '<option value="">Loading matches...</option>';
sel.value = "";
bbWipeMatchState("fixture list reload (Today / Tomorrow / new list)");
validateFetchSection();
/* Design: the fixture list of the bookmakers is asked for now, beside the schedule feed; the step after the feed only reads it. */
try { bbSportyGetList(bbWorkerBase(), BB_SP_LOOKUP_PAGES, false).catch(function() {}); } catch (_listAhead) {}
if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(league)) {
await loadFixturesEuroleague(league, offset, myToken, absoluteDateKey);
} else if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(league)) {
await loadFixturesKbl(league, offset, myToken, absoluteDateKey);
} else if (isEspnAutoFetchLeague(league)) {
await loadFixturesESPN(league, offset, myToken, absoluteDateKey);
} else if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(league)) {
await loadFixturesSportradar(league, offset, myToken, absoluteDateKey);
} else {
if (myToken !== _fixtureLoadToken) return;
toolbar.style.display = "flex";
sel.style.display = "block";
sel.innerHTML = '<option value="">Loading games…</option>';
try { engineDebug("No schedule provider mapping; using the games of the bookmakers", { league: league }); } catch (_routeNote) {}
}
if (myToken !== _fixtureLoadToken) return;
await bbAppendBookFixtures(league, absoluteDateKey || getLocalDateKey(offset), myToken, sel);
if (myToken !== _fixtureLoadToken) return;
if (sel.options.length === 1 && /^Loading/.test(sel.options[0].textContent)) sel.options[0].textContent = "No upcoming matches";
try {
bbPreloadSlate(league, sel);
} catch (_bpl) {}
}
/* END LOCKED INPUT */
