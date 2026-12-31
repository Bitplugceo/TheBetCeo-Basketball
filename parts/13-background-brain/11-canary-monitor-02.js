/* PART of index.html. Inside , piece 7 of 11. */

  var MONITOR_POLICY = Object.freeze({ harmAlpha: 0.05, minEvents: 20, minClusters: 5, canaryTargetEvents: 100, championTargetEvents: 300, epochDays: 90, clusterMs: 86400000,
    method: "always-valid one-sided normal-mixture confidence sequence; day-clustered + lag-1 Newey-West variance" });
  function mixtureRho(targetN, alpha) { var l = 2 * Math.log(1 / alpha); return targetN / (l + Math.log(1 + l)); }
  function asObs(list) {
    return (list || []).map(function (x, i) { return x && typeof x === "object" ? { v: num(x.v), t: num(x.t) } : { v: num(x), t: null, i: i }; }).filter(function (o) { return o.v !== null; });
  }
  function clusteredSigma2(obs, clusterMs) {
    var n = obs.length;
    if (n < 2) return NaN;
    var m = 0; obs.forEach(function (o) { m += o.v; }); m /= n;
    var iid = 0; obs.forEach(function (o) { iid += (o.v - m) * (o.v - m); }); iid /= (n - 1);
    var cl = {}, order = [];
    obs.forEach(function (o, i) {
      var k = o.t !== null && o.t > 0 ? Math.floor(o.t / clusterMs) : "i" + (o.i != null ? o.i : i);
      if (!(k in cl)) { cl[k] = 0; order.push(k); }
      cl[k] += o.v - m;
    });
    order.sort(function (a, b) { return typeof a === "number" && typeof b === "number" ? a - b : String(a) < String(b) ? -1 : 1; });
    var G = order.length;
    if (G < 2) return iid;
    var cr = 0, lag = 0;
    for (var g = 0; g < G; g++) { var e = cl[order[g]]; cr += e * e; if (g > 0) lag += e * cl[order[g - 1]]; }
    var adj = G / (G - 1);
    cr = cr / n * adj;
    var nw = (cr / adj + lag / n) * adj;
    return Math.max(iid, cr, nw);
  }
  function harmSequence(list, opts) {
    opts = opts || {};
    var P = MONITOR_POLICY, alpha = opts.alpha || P.harmAlpha, obs = asObs(list), n = obs.length;
    var out = { n: n, alpha: round(alpha, 6), harm: false };
    if (!n) return out;
    var m = 0; obs.forEach(function (o) { m += o.v; }); m /= n;
    var days = {}; obs.forEach(function (o, i) { days[o.t !== null && o.t > 0 ? Math.floor(o.t / P.clusterMs) : "i" + i] = 1; });
    var G = Object.keys(days).length;
    out.mean = round(m, 5); out.clusters = G;
    if (n < P.minEvents || G < Math.min(P.minClusters, P.minEvents)) { out.reason = "collecting (" + n + " games, " + G + " days)"; return out; }
    var s2 = clusteredSigma2(obs, P.clusterMs), s = Math.sqrt(s2), rho = mixtureRho(opts.targetN || P.canaryTargetEvents, alpha);
    var radius = s > 0 ? s * Math.sqrt((n + rho) * (Math.log(1 + n / rho) + 2 * Math.log(1 / alpha))) / n : 0;
    var lower = m - radius;
    out.sigma = round(s, 5); out.radius = round(radius, 5); out.lower = round(lower, 5);
    out.harm = s > 0 ? lower > 0 : m > 0 && n >= P.minEvents;
    return out;
  }

