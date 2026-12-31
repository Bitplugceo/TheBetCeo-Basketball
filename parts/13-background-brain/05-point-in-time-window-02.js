/* PART of index.html. Inside , piece 1 of 11. */
  function seedOf(text) {
    var h = 2166136261 >>> 0, s = String(text || "seed");
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function wilson(w, n, z) {
    if (!(n > 0)) return [0, 1];
    z = z || 1.96;
    var p = w / n, z2 = z * z;
    var c = (p + z2 / (2 * n)) / (1 + z2 / n);
    var h = (z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n))) / (1 + z2 / n);
    return [Math.max(0, c - h), Math.min(1, c + h)];
  }

  function shrink(localValue, n, parentValue, k) {
    k = k == null ? PRIOR_STRENGTH_EVENTS : k;
    if (!isFinite(localValue) || !(n > 0)) return parentValue;
    if (!isFinite(parentValue)) return localValue;
    return (n * localValue + k * parentValue) / (n + k);
  }

  function holm(pvals) {
    var idx = pvals.map(function (p, i) { return { p: isFinite(p) ? p : 1, i: i }; }).sort(function (a, b) { return a.p - b.p; });
    var m = idx.length, out = new Array(m), running = 0;
    for (var r = 0; r < m; r++) {
      var adj = Math.min(1, (m - r) * idx[r].p);
      running = Math.max(running, adj);
      out[idx[r].i] = running;
    }
    return out;
  }


  function binomLowerTail(w, n, p0) {
    if (!(n > 0)) return 1;
    var logC = 0, sum = 0;
    for (var k = 0; k <= w; k++) {
      if (k > 0) logC += Math.log(n - k + 1) - Math.log(k);
      sum += Math.exp(logC + k * Math.log(p0) + (n - k) * Math.log(1 - p0));
    }
    return Math.min(1, sum);
  }

  function normCdf(z) {
    var x = Math.abs(z) / Math.SQRT2, t1 = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t1 - 1.453152027) * t1) + 1.421413741) * t1 - 0.284496736) * t1 + 0.254829592) * t1 * Math.exp(-x * x);
    return z >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
  }

  /* the t curve with df degrees of freedom: chance of a value of t or less */
  function tCdf(t, df) {
    if (!isFinite(t) || !(df > 0)) return NaN;
    var lg = function (x) { var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953], y = x, s = 1.000000000190015, g = x + 5.5; g -= (x + 0.5) * Math.log(g); for (var j = 0; j < 6; j++) s += c[j] / ++y; return -g + Math.log(2.5066282746310005 * s / x); };
    var frac = function (x, a, b) { var tiny = 1e-300, c = 1, d = 1 - (a + b) * x / (a + 1); d = 1 / (Math.abs(d) < tiny ? tiny : d); var h = d; for (var m = 1; m <= 300; m++) { var u = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)); d = 1 + u * d; d = 1 / (Math.abs(d) < tiny ? tiny : d); c = 1 + u / c; if (Math.abs(c) < tiny) c = tiny; h *= d * c; u = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1)); d = 1 + u * d; d = 1 / (Math.abs(d) < tiny ? tiny : d); c = 1 + u / c; if (Math.abs(c) < tiny) c = tiny; var q = d * c; h *= q; if (Math.abs(q - 1) < 1e-12) break; } return h; };
    var a = df / 2, b = 0.5, x = df / (df + t * t), front = x > 0 && x < 1 ? Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x)) : 0;
    var tail = x <= 0 ? 0 : x >= 1 ? 1 : x < (a + 1) / (a + b + 2) ? front * frac(x, a, b) / a : 1 - front * frac(1 - x, b, a) / b;
    return t > 0 ? 1 - tail / 2 : tail / 2;
  }

  function pNotBetter(values) {
    var v = values.filter(function (x) { return isFinite(x); });
    if (v.length < 3) return 1;
    var s = sd(v);
    if (!(s > 0)) return 1;
    return tCdf(mean(v) / (s / Math.sqrt(v.length)), v.length - 1);
  }

