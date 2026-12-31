/* PART of index.html. Inside , piece 2 of 11. */
  var IDENTITY_PARTIAL = { event_identity_unverified: 1, competition_id_missing: 1 };
  function gateFailures(q) {
    if (q.status === STATUS.QUARANTINED || q.status === STATUS.UNREPAIRABLE) return [q.status.toLowerCase()];
    return (q.reasons || []).filter(function (x) { return IDENTITY_PARTIAL[x] === 1; });
  }
  var BUFFER_RELEASE_MS = Date.UTC(2026, 11, 19, 8, 17, 53);
  var BUFFER_MARKETS = { ft: 1, h1: 1, h2: 1, team_a: 1, team_b: 1, h1_team_a: 1, h1_team_b: 1, q1: 1, q2: 1, q3: 1, q4: 1, q1_team_a: 1, q1_team_b: 1 };
  function bufferOf(m, mk, capMs) {
    var f = m && m.features || {}, v = f.bbBufV ? String(f.bbBufV) : null, steps = num(f.bbBufSteps);
    if (!v) return { known: !(BUFFER_MARKETS[mk] === 1 && isMs(capMs) && capMs >= BUFFER_RELEASE_MS), moved: false };
    if (!(steps > 0)) return { known: true, moved: false, version: v };
    var ml = num(f.bbBufMidLine), me = num(f.bbBufMidEdge);
    if (ml === null || me === null) return { known: false, moved: true, version: v };
    return { known: true, moved: true, version: v, steps: steps, mainLine: ml, mainEdge: me, mainPick: f.bbBufMidPick ? String(f.bbBufMidPick) : null, atMs: num(f.bbBufAt) };
  }

  var RECON_OK = { "BB-L5-RECONSTRUCT-V4": 1 };
  function reconstructionUsable(b) {
    if (!b || b.reconstructed !== true) return true;
    var v = b.reconstructionVersion || (b.reconstruction && b.reconstruction.version) || "";
    return RECON_OK[v] === 1;
  }
  /* the points the simulation added to each team; it is kept with the two team markets of a game */
  function shiftOf(b) {
    var f = formOf(b), out = [null, null];
    if (f && Array.isArray(f.k)) return f.k;
    if (Array.isArray(b.simShift)) return b.simShift;
    (b.markets || []).forEach(function (m) {
      var i = ["team_a", "team_b"].indexOf(lower(m && m.marketKey)), sim = m && m.features && m.features.fullMarketSimulation, x = sim && sim.forecastErrorInput;
      if (i >= 0 && x) out[i] = x.calibrationApplied === true ? round(num(x.bias) || 0, 3) : 0;
    });
    return out[0] === null || out[1] === null ? null : out;
  }
  /* what one saved game gives to every market of it */
  function gameOf(b) {
    function lists(names) { for (var i = 0; i < names.length; i++) { var s = seriesOf(b, names[i]); if (s) return s; } return null; }
    return { form: formOf(b), shift: shiftOf(b), league: lower(b.league) || "unknown", capturedAtMs: num(b.capturedAtMs),
      series: { ft: lists(["ft", "winner", "handicap", "team_a", "team_b"]), h1: lists(["h1", "h1_team_a", "h1_team_b"]), h2: lists(["h2"]) } };
  }
  function flatten(batches, opts) {
    opts = opts || {};
    var latest = {}, games = new Map(), unnamed = 0, settled = {};
    (Array.isArray(batches) ? batches : []).forEach(function (b) {
      if (!b || !Array.isArray(b.markets)) return;
      if (!reconstructionUsable(b)) return;
      var ek = eventKeyOf(b); if (!ek) { unnamed++; return; }
      b.markets.forEach(function (m) {
        if (!m) return;
        var mk = lower(m.marketKey);
        var key = ek + "|" + mk;
        var cap = num(b.capturedAtMs) || 0, ev = num(b.eventDateMs);
        var pre = isMs(ev) && cap > 0 && cap < ev ? 1 : 0;
        var ser = b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series[mk] ? (b.omegaCtx.venue ? 2 : 1) : 0;
        var done = m.result && m.actualValue != null ? 1 : 0; /* of two equal copies the one with the result counts */
        if (resultOf(m) && num(m.actualValue) !== null && (!settled[key] || cap >= settled[key].cap)) settled[key] = { m: m, cap: cap };
        var cur = latest[key];
        if (!cur || pre > cur.pre || (pre === cur.pre && (ser > cur.ser || (ser === cur.ser && (cap > cur.cap || cap === cur.cap && done > cur.done))))) latest[key] = { b: b, m: m, cap: cap, pre: pre, ser: ser, done: done };
      });
    });
    var rows = [];
    Object.keys(latest).sort().forEach(function (key) {
      var b = latest[key].b, m = latest[key].m, mk = lower(m.marketKey), st = settled[key] && settled[key].m;
      if (st && st !== m && (!resultOf(m) || resultOf(m) === resultOf(st) && num(m.actualValue) === null) && sideOf(st) === sideOf(m) && num(st.line) === num(m.line)) m = Object.assign({}, m, { result: st.result, actualValue: st.actualValue, actualFrom: st.actualFrom || m.actualFrom });
      var q = classifyRecord(b, m);
      var series = seriesOf(b, mk);
      if (!games.has(b)) games.set(b, gameOf(b));
      var gf = gateFailures(q);
      var buf = bufferOf(m, mk, num(b.capturedAtMs)), act = actualOf(b, m).value;
