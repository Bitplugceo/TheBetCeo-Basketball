/* PART of index.html. Inside bbShadowSlateInstall, piece 1 of 2. */
async function predictOne(league, fx) {
  var sel = document.getElementById("fixtureSelect");
  var opt = Array.prototype.find.call(sel.options, function (o) { return o && String(o.value) === fx.id; });
  if (!opt) return "OPTION_GONE";
  if (FAST) { try { fastBase = window.bbFastRepredict.baseline(); } catch (_fb) { fastBase = null; } }
  sel.value = fx.id;
  window.__bbFixtureFetchP = null;
  /* Design: when only the line moved, the teams and their numbers are the same: the saved inputs are used, not about a hundred new requests. A team that has played since is another reason and is fetched. */
  var old = null; window.__bbFastApplied = null; window.__bbFastVerifySnap = null;
  if (FAST && /^(line moved|main line|time is up)$/.test(String(fx.why || ""))) { try { old = await window.bbFastRepredict.saved(fx.recId, fx.id, fx.startMs); } catch (_so) { old = null; } if (old && !(Date.now() - Number(old.at) < 6 * H)) old = null; /* after six hours the stats are fetched anew too */ window.__bbFastVerifySnap = old; }
  onFixtureSelect();
  await waitFor(function () { return !!window.__bbFixtureFetchP; }, 20000);
  if (window.__bbFixtureFetchP) { try { await withTimeout(window.__bbFixtureFetchP, 90000, "stats fetch"); } catch (e) { status.errors.push(fx.id + ": " + e.message); } }
  await waitFor(function () { return !(window.__bbFetchBusy > 0); }, 60000);
  if (!haveStats()) return "NO_STATS";
  var snap = null;
  if (old && !(window.__bbFastApplied && window.__bbFastApplied.snapshotAt === old.at)) old = null;
  if (old) status.fast.reused = (status.fast.reused || 0) + 1;
  if (!old) try { if (FAST && fastBase && typeof window.bbCtxCarryPack === "function" && AppState && AppState.context && AppState.context.data) window.__bbCtxCarry = { at: Date.now(), data: window.bbCtxCarryPack(AppState.context.data) }; } catch (_cc) { window.__bbCtxCarry = null; }
  try { if (FAST && fastBase) snap = window.bbFastRepredict.capture(fastBase, Object.assign({ home: fx.home, away: fx.away, startMs: fx.startMs }, old ? { at: old.at } : {}), cleanBase); } catch (_fc) { snap = null; }
  /* this run already uses only the league games that are saved with it */
  try { window.bbFastRepredict.pin(snap && snap.store, fx.id); } catch (_fp) {}
  window.__bbShadowKeptOlder = null;
  window.__bbShadowAutoPicks = null;
  await withTimeout(runEngine(), OPT.perGameTimeoutMs, "runEngine");
  await waitFor(function () { return mine(fx.id).length || window.__bbShadowKeptOlder === String(fx.id); }, 8000);
  /* Design: NO PLAY rows are never shown as picks. */
  await waitFor(function () { return Array.isArray(window.__bbShadowAutoPicks); }, 5000);
  var autoPicks = Array.isArray(window.__bbShadowAutoPicks) ? window.__bbShadowAutoPicks.filter(function (p) { return p && p.pick !== "NO PLAY" && String(p.eventId || "") === String(fx.id); }) : [];
  mine(fx.id).forEach(function (b) {
    b.autoTrackedPicks = autoPicks.map(function (p) { return Object.assign({}, p, { autoPick: true, autoRunId: runId, autoCapturedAt: Date.now() }); });
  });
  status.autoPicks = (status.autoPicks || 0) + autoPicks.length;
  if (snap) {
    snap.expect = window.bbFastRepredict.signature(window.__lastRunFinalPicks);
    /* the inputs were saved before the run; who is missing is asked by the run itself */
    snap.absence = window.__bbAbsence ? Object.assign({}, window.__bbAbsence) : null;
    var attached = mine(fx.id), sealed = attached.length ? await window.bbFastRepredict.seal(snap).catch(function () { return null; }) : null;
    if (sealed) { attached.forEach(function (b) { b.fastInputs = sealed; }); status.fast.captured++; status.fast.kb = (status.fast.kb || 0) + Math.round(sealed.bytes / 1024); }
    else if (attached.length) status.fast.noSnapshot++; else status.fast.notAttached++;
  } else if (FAST) status.fast.noSnapshot++;
  return mine(fx.id).length ? "CAPTURED" : window.__bbShadowKeptOlder === String(fx.id) ? "KEPT_OLDER" : "PREDICTED_NOT_CAPTURED";
}
async function capturedIndex(fromMs, toMs) {
  try {
    var res = await bbALVaultFetch("shadow?fields=index&from=" + Math.floor(fromMs) + "&to=" + Math.floor(Math.min(toMs, fromMs + 72 * 3600000)));
    return res && res.ok === true && Array.isArray(res.entries) ? res.entries : null;
  } catch (_ci) { return null; }
}
async function readAgain() {
  try { var res = await bbALVaultFetch("ready?again=1"), age = Date.now() - Number(res && res.at); return res && res.ok === true && res.ids && age >= 0 && age < 6 * H ? res : null; } catch (_ra) { return null; }
}
/* Design: inside one league one team that is surely the same at the same start is enough; across leagues both teams must fit. */
function sameGame(home, away, startMs, x, league) {
  var t = Number(x.eventDateMs), one = !!league && lk(x.league || "") === lk(league);
  if (!(Math.abs(t - startMs) <= 2 * 3600000)) return false;
  return !!bbGameSides(x.homeTeam || "", x.awayTeam || "", one ? t : 0, home, away, one ? startMs : 0);
}
/* the automatic pause stands on the whole league: none of its markets can give a pick now */
function onHold(league) { try { var s = window.bbEdgeLab.scopes(false).get("lg|" + lk(league) + "|"); return !!s && s.status === "PAUSED"; } catch (_oh) { return false; } }
/* Design: the slate starts from the bookmakers' own list of games (one short list for every league), so a league is opened only
   when it has a game with lines that is not predicted yet. Schedule feeds are no longer searched league by league.
   One run has room for a limited number of requests, and one college game alone needs about a hundred of them. So the games without a standing answer go first, and only then those that
   have one and are to be predicted once more; in both parts leagues on hold go last and the league with the fewest open games goes first, so one large league never keeps all the others
   waiting. A league on hold is predicted again like any other, so no prediction stays old.
   Returns null when the list cannot be read; the old league-by-league scan then runs. */
var SOON_FIRST_MS = 4 * 3600e3; /* after the NBA, a due game that starts within four hours goes before every other one */
async function bookPlan(leagues, now, horizonEnd) {
  var list = null;
  try { list = await withTimeout(bbSportyGetList(bbWorkerBase(), BB_SP_LOOKUP_PAGES, false), 60000, "List of games"); } catch (e) { status.errors.push("List of games: " + e.message); }
  var events = list && Array.isArray(list.events) ? list.events : [];
  if (!events.length || !window.BBAutoParlay || typeof window.BBAutoParlay.leagueForTournament !== "function") return null;
  var index = await capturedIndex(now, horizonEnd), byKey = {}, memo = {}, hold = {}, out = {}, reasons = status.due = {};
  againList = await readAgain();
  status.captureIndex = index ? index.length : null;
  /* every stored prediction of a game to come: this browser's own copies, and from the server's list those it does not hold */
  var stored = (window.__bbALState && window.__bbALState.batches || []).filter(function (b) { return b && b.shadowSlate === true && Number(b.eventDateMs) > now; }).map(BBCompact.light), held = {};
  stored.forEach(function (x) { held[x.id] = 1; });
  stored = stored.concat((index || []).filter(function (x) { return x && !held[x.id]; }));
  leagues.forEach(function (v) { byKey[lk(v)] = v; });
  var day0 = new Date(now); day0.setHours(0, 0, 0, 0);
  events.forEach(function (e) {
    var ts = Number(e && e.estimateStartTime) || 0, home = String(e && e.homeTeamName || "").trim(), away = String(e && e.awayTeamName || "").trim();
    if (!home || !away || !(ts - now >= OPT.minLeadMs && ts <= horizonEnd)) return;
    var tk = [ e.__tid || "", e.__tn || e.tournamentName || e.competitionName || "", e.__tcat || e.categoryName || e.country || "" ].join("|");
    if (!(tk in memo)) { try { memo[tk] = String(window.BBAutoParlay.leagueForTournament({ id: e.__tid, name: String(e.__tn || e.tournamentName || e.competitionName || ""), category: { name: String(e.__tcat || e.categoryName || e.country || "") }, sport: { name: "Basketball" } }) || ""); } catch (_lf) { memo[tk] = ""; } }
    var league = memo[tk] ? byKey[lk(memo[tk])] : "";
    if (!league) { if (!memo[tk]) status.unknownLeagueGames = (status.unknownLeagueGames || 0) + 1; return; }
    status.gamesInWindow = (status.gamesInWindow || 0) + 1;
    var L = status.leagues[league] || (status.leagues[league] = { provider: providerFor(league), fixtures: 0, inWindow: 0, captured: 0, noStats: 0, errors: 0, ms: 0 });
    L.fixtures++; L.inWindow++;
    var cloudId = String(e.cloudbetEventId || e.eventId || ""), known = stored.filter(function (x) { return !!x.eventId && (x.eventId === String(e.eventId || "") || x.eventId === cloudId) || sameGame(home, away, ts, x, league); }), due = dueOf(known);
    if (!due) { status.skippedAlreadyCaptured++; return; }
    if (justTried(cloudId, ts, now)) { status.skippedJustTried = (status.skippedJustTried || 0) + 1; return; }
    if (!(league in hold)) hold[league] = onHold(league);
    reasons[due] = (reasons[due] || 0) + 1;
    var dayOf = new Date(ts); dayOf.setHours(0, 0, 0, 0);
