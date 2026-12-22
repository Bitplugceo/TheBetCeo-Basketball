/* === BB-TEAMS-V1 BEGIN === */
/* Design: One rule for the whole engine: which names mean the same team, and which entries are the same game.
   Cloudbet writes some teams short ("BKN Nets", "Kentucky"); ESPN, Sportradar and SportyBet write them in full. The app, the worker and the jobs all ask here. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(); else root.BBTeams = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var NEAR_MS = 90 * 60e3, SAME_DAY_MS = 8 * 3600e3;
  function set(s) { var o = {}; s.split(" ").forEach(function (w) { o[w] = 1; }); return o; }
  /* Design: words that only say "club" or "basketball" are left out before two names are compared */
  var CLUB = set("bc bk kk cb cd fc sc ac as ca ec sk ks mks hkk okk gkk club basket basketball basketbol basquet basquete basquetebol baloncesto pallacanestro baskets koszykowka kosarkaski the de del da do di la le el and university univ team sport sports sporting");
  /* Design: a word that makes another school or club out of the same place name: "Michigan" is not "Michigan State" */
  var OTHER = set("state tech aandm aandt southern northern eastern western central south north east west international christian baptist valley upstate atlantic gulf coast pacific pine monroe omaha milwaukee chicago oh ohio commonwealth academy uc");
  /* Design: these schools are written with and without "State" and are the same school */
  var STATELESS = /^(mcneese|nicholls|grambling|sam houston|middle tennessee|troy) (state|st)\b/;
  var ALSO = { cal: "uc", uc: "cal", miss: "mississippi", mississippi: "miss", conn: "connecticut", connecticut: "conn", umass: "massachusetts", massachusetts: "umass", uconn: "connecticut", app: "appalachian", appalachian: "app", se: "southeastern", southeastern: "se", ul: "louisiana", praha: "prague", prague: "praha", beograd: "belgrade", belgrade: "beograd" };
  var LETTER = { "ı": "i", "ø": "o", "ł": "l", "đ": "d", "ß": "ss", "æ": "ae", "œ": "oe", "þ": "th", "ð": "d" };
  function norm(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/[ıøłđßæœþð]/g, function (c) { return LETTER[c]; }).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\ba ?& ?m\b/g, "aandm").replace(/\ba ?& ?t\b/g, "aandt").replace(/&/g, " and ").replace(/['’`´.]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }
  function women(s) { return /\(w\)|\b(women|womens|femenin[oa]?|feminin[ea]?|ladies)\b/i.test(String(s || "")) || /\sw$/i.test(String(s || "")); }
  function youth(s) { var m = /\bu\s?-?(\d{2})\b/i.exec(String(s || "")); return m ? m[1] : ""; }
  function reserve(s) { return /\s(b|ii|2)$/i.test(norm(String(s || "").replace(/\(w\)/ig, " "))); }
  function words(s) {
    var all = norm(String(s || "").replace(/\(w\)/ig, " ")).replace(STATELESS, "$1").split(" ").filter(function (w) { return w && !/^u\d{2}$/.test(w); });
    var own = all.filter(function (w) { return !CLUB[w]; });
    return own.length ? own : all;
  }
  function near(x, y) {
    if (Math.min(x.length, y.length) < 5) return false;
    var m = x.length, n = y.length, p = [], c, i, j;
    for (j = 0; j <= n; j++) p[j] = j;
    for (i = 1; i <= m; i++) { c = [i]; for (j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); p = c; }
    return 1 - p[n] / Math.max(m, n) >= 0.8;
  }
  function same(x, y) {
    if (x === y || ALSO[x] === y || ALSO[y] === x) return true;
    if (x === "st" || y === "st") { var o = x === "st" ? y : x; return o === "saint" || o === "state" || o === "sankt"; }
    return near(x, y) || (Math.min(x.length, y.length) >= 6 && (x.indexOf(y) === 0 || y.indexOf(x) === 0));
  }
  /* Design: "BKN" stands for "Brooklyn Nets": the letters come in this order and the first letter is the same */
  function standsFor(ab, text) {
    if (!ab || ab[0] !== text[0]) return false;
    for (var i = 0, j = 0; i < ab.length; i++, j++) { j = text.indexOf(ab[i], j); if (j < 0) return false; }
    return true;
  }
  function shortOf(a, b) {
    if (a.length < 2 || b.length < 2 || !/^[a-z]{2,4}$/.test(a[0])) return false;
    var rest = a.slice(1), cut = b.length - rest.length;
    if (cut < 1 || !rest.every(function (w, i) { return w === b[cut + i]; })) return false;
    return a[0] !== b.slice(0, cut).join("") && standsFor(a[0], b.join(""));
  }
  /* Design: 1 = the same name, 0.97 = short form, 0.9 = one name holds the whole other name, lower = only partly alike, 0 = nothing in common,
     -1 = surely another club ("Michigan" and "Michigan State", a youth team and the first team) */
  function scoreOne(a, b) {
    if (!a || !b) return 0;
    if (youth(a) !== youth(b)) return -1;
    if (reserve(a) !== reserve(b)) return 0;
    var A = words(a), B = words(b);
    if (!A.length || !B.length) return 0;
    if (A.join("") === B.join("")) return 1;
    var rawA = norm(a).split(" "), rawB = norm(b).split(" ");
    if (shortOf(rawA, rawB) || shortOf(rawB, rawA)) return 0.97;
    var S = A.length <= B.length ? A : B, L = S === A ? B : A, used = {}, hit = 0;
    S.forEach(function (w) { for (var i = 0; i < L.length; i++) if (!used[i] && same(w, L[i])) { used[i] = 1; hit++; break; } });
    var extra = L.filter(function (_w, i) { return !used[i]; });
    if (hit && (extra.some(function (w) { return OTHER[w]; }) || S.some(function (w) { return OTHER[w] && !L.some(function (x) { return same(w, x); }); }))) return -1;
    if (hit === S.length) return S.length === L.length ? 0.95 : 0.9;
    var strong = S.filter(function (w) { return w.length >= 4 && !OTHER[w] && L.some(function (x) { return same(w, x); }); }).length;
    return strong ? Math.max(0.3, 0.75 * hit / S.length) : 0;
  }
  function list(v) { return (Array.isArray(v) ? v : [v]).filter(Boolean); }
  function teamScore(a, b, abA, abB) {
    var best = null, p = norm(abA), q = norm(abB);
    list(a).forEach(function (x) { list(b).forEach(function (y) { var s = scoreOne(x, y); best = best == null ? s : Math.max(best, s); }); });
    if (best < 0.85 && p && p.length >= 3 && p === q && !list(a).some(youth) && !list(b).some(youth)) best = 0.85;
    return best || 0;
  }
  /* Design: which side of a finished game is team A? "" when it is not clear. */
  function sideOf(teamA, teamB, home, away) {
    var p = pairOf(teamA, teamB, home, away);
    return p === "direct" ? "home" : p === "reverse" ? "away" : "";
  }
  /* Design: two pairs of names, with no list to compare them with: "direct", "reverse" (home and away swapped) or "" (not the same game) */
  function pairOf(h1, a1, h2, a2, ab) {
    var x = ab || {}, dh = teamScore(h1, h2, x.h1, x.h2), da = teamScore(a1, a2, x.a1, x.a2), rh = teamScore(h1, a2, x.h1, x.a2), ra = teamScore(a1, h2, x.a1, x.h2);
    var ok = function (p, q) { return Math.min(p, q) >= 0.5 ? Math.max(p, q) >= 0.75 : Math.min(p, q) >= 0.3 && Math.max(p, q) >= 0.9; }, d = ok(dh, da), r = ok(rh, ra), gap = dh + da - rh - ra;
    if (d && (!r || gap >= 0.2)) return "direct";
    if (r && (!d || gap <= -0.2)) return "reverse";
    return "";
  }
  /* Design: finds the same game in another list. x and every g: { t: start in ms, h, a: name or names, ha, aa: abbreviations, w: women, lg: league or country }.
     Two teams that both fit are enough; with one team surely the same, the start must be the same too, because a team plays one game at a time. */
  function findGame(games, x, opt) {
    var o = opt || {}, cand = [], xw = x.w === true || list(x.h).some(women) || list(x.a).some(women);
    (games || []).forEach(function (g, i) {
      if (!g) return;
      var dt = Math.abs(Number(g.t) - Number(x.t)); if (!(dt <= SAME_DAY_MS)) return;
      if (x.lg && g.lg && x.lg !== g.lg) return;
      var gw = g.w === true || list(g.h).some(women) || list(g.a).some(women); if (!o.anyGender && xw !== gw) return;
      var dh = teamScore(x.h, g.h, x.ha, g.ha), da = teamScore(x.a, g.a, x.aa, g.aa), sh = teamScore(x.h, g.a, x.ha, g.aa), sa = teamScore(x.a, g.h, x.aa, g.ha);
      var swap = sh + sa > dh + da + 0.2, p = swap ? sh : dh, q = swap ? sa : da;
      cand.push({ i: i, g: g, swapped: swap, home: p, away: q, dt: dt, score: p + q - dt / 36e6 });
    });
    cand.sort(function (p, q) { return q.score - p.score; });
    var c = cand[0], d = cand[1]; if (!c) return null;
    var lo = Math.min(c.home, c.away), hi = Math.max(c.home, c.away), sameLeague = !!(o.sameLeague || (x.lg && c.g.lg === x.lg));
    var both = lo >= 0.5 && hi >= 0.75 && (c.dt <= NEAR_MS || (lo >= 0.9 && sameLeague)), one = lo >= 0 && c.dt <= NEAR_MS && (hi >= 0.95 ? sameLeague || lo >= 0.3 : hi >= 0.9 && lo >= 0.3);
    if (!both && !one) return null;
    if (d && c.score - d.score < 0.25) return null;
    if (!both && cand.some(function (k) { return k !== c && k.dt <= NEAR_MS && Math.max(k.home, k.away) >= 0.9; })) return null;
    return { i: c.i, g: c.g, swapped: c.swapped, how: both ? "both" : "one", score: c.score, home: c.home, away: c.away };
  }
  function title(w) { return /^\d/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1); }
  /* Design: Cloudbet's own team key holds the full name ("c9ea-denver-nuggets"). A name that starts with the short form of the city gets the city back;
     a college without its nickname gets the nickname. Every other name stays as it is, because many keys hold an old sponsor. */
  function fullName(name, key, abbr, comp) {
    var raw = String(name || "").trim(), k = String(key || "").toLowerCase().split("-").slice(1).filter(Boolean), n = norm(raw).split(" ");
    if (!raw || !k.length) return raw;
    var ab = norm(abbr);
    if (n.length >= 2 && k.length > n.length - 1 && /^[A-Z]{2,4}\s/.test(raw) && (shortOf(n, k) || (ab && ab.indexOf(n[0]) === 0 && n.slice(1).every(function (w, i) { return w === k[k.length - n.length + 1 + i]; }) && k.length > n.length)))
      return k.map(title).join(" ");
    if (/-usa-ncaa/.test(String(comp || "")) && k.length > n.length && k.length - n.length <= 3 && n.every(function (w, i) { return w === k[i]; }) && !OTHER[k[n.length]])
      return raw + " " + k.slice(n.length).map(title).join(" ");
    return raw;
  }
  return { VERSION: 1, NEAR_MS: NEAR_MS, norm: norm, words: words, women: women, teamScore: teamScore, pairOf: pairOf, sideOf: sideOf, findGame: findGame, fullName: fullName };
});
/* === BB-TEAMS-V1 END === */
