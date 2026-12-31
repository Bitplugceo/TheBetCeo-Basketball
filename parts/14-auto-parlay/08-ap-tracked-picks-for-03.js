/* PART of index.html. Inside , piece 7 of 15. */
function apShadowNormalizeId(v) {
  return String(v == null ? "" : v).trim().replace(/^sr:match:/i, "").toLowerCase();
}
/* Design: every saved prediction the app knows: the learner's records and the ready ones that are not in its list yet. */
function apSavedRows() {
  var st = window.__bbALState, own = st && Array.isArray(st.batches) ? st.batches : [], more = window.bbReady && typeof window.bbReady.extra === "function" ? window.bbReady.extra() : [];
  return more.length ? own.concat(more) : own;
}
/* a ready prediction the app may use: teams, sides and start are checked, it was made before the start, and it was not changed since */
function apReadyRowOk(row) {
  if (!row || row.shadowSlate !== true || !row.id || !apShadowHasLine(row)) return false;
  try { window.__bbALBridge.sealCompact(row); } catch (_sealSmall) {}
  if (row.eventDateVerified !== true || row.eventIdentityVerified !== true || row.homeAwayReversedWarning === true) return false;
  if (String(row.roleA || "unknown") !== "home" && String(row.roleA || "unknown") !== "away") return false;
  var eventMs = Number(row.eventDateMs) || Date.parse(String(row.eventDate || ""));
  var capturedMs = Number(row.capturedAtMs) || Date.parse(String(row.capturedAt || ""));
  if (!(Number.isFinite(eventMs) && eventMs > Date.now() + 60000 && Number.isFinite(capturedMs) && capturedMs > 0 && capturedMs < eventMs)) return false;
  try {
    if (typeof bbALSealOriginalPredictionSnapshot === "function") bbALSealOriginalPredictionSnapshot(row, false);
  } catch (_sealShadow) { return false; }
  return String(row.originalPredictionIntegrity || "") === "VERIFIED" && !!window.__bbALBridge && typeof window.__bbALBridge.snapshotHashValid === "function" &&
    window.__bbALBridge.snapshotHashValid(row.originalPredictionSnapshot);
}
/* Design: ready predictions join the learner's list and its database, so the learning page, the tracker and the results know them at once and the sync does not load them a
   second time. When the background run predicted a game again, the newer answer takes the place of the older one. */
function apImportShadowFastRows(rows) {
  var st = window.__bbALState, B = window.__bbALBridge;
  if (!st || !Array.isArray(st.batches) || !Array.isArray(rows)) return 0;
  var changed = 0, byId = new Map(st.batches.map(function (b, i) { return [String(b && b.id || ""), i]; })), brought = st.readyIds || (st.readyIds = new Set());
  var store = function (row) {
    if (!B || typeof B.putLocal !== "function" || !/persistent/i.test(String(st.dbStatus || ""))) return;
    var own = Object.assign({}, row);
    delete own.autoTrackedPicks;
    try { B.putLocal(own); } catch (_store) {}
  };
  rows.forEach(function (row) {
    if (!apReadyRowOk(row)) return;
    var i = byId.get(String(row.id)), old = i == null ? null : st.batches[i];
    if (i == null) {
      byId.set(String(row.id), st.batches.length);
      brought.add(String(row.id));
      st.batches.push(row);
    } else if (Number(old.capturedAtMs || 0) < Number(row.capturedAtMs || 0)) { if (!row.autoTrackedPicks && old.autoTrackedPicks) row.autoTrackedPicks = old.autoTrackedPicks; st.batches[i] = row; }
    else {
      if (row.autoTrackedPicks && !old.autoTrackedPicks) old.autoTrackedPicks = row.autoTrackedPicks;
      return;
    }
    store(row);
    changed++;
  });
  return changed;
}
function apSeedShadowGamesForDay(dayKey, show) {
  var st = window.__bbALState;
  if (!st || !Array.isArray(st.batches)) return 0;
  var selected = (S.cfg && Array.isArray(S.cfg.leagues) ? S.cfg.leagues : []).filter(function (lg) {
    return !(typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(lg));
  });
  var selectedByNorm = new Map(selected.map(function (lg) { return [apLeagueKey(lg), lg]; }));
  var seeded = 0;
  apSavedRows().forEach(function (b) {
    if (!b || b.shadowSlate !== true || !apShadowHasLine(b)) return;
    var league = selectedByNorm.get(apLeagueKey(b.league));
    if (!league) return;
    var fm = b.fixtureMeta && typeof b.fixtureMeta === "object" ? b.fixtureMeta : {};
    var eventMs = Number(b.eventDateMs) || Date.parse(String(b.eventDate || ""));
    if (!(Number.isFinite(eventMs) && eventMs > Date.now() + 60000)) return;
    var iso = new Date(eventMs).toISOString();
    var localDay = typeof getLocalDateKeyFromISO === "function" ? getLocalDateKeyFromISO(iso) : "";
    if (localDay !== String(dayKey)) return;
    var eventId = String(fm.cloudbetEventId || fm.cloudbetId || fm.eventId || b.eventId || "").trim();
    var home = String(fm.homeTeam || fm.homeTeamName || b.homeTeam || "").trim();
    var away = String(fm.awayTeam || fm.awayTeamName || b.awayTeam || "").trim();
    if (!eventId || !home || !away) return;
    var key = league + "|" + eventId;
    var g = S.games[key] || apFindSameGame(league, dayKey, home, away, iso), seededNew = !g;
    if (!g) {
      g = S.games[key] = {
        key: key, league: league, leagueLabel: leagueLabel(league), value: eventId,
        home: home, away: away, eventDate: iso, dayKey: dayKey,
        status: "pending", at: 0, srMatchId: String(fm.srMatchId || fm.sportyEventId || ""),
        __shadowFastCandidate: true, shadowBatchId: String(b.id)
      };
    } else {
      if (apSameTeams(g.home, g.away, home, away) && apToDay(g, dayKey)) g.eventDate = iso;
      if (g.status !== "pending" || !apSameTeams(g.home, g.away, home, away)) return;
      g.__shadowFastCandidate = true;
      g.shadowBatchId = String(b.id);
      if (!g.eventDate) g.eventDate = iso;
      if (!g.srMatchId) g.srMatchId = String(fm.srMatchId || fm.sportyEventId || "");
    }
    if (!apShadowSlatePicksFor(g, show)) {
      delete g.__shadowFastCandidate;
      if (seededNew) delete S.games[g.key]; else delete g.shadowBatchId;
      return;
    }
    seeded++;
  });
  return seeded;
}
