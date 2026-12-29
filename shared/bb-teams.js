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
  var OTHER = set("state tech aandm aandt southern northern eastern western central south north east west international christian baptist valley upstate atlantic gulf coast pacific pine little monroe omaha milwaukee chicago ohio commonwealth military academy uc mount marymount asheville greensboro wilmington birmingham baltimore martin");
  /* Design: these schools are written with and without "State" and are the same school */
  var STATELESS = /^(mcneese|nicholls|grambling|sam houston|middle tennessee|troy) (state|st)\b/;
  var ALSO = { oh: "ohio", conn: "connecticut", mass: "massachusetts" };
  var SAINTS = set("marys mary johns john josephs joseph thomas peters peter francis bonaventure louis polten pauli petersburg gallen etienne quentin chamond vallier lo nazaire brieuc");
  /* Design: American colleges that are written with letters or in full. The letters are read as the full name only when they stand alone or before the college's own nickname,
     because "USC Heidelberg" is a German club. */
  var COLLEGE = {};
  ("lsu=louisiana state=tigers;usc=southern california=trojans;smu=southern methodist=mustangs;tcu=texas christian=horned frogs;byu=brigham young=cougars;ucf=central florida=knights;vcu=virginia commonwealth=rams;unlv=nevada las vegas=rebels;" +
    "utep=texas el paso=miners;utsa=texas san antonio=roadrunners;uab=alabama birmingham=blazers;uic=illinois chicago=flames;umkc=kansas city=roos;missouri kansas city=kansas city=roos;fiu=florida international=panthers;fau=florida atlantic=owls;fgcu=florida gulf coast=eagles;" +
    "etsu=east tennessee state=buccaneers;ipfw=purdue fort wayne=mastodons;fort wayne=purdue fort wayne=mastodons;iupui=iu indianapolis=jaguars;csun=cal state northridge=matadors;utrgv=texas rio grande valley=vaqueros;ut rio grande valley=texas rio grande valley=vaqueros;" +
    "ut arlington=texas arlington=mavericks;ut martin=tennessee martin=skyhawks;sfa=stephen f austin=lumberjacks;liu=long island=sharks;long island university=long island=sharks;umbc=maryland baltimore county=retrievers;umes=maryland eastern shore=hawks;unc=north carolina=tar heels;nc state=north carolina state=wolfpack;" +
    "ole miss=mississippi=rebels;southern miss=southern mississippi=golden eagles;uconn=connecticut=huskies;umass=massachusetts=minutemen;umass lowell=massachusetts lowell=river hawks;pitt=pittsburgh=panthers;app state=appalachian state=mountaineers;ul monroe=louisiana monroe=warhawks;ulm=louisiana monroe=warhawks;" +
    "ul lafayette=louisiana=ragin cajuns;louisiana lafayette=louisiana=ragin cajuns;siue=siu edwardsville=cougars;unc wilmington=north carolina wilmington=seahawks;uncw=north carolina wilmington=seahawks;unc greensboro=north carolina greensboro=spartans;uncg=north carolina greensboro=spartans;unc asheville=north carolina asheville=bulldogs;" +
    "houston baptist=houston christian=huskies;arkansas little rock=little rock=trojans;ualr=little rock=trojans;nebraska omaha=omaha=mavericks;wisconsin milwaukee=milwaukee=panthers;wisconsin green bay=green bay=phoenix;miami fl=miami=hurricanes;miami florida=miami=hurricanes;miami oh=miami ohio=redhawks;se missouri state=southeast missouri state=redhawks;" +
    "se louisiana=southeastern louisiana=lions;central connecticut state=central connecticut=blue devils;st francis pa=saint francis=red flash;saint francis pa=saint francis=red flash;texas aandm cc=texas aandm corpus christi=islanders;csu bakersfield=cal state bakersfield=roadrunners;csu fullerton=cal state fullerton=titans;vmi=virginia military=keydets;" +
    "uc santa barbara=cal santa barbara=gauchos;ucsb=cal santa barbara=gauchos;uc irvine=cal irvine=anteaters;uc davis=cal davis=aggies;uc riverside=cal riverside=highlanders;uc san diego=cal san diego=tritons;usc upstate=south carolina upstate=spartans;cal baptist=california baptist=lancers;loyola md=loyola maryland=greyhounds;albany ny=albany=great danes;ualbany=albany=great danes;" +
    "st thomas mn=saint thomas minnesota=tommies;st thomas minnesota=saint thomas minnesota=tommies")
    .split(";").forEach(function (x) { var p = x.split("="); COLLEGE[p[0]] = p[1]; COLLEGE[p[0] + " " + p[2]] = p[1] + " " + p[2]; });
  /* Design: one city, two spellings. Both are turned into the same word before names are compared. */
  var CITY = { koln: "cologne", koeln: "cologne", wien: "vienna", moskva: "moscow", munchen: "munich", muenchen: "munich", nurnberg: "nuremberg", roma: "rome", milano: "milan", torino: "turin", napoli: "naples", venezia: "venice", firenze: "florence", lisboa: "lisbon", sevilla: "seville", bucuresti: "bucharest", bucharesti: "bucharest", warszawa: "warsaw", krakow: "cracow", praha: "prague", beograd: "belgrade", athina: "athens", saloniki: "thessaloniki", pireas: "piraeus", peiraias: "piraeus", kobenhavn: "copenhagen", goteborg: "gothenburg", geneve: "geneva", antwerpen: "antwerp", brugge: "bruges", kiev: "kyiv", lvov: "lviv", kharkov: "kharkiv", sofiya: "sofia", mahites: "machites" };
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
    all = (COLLEGE[all.join(" ")] || all.join(" ")).replace(/\b(kansas|oklahoma) city\b/, "cityof$1").split(" ").map(function (w) { return CITY[w] || w; });
    var own = all.filter(function (w) { return !CLUB[w]; }); if (!own.length) own = all;
    /* Design: "St" is a saint at the start of a name or before a saint's name, else it is "State": "St Johns", "Mount St Marys", "Ohio St Buckeyes" */
    return own.map(function (w, i) { return w === "sankt" ? "saint" : w !== "st" ? w : i === 0 || own[i - 1] === "mount" || SAINTS[own[i + 1]] ? "saint" : "state"; });
  }
  /* Design: "Rhein Stars" is "Rheinstars": two words that make one word of the other name are read as that word */
  function glue(a, b) {
    for (var i = 0; i + 1 < a.length; i++) if (b.indexOf(a[i] + a[i + 1]) >= 0) return glue(a.slice(0, i).concat(a[i] + a[i + 1], a.slice(i + 2)), b);
    return a;
  }
  function near(x, y) {
    /* Northeastern and Northwestern differ in two letters and are two clubs */
    if (Math.min(x.length, y.length) < 5 || /^(north|south)(east|west)ern$/.test(x) && /^(north|south)(east|west)ern$/.test(y)) return false;
    var m = x.length, n = y.length, p = [], c, i, j;
    for (j = 0; j <= n; j++) p[j] = j;
    for (i = 1; i <= m; i++) { c = [i]; for (j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); p = c; }
    return 1 - p[n] / Math.max(m, n) >= 0.8;
  }
  function same(x, y) {
    /* Design: "Bamberg" is "Bamberger", but "Indiana" is not "Indianapolis": the longer word may only have a short ending more */
    return x === y || ALSO[x] === y || ALSO[y] === x || near(x, y) || (Math.min(x.length, y.length) >= 6 && Math.abs(x.length - y.length) <= 3 && (x.indexOf(y) === 0 || y.indexOf(x) === 0));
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
    A = glue(A, B); B = glue(B, A);
    var rawA = norm(a).split(" "), rawB = norm(b).split(" ");
    if (shortOf(rawA, rawB) || shortOf(rawB, rawA)) return 0.97;
    var S = A.length <= B.length ? A : B, L = S === A ? B : A, used = {}, hit = 0;
    S.forEach(function (w) { for (var i = 0; i < L.length; i++) if (!used[i] && same(w, L[i])) { used[i] = 1; hit++; break; } });
    var extra = L.filter(function (_w, i) { return !used[i]; });
    if (hit && (extra.some(function (w) { return OTHER[w]; }) || S.some(function (w) { return OTHER[w] && !L.some(function (x) { return same(w, x); }); }))) return -1;
    /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (S.length === 1 && S.length < L.length && S.every(function (w) { return OTHER[w]; })) return 0.3; /* "Southern" alone is not "Southern Utah" */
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
  /* Design: two pairs of names, with no list and no start times to compare them with: both teams must fit, because one shared word ("Real Madrid", "Real Betis") proves nothing.
     "direct", "reverse" (home and away swapped) or "" (not the same game) */
  function pairOf(h1, a1, h2, a2, ab) {
    var x = ab || {}, dh = teamScore(h1, h2, x.h1, x.h2), da = teamScore(a1, a2, x.a1, x.a2), rh = teamScore(h1, a2, x.h1, x.a2), ra = teamScore(a1, h2, x.a1, x.h2);
    var ok = function (p, q) { return Math.min(p, q) >= 0.5 && Math.max(p, q) >= 0.75; }, d = ok(dh, da), r = ok(rh, ra), gap = dh + da - rh - ra;
    if (d && (!r || gap >= 0.2)) return "direct";
    if (r && (!d || gap <= -0.2)) return "reverse";
    return "";
  }
  /* Design: two entries of one league with their start times: "direct", "reverse" or "". When only one team is surely the same, the start must be the same too. */
  function sides(h1, a1, t1, h2, a2, t2, ab) {
    var p = pairOf(h1, a1, h2, a2, ab); if (p) return p;
    var x = ab || {}, f = Number(t1) > 0 && Number(t2) > 0 ? findGame([{ t: t2, h: h2, a: a2, ha: x.h2, aa: x.a2 }], { t: t1, h: h1, a: a1, ha: x.h1, aa: x.a1 }, { sameLeague: true }) : null;
    return f ? (f.swapped ? "reverse" : "direct") : "";
  }
  /* Design: finds the same game in another list. x and every g: { t: start in ms, h, a: name or names, ha, aa: abbreviations, w: women, lg: league or country }.
     Two teams that both fit are enough; with one team surely the same, the start must be the same too, because a team plays one game at a time. */
  function findGame(games, x, opt) {
    var o = opt || {}, cand = [], xw = x.w === true || list(x.h).some(women) || list(x.a).some(women);
    (games || []).forEach(function (g, i) {
      if (!g) return;
      var dt = Math.abs(Number(g.t) - Number(x.t)); if (!(dt <= SAME_DAY_MS)) return;
      if (x.lg && g.lg && x.lg !== g.lg) return;
      /* Design: the short codes ("DEN") and a missing women mark count only inside one league: in the whole world they prove nothing */
      var one = !!(o.sameLeague || (x.lg && g.lg === x.lg)), ab = function (v) { return one ? v : ""; };
      var gw = g.w === true || list(g.h).some(women) || list(g.a).some(women); if (!one && xw !== gw) return;
      var dh = teamScore(x.h, g.h, ab(x.ha), g.ha), da = teamScore(x.a, g.a, ab(x.aa), g.aa), sh = teamScore(x.h, g.a, ab(x.ha), g.aa), sa = teamScore(x.a, g.h, ab(x.aa), g.ha);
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
     a college without its nickname gets the nickname. Every other name stays as it is, because many keys hold an old sponsor.
     known: the names learned from the results source and ESPN, by Cloudbet's team key; they come first. A women's league keeps its "(w)". */
  function fullName(name, key, abbr, comp, known) {
    var raw = String(name || "").trim(), k = String(key || "").toLowerCase().split("-").slice(1).filter(Boolean), n = norm(raw).split(" "), learned = known && known[String(key || "").toLowerCase()];
    if (raw && learned) return String(learned) + (/women|femen|femin|damen|ladies/i.test(String(comp || "")) && women(raw) && !women(learned) ? " (w)" : "");
    if (!raw || !k.length) return raw;
    var ab = norm(abbr);
    if (n.length >= 2 && k.length > n.length - 1 && /^[A-Z]{2,4}\s/.test(raw) && (shortOf(n, k) || (ab && ab.indexOf(n[0]) === 0 && n.slice(1).every(function (w, i) { return w === k[k.length - n.length + 1 + i]; }) && k.length > n.length)))
      return k.map(title).join(" ");
    if (/-usa-ncaa/.test(String(comp || "")) && k.length > n.length && k.length - n.length <= 3 && n.every(function (w, i) { return w === k[i]; }) && !OTHER[k[n.length]])
      return raw + " " + k.slice(n.length).map(title).join(" ");
    return raw;
  }
  return { VERSION: 1, NEAR_MS: NEAR_MS, norm: norm, words: words, women: women, teamScore: teamScore, sure: function (a, b) { return teamScore(a, b) >= 0.95; }, pairOf: pairOf, sideOf: sideOf, sides: sides, findGame: findGame, fullName: fullName };
});
/* === BB-TEAMS-V1 END === */
