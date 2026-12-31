/* PART of index.html. Inside , piece 9 of 11. */

  function legacyLive(e, k, eventKey) {
    if (!e || (e.state !== "CANARY" && e.state !== "CHAMPION")) return null;
    if (e.state === "CHAMPION") return { entry: e, arm: "CHAMPION", cfg: e.cfg, value: e.value };
    var arm = canaryArm(eventKey, e.canaryShare);
    if (arm === "CANARY") return { entry: e, arm: "CANARY", cfg: e.cfg, value: e.value };
    return e.previous != null ? { entry: e, arm: "CONTROL", cfg: k === "projection" ? e.previous : null, value: k === "threshold" || k === "thrmult" || k === "advanced" ? e.previous : null } : (k === "advanced" ? { entry: e, arm: "CONTROL", cfg: null, value: 0 } : null);
  }
  function livePromotionFor(registry, league, market, eventKey, kind) {
    if (!registry || !registry.entries) return null;
    var k = kind || "projection";
    var le = registry.entries[k + ":" + league + "|" + market], ae = registry.entries[k + ":ALL|" + market];
    if (registry.v !== REGISTRY_VERSION) return legacyLive(le, k, eventKey) || legacyLive(ae, k, eventKey);
    function live(x) { return x && (x.challenger || x.champion) ? x : null; }
    var e = live(le) || live(ae);
    if (!e) return null;
    function pack(arm, s) { return { entry: e, arm: arm, cfg: s.cfg || null, value: s.value != null ? Number(s.value) : null, version: s.version || null, fingerprint: s.fingerprint || null }; }
    if (e.challenger) {
      if (canaryArm(eventKey, e.canaryShare) === "CANARY") return pack("CANARY", e.challenger);
      var inc = e.champion || (e === le && ae && ae.champion ? ae.champion : null);
      if (inc) return pack("CONTROL", inc);
      if (k === "advanced") return { entry: e, arm: "CONTROL", cfg: null, value: 0, version: null, fingerprint: null };
      if (k === "thrmult") return { entry: e, arm: "CONTROL", cfg: null, value: 1, version: null, fingerprint: null };
      if (k === "threshold" && e.defaultValue != null) return { entry: e, arm: "CONTROL", cfg: null, value: Number(e.defaultValue), version: null, fingerprint: null };
      return null;
    }
    return pack("CHAMPION", e.champion);
  }

  function controlRepeatedTesting(experiments, prevTests, nowMs) {
    var tests = prevTests && typeof prevTests === "object" ? JSON.parse(JSON.stringify(prevTests)) : {};
    var tested = experiments.filter(function (e) { return e && e.test && isFinite(e.test.p); });
    var adj = holm(tested.map(function (e) { return e.test.p; }));
    tested.forEach(function (e, i) {
      var hk = e.hypothesisId, t = tests[hk] || { looks: 0, lastEvents: 0, history: [] };
      var newLook = !(t.looks > 0) || e.events >= t.lastEvents * (1 + LOOK_POLICY.minNewShare) || e.events - t.lastEvents >= LOOK_POLICY.minNewEvents;
      var k = newLook ? (t.looks || 0) + 1 : t.looks, a = spendAlpha(k);
      e.test.pRunHolm = round(adj[i], 6); e.test.runFamily = tested.length; e.test.look = k; e.test.alpha = round(a, 6); e.test.newLook = newLook;
      if (e.status === PROMOTION.VALIDATED) {
        if (!newLook) { e.status = PROMOTION.PROMISING; e.reasons.push("no new confirmatory look yet: last tested at " + t.lastEvents + " verified events; the next look needs 20% or " + LOOK_POLICY.minNewEvents + " more"); }
        else if (adj[i] > a) { e.status = PROMOTION.PROMISING; e.reasons.push("not significant after correcting for the " + tested.length + " tests in this run (Holm p=" + round(adj[i], 5) + ") and for repeated looks (look " + k + " may spend alpha " + round(a, 5) + ")"); }
      }
      if (newLook) {
        t.looks = k; t.lastEvents = e.events; t.lastLookMs = nowMs;
        t.history = (t.history || []).concat([{ atMs: nowMs, events: e.events, p: round(e.test.p, 6), pRunHolm: round(adj[i], 6), alpha: round(a, 6), status: e.status }]).slice(-12);
      }
      if (e.cutoff && e.events >= TIERS.validation && (!t.split || e.events >= 2 * t.split.events)) t.split = { frozenAt: nowMs, events: e.events, trainEndMs: e.cutoff.trainEndMs, validationEndMs: e.cutoff.validationEndMs };
      tests[hk] = t;
    });
    var keys = Object.keys(tests);
    if (keys.length > 3000) keys.sort(function (x, y) { return (tests[x].lastLookMs || 0) - (tests[y].lastLookMs || 0); }).slice(0, keys.length - 3000).forEach(function (x) { delete tests[x]; });
    return tests;
  }

