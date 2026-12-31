/* PART of index.html. Inside , piece 8 of 11. */
  function migrateRegistry(prev, nowMs) {
    if (!prev || typeof prev !== "object" || !prev.entries || typeof prev.entries !== "object" || Array.isArray(prev.entries) || prev.v !== 1 && prev.v !== REGISTRY_VERSION) return { v: REGISTRY_VERSION, entries: {}, tests: {} };
    var reg = JSON.parse(JSON.stringify(prev));
    reg.tests = reg.tests && typeof reg.tests === "object" ? reg.tests : {};
    if (reg.v === REGISTRY_VERSION) return reg;
    Object.keys(reg.entries).sort().forEach(function (k) {
      var e = reg.entries[k];
      if (!e || typeof e !== "object" || e.v === REGISTRY_VERSION) return;
      var kind = e.kind, n = newEntry(k, kind, e.scope);
      n.history = Array.isArray(e.history) ? e.history.slice() : [];
      n.canaryShare = e.canaryShare || PROMOTION_POLICY.canaryShare;
      n.migratedFromV1 = { atMs: nowMs || null, state: e.state };
      var isP = kind === "projection";
      var cur = isP ? { cfg: e.cfg } : { value: e.value };
      var prv = e.previous == null ? null : isP ? { cfg: e.previous } : { value: e.previous };
      var hadChampion = n.history.some(function (h) { return h && h.to === "CHAMPION"; });
      var prevIsChampion = !!prv && (isP || kind === "advanced" || hadChampion);
      function rec(s, version, sinceMs, extra) { return Object.assign({ version: version, fingerprint: settingFp(kind, e.scope, s), sinceMs: sinceMs || null }, isP ? { cfg: s.cfg } : { value: Number(s.value) }, extra || {}); }
      if (e.state === "CANARY") {
        if (prevIsChampion) n.champion = rec(prv, n.nextVersion++, e.championSinceMs || null, { migrated: true, explanation: "champion carried over from the v1 registry" });
        else if (prv && kind === "threshold") n.defaultValue = Number(prv.value);
        n.challenger = rec(cur, n.nextVersion++, e.sinceMs, { evidence: e.evidence || null, explanation: e.explanation || "", monitor: e.monitor || null, validatedUnder: "bb-evidence-v1.0.0", migrated: true, control: n.champion ? { version: n.champion.version, fingerprint: n.champion.fingerprint } : "default" });
      } else if (e.state === "CHAMPION") {
        if (prv && kind === "threshold" && !hadChampion) n.defaultValue = Number(prv.value);
        n.champion = rec(cur, n.nextVersion++, e.championSinceMs || e.sinceMs, { evidence: e.evidence || null, explanation: e.explanation || "", migrated: true });
      } else if (cur.cfg || cur.value != null) {
        var last = n.history.slice(-1)[0];
        n.rejected.push(Object.assign({ version: n.nextVersion++, fingerprint: settingFp(kind, e.scope, cur), atMs: e.stateAtMs || null, outcome: e.state, reason: last && last.why || "", migrated: true }, isP ? { cfg: cur.cfg } : { value: Number(cur.value) }));
        n.lastOutcome = e.state;
      }
      reg.entries[k] = syncMirror(n);
    });
    reg.v = REGISTRY_VERSION;
    reg.migratedFrom = 1;
    return reg;
  }

  /* Design: No formula setting goes live without its result on past seasons. The backtest (tools/backtest-job.mjs) keeps for every setting how much
     nearer (minus) or further off it was than the live formula, over all past games and in each league. A league with 200 past games or more is judged
     by its own games; that a setting is nearer beyond chance may be proven there or over all games. It must also beat the setting it would replace.
     Without a result for the formula now live nothing new starts. Thresholds and the share of advanced stats have no past seasons to stand on (no old
     lines or box scores are kept) and keep their own tests. */
  var PAST_POLICY = Object.freeze({ minGames: 1000, minLeagueGames: 200, z: 1.645 });
  function pastVerdict(past, scope, candidateId, currentId) {
    var parts = String(scope).split("|"), lg = parts[0], mk = parts[1];
    if (!past || !Array.isArray(past.settings) || !past.all) return { ok: false, wait: true, why: "the past seasons could not be read" };
    if (past.formula !== FORMULA_ID) return { ok: false, wait: true, why: "the past seasons have not been played again with formula " + FORMULA_ID + " yet" };
    var i = past.settings.indexOf(candidateId), j = past.settings.indexOf(currentId);
    if (i < 0 || j < 0) return { ok: false, wait: true, why: "the past seasons have not been played again with this setting yet" };
    function at(t, k) { return t && fin(t.n) && t.n > 0 && Array.isArray(t.d) && Array.isArray(t.se) && fin(t.d[k]) && fin(t.se[k]) && t.se[k] >= 0 ? { n: Array.isArray(t.k) ? fin(t.k[k]) ? t.k[k] : 0 : t.n, d: t.d[k], se: t.se[k] } : null; }
    function proven(x, min) { return !!x && x.n >= min && x.d + PAST_POLICY.z * x.se < 0; }
    var own = lg !== "ALL" && past.per && past.per[lg] ? past.per[lg][mk] : null;
    if (!(own && own.n >= PAST_POLICY.minLeagueGames)) own = null;
    var a = at(past.all[mk], i), o = at(own, i), x = o || a, now = at(o ? own : past.all[mk], j);
    if (!x || !now) return { ok: false, wait: false, why: "no past game can judge this market" };
    var out = { ok: false, wait: false, n: x.n, d: x.d, se: x.se, league: !!o }, told = "on " + x.n + " past games" + (o ? " of its own league" : "") + " it was " + Math.abs(x.d) + " points a game " + (x.d < 0 ? "nearer" : "further off") + " than the live formula";
    if (!(x.d < 0) || !(proven(o, PAST_POLICY.minLeagueGames) || proven(a, PAST_POLICY.minGames))) out.why = told + (x.d < 0 ? ", which can be chance" : "");
    else if (!(x.d < now.d)) out.why = told + ", the setting it would replace " + Math.abs(now.d);
    else { out.ok = true; out.why = told; }
    return out;
  }
  function pastSummary(past) {
    if (!past || !past.summary) return null;
    return { formula: past.formula, current: past.formula === FORMULA_ID, atMs: past.at, fromMs: past.from, toMs: past.to, laterFromMs: past.laterFrom, games: past.games, leagues: past.leagues, markets: past.summary };
  }

