/* =====================================================================
   BetCeo calculation code (pure calculations only: no debug, storage,
   screen/DOM, network or timer code). Loaded first by index.html.
   ===================================================================== */
var BBCALC = {};

const BB_WNBA_FAMILY = new Set(["wnba", "wnba_pre", "usa_wnba_commissioners_cup"]);

function bbStrictFinite(v) {
  if (typeof v === "number") return Number.isFinite(v);
  if (typeof v !== "string") return false;
  const text = v.trim();
  if (!text || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return false;
  return Number.isFinite(Number(text));
}

function cleanSeries(arr) { return Array.isArray(arr) ? arr.map((value, originalIndex) => ({ value, originalIndex })).filter(x => bbStrictFinite(x.value)).map(x => ({ value: Number(x.value), originalIndex: x.originalIndex })) : []; }

function _bbErfc(x) {  
  if (!Number.isFinite(x)) return NaN;
  if (x < 0) return 2 - _bbErfc(-x);
  if (x === 0) return 1;
  if (x > 27) return 0;
  if (x < 2) {
    var x2 = x * x, term = x, sum = x;
    for (var n = 1; n < 200; n++) { term *= 2 * x2 / (2 * n + 1); sum += term; if (term < sum * 1e-17) break; }
    return 1 - (2 / Math.sqrt(Math.PI)) * Math.exp(-x2) * sum;
  }
  var f = 0;  
  for (var k = 200; k >= 1; k--) f = (k / 2) / (x + f);
  return Math.exp(-x * x) / (Math.sqrt(Math.PI) * (x + f));
}

function _normalCdf(z) {  
  if (typeof z !== "number" || !Number.isFinite(z)) return NaN;
  if (z === 0) return 0.5;
  return z > 0 ? 1 - 0.5 * _bbErfc(z / Math.SQRT2) : 0.5 * _bbErfc(-z / Math.SQRT2);
}

const BB_TEAM_SCORING_CORRELATION = 0.36;

function bbUnsupportedSplitSettlementLine(line) {
  if (!bbStrictFinite(line)) return false;
  const x=Number(line), frac=Math.abs(x-Math.floor(x));
  return Math.abs(frac-0.25)<1e-9 || Math.abs(frac-0.75)<1e-9;
}

function bbResolveKnownPushProbability(candidate) {
  const c=candidate&&typeof candidate==="object"?candidate:{};
  const rawLine=c.displayLineUsed!=null?c.displayLineUsed:(c.lineAtPick!=null?c.lineAtPick:c.line);
  if (bbStrictFinite(rawLine) && bbUnsupportedSplitSettlementLine(rawLine)) return NaN;
  const explicit=c.pushProbability!=null?c.pushProbability:c.push;
  if (explicit!=null && explicit!=="") return bbStrictFinite(explicit) && Number(explicit)>=0 && Number(explicit)<1 ? Number(explicit) : NaN;
  const mk=String(c.marketKey||c.market||"").toLowerCase();
  if (mk==="winner") return 0;
  if (!bbStrictFinite(rawLine)) return NaN;
  const frac=Math.abs(Number(rawLine)-Math.floor(Number(rawLine)));
  return Math.abs(frac-0.5)<1e-9 ? 0 : NaN;
}

function bbConditionalWinProbability(winProbability, pushProbability) {
  if (!bbStrictFinite(winProbability) || Number(winProbability) < 0 || Number(winProbability) > 1) return NaN;
  const push = (pushProbability == null || pushProbability === "") ? NaN : (bbStrictFinite(pushProbability) ? Number(pushProbability) : NaN);
  if (!(push >= 0 && push < 1)) return NaN;
  return Math.min(1, Math.max(0, Number(winProbability) / (1 - push)));
}

function bbFitRowMeans(rows) {
  const byEvent = new Map();
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    if (!Array.isArray(row) || !bbStrictFinite(row[0]) || !bbStrictFinite(row[1]) || row[2] == null || String(row[2]).trim() === "") return;
    const id = String(row[2]).trim(), g = byEvent.get(id) || { x: 0, y: 0, n: 0 };
    g.x += Number(row[0]); g.y += Number(row[1]); g.n++; byEvent.set(id, g);
  });
  let sx = 0, sy = 0;
  byEvent.forEach((g) => { sx += g.x / g.n; sy += g.y / g.n; });
  const n = byEvent.size;
  return n ? { meanX: sx / n, meanY: sy / n, n } : null;
}

const BB_H2H_WINDOW = 5;

const BB_H2H_MIN_MEETINGS = 2;

const BB_H2H_SUPPORT_SHARE = 0.6;

var BB_710 = { recentWindow: 5, recentRequiredHits: null, h2hWindow: 5, h2hMinMeetings: 2, h2hRequiredHits: 3, h2hMinShare: 0.6, h2hVeto: true, recentGateEnabled: false };

function bb710H2HRequiredHits(validMeetingCount) {
  const n = Math.floor(Number(validMeetingCount));
  if (!Number.isFinite(n) || n < BB_710.h2hMinMeetings || n > BB_710.h2hWindow) return NaN;
  return Math.ceil(n / 2);
}

function bb710Value(v) {
  const raw = v && typeof v === "object" ? v.value : v;
  return bbStrictFinite(raw) ? Number(raw) : NaN;
}

function bb710Sum(x, y) {
  if (!Array.isArray(x) || !Array.isArray(y)) return [];
  const index = function (rows) {
    const map = new Map();
    rows.forEach(function (r) {
      if (!r || typeof r !== "object" || r.fixtureId == null || !String(r.fixtureId).trim()) return;
      const k = String(r.fixtureId), v = bb710Value(r);
      if (!Number.isFinite(v) || v < 0 || map.has(k)) return;
      map.set(k, r);
    });
    return map;
  };
  const mx = index(x), my = index(y), out = [];
  mx.forEach(function (a, id) {
    const b = my.get(id); if (!b) return;
    const av = bb710Value(a), bv = bb710Value(b);
    if (!Number.isFinite(av) || !Number.isFinite(bv) || av < 0 || bv < 0) return;
    const ta = Number(a.timestamp), tb = Number(b.timestamp);
    out.push({ fixtureId: id, timestamp: Number.isFinite(ta) && Number.isFinite(tb) ? Math.max(ta, tb) : (Number.isFinite(ta) ? ta : (Number.isFinite(tb) ? tb : 0)), value: av + bv });
  });
  out.sort(function (a, b) { return b.timestamp - a.timestamp; });
  return out;
}

function bb710MarginQualification(series, line, team, h2h) {
  const rows = Array.isArray(series) ? series : [];
  if (!h2h) {
    const values = rows.filter((v) => bbStrictFinite(v)).map(Number).slice(0,5);
    let support=0,pushes=0,against=0;
    values.forEach(function(m){const v=m+Number(line);if(v===0)pushes++;else if(team==="A"?v>0:v<0)support++;else against++;});
    return {status:values.length?"DIAGNOSTIC_ONLY":"UNAVAILABLE",used:values.length,requested:5,hits:null,requiredHits:null,
      vetoApplied:false,gateApplied:false,last5:{requested:5,used:values.length,status:values.length===5?"AVAILABLE":(values.length?"PARTIAL":"UNAVAILABLE"),support:support,against:against,pushes:pushes},
      reason:"RECENT_FORM_IS_INFORMATIONAL_ONLY"};
  }
  const margins = rows.map(function(r){return r&&typeof r==="object"?Number(r.m):Number(r);})
    .filter(function(m){return Number.isFinite(m);}).slice(0,5);
  const n=margins.length;
  if(n<BB_710.h2hMinMeetings)return {status:"SUPPORT_ONLY",eligible:rows.length,used:n,hits:null,requiredHits:null,pushes:null,decided:null,vetoApplied:false,reason:"FEWER_THAN_2_VALID_SAME_MARKET_MEETINGS_PREDICT_NORMALLY"};
  let hits=0,pushes=0;
  margins.forEach(function(m){const v=m+Number(line);if(v===0)pushes++;else if(team==="A"?v>0:v<0)hits++;});
  const decided=n-pushes;
  if(!decided)return {status:"SUPPORT_ONLY",eligible:rows.length,used:n,hits:0,requiredHits:null,pushes:n,decided:0,vetoApplied:false,reason:"ALL_H2H_RESULTS_ARE_PUSHES"};
  const requiredHits=bb710H2HRequiredHits(n);
  return {status:hits>=requiredHits?"PASS":"FAIL",eligible:rows.length,used:n,hits:hits,requiredHits:requiredHits,pushes:pushes,decided:decided,supportShare:hits/n,vetoApplied:true,reason:"VERIFIED_SAME_MARKET_MEETINGS_"+n};
}

function bbPerVal(rec, isHome, period, regulationPeriods) {
  if (period === "ft") {
    var ft = Number(isHome ? rec.hr : rec.ar);
    return Number.isSafeInteger(ft) && ft >= 0 ? ft : NaN;
  }
  var p = isHome ? rec.hp : rec.ap; if (!p) return NaN;
  var g = function (i) { return p[i] == null ? NaN : Number(p[i]); };
  var reg = Number(isHome ? rec.hr : rec.ar);
  if (!Number.isSafeInteger(reg) || reg < 0) return NaN;
  if (/^q[1-4]$/.test(String(period || ""))) {
    if (regulationPeriods !== 4) return NaN;
    var qIndex = Number(String(period).slice(1)) - 1;
    var qValues = [g(0), g(1), g(2), g(3)];
    if (!qValues.every(function (x) { return Number.isSafeInteger(x) && x >= 0; })) return NaN;
    if (Math.abs(qValues.reduce(function (a, b) { return a + b; }, 0) - reg) >= 0.5) return NaN;
    return qValues[qIndex];
  }
  if (period === "h1") {
    var p1 = g(0), p2 = g(1);
    if (!Number.isSafeInteger(p1) || !Number.isSafeInteger(p2) || p1 < 0 || p2 < 0) return NaN;
    if (Math.abs(p1 + p2 - reg) < 0.5) return p1;
    var p3 = g(2), p4 = g(3);
    if (Number.isSafeInteger(p3) && Number.isSafeInteger(p4) && p3 >= 0 && p4 >= 0 && Math.abs(p1 + p2 + p3 + p4 - reg) < 0.5) return p1 + p2;
    return NaN;
  }
  if (period === "h2") {
    if (regulationPeriods === 2) {
      var h1 = g(0), h2 = g(1);
      return Number.isSafeInteger(h1) && Number.isSafeInteger(h2) && h1 >= 0 && h2 >= 0 && Math.abs(h1 + h2 - reg) < 0.5 ? h2 : NaN;
    }
    if (regulationPeriods === 4) {
      var q1 = g(0), q2 = g(1), q3 = g(2), q4 = g(3);
      return [q1, q2, q3, q4].every(function (x) { return Number.isSafeInteger(x) && x >= 0; }) && Math.abs(q1 + q2 + q3 + q4 - reg) < 0.5 ? q3 + q4 : NaN;
    }
    return NaN;
  }
  return NaN;
}

function bbOpponentPreviousSeasonKey(context, seasonKey) {
  if (!context || !context.seasonRecords || !seasonKey) return null;
  var ut = String(seasonKey).split("|")[0], cur = context.seasonRecords[seasonKey] || [];
  var curT = cur.length ? Math.min.apply(null, cur.map(function (r) { return Number(r.t) || Infinity; })) : Infinity;
  var best = null, bestT = -Infinity;
  Object.keys(context.seasonRecords).forEach(function (key) {
    if (key === seasonKey || String(key).split("|")[0] !== ut) return;
    var rows = context.seasonRecords[key] || [];
    var maxT = rows.length ? Math.max.apply(null, rows.map(function (r) { return Number(r.t) || -Infinity; })) : -Infinity;
    if (maxT < curT && maxT > bestT) { bestT = maxT; best = key; }
  });
  return best;
}

function bbOpponentAdjustedPeriodValue(context, rec, teamId, period, metric, rawValue) {
  var raw = Number(rawValue);
  var base = { value: Number.isFinite(raw) && raw >= 0 ? raw : NaN, raw: raw, applied: false,
    reason: "raw_fallback", opponentGames: 0, leagueTeamGames: 0, adjustment: 0 };
  if (!Number.isFinite(raw) || raw < 0 || !context || context.ok !== true || !rec || !context.includedRecords || !context.includedRecords.has(rec)) return base;
  var market = context.markets && context.markets[period];
  if (!market) { base.reason = "period_context_unavailable"; return base; }
  var fixtureId = String(rec.fixtureId || rec.id || "");
  var row = market.recordRows && market.recordRows[fixtureId];
  if (!row || row.rec !== rec) { base.reason = "fixture_not_in_period_context"; return base; }
  var bucket = market.bySeason && market.bySeason[row.seasonKey];
  if (!bucket) { base.reason = "season_period_context_unavailable"; return base; }
  var id = String(teamId || ""), isHome = row.hKey === id, isAway = row.aKey === id;
  if (!isHome && !isAway) { base.reason = "team_identity_mismatch"; return base; }
  var teamScored = isHome ? row.homeScored : row.awayScored;
  var teamAllowed = isHome ? row.homeAllowed : row.awayAllowed;
  if (Math.abs(raw - (metric === "allowed" ? teamAllowed : teamScored)) > 0.51) { base.reason = "raw_value_does_not_match_verified_fixture"; return base; }
  var opponentId = isHome ? row.aKey : row.hKey;
  var opponent = bucket.byTeam[opponentId];
  if (!opponent) { base.reason = "opponent_history_unavailable"; return base; }
  var isScoredMetric = metric !== "allowed";
  var opponentTarget = isScoredMetric ? teamScored : teamAllowed;
  var opponentSum = (isScoredMetric ? opponent.allowedSum : opponent.scoredSum) - opponentTarget;
  var opponentGames = Number(opponent.n) - 1;
  var leagueTargetPair = teamScored + teamAllowed;
  var currentLeagueSum = (isScoredMetric ? bucket.leagueAllowedSum : bucket.leagueScoredSum) - leagueTargetPair;
  var currentLeagueN = Number(bucket.leagueN) - 2;
  var leagueReference = currentLeagueN > 0 ? currentLeagueSum / currentLeagueN : NaN;
  var leagueTeamGames = Math.max(0, currentLeagueN), previousSeasonKey = null, previousSeasonGames = 0;
  var cfg = (typeof BB_TEAM_CONTEXT_CONFIG !== "undefined" && BB_TEAM_CONTEXT_CONFIG && BB_TEAM_CONTEXT_CONFIG.oppAdj) || {};
  var minOppGames = Math.max(3, Number(cfg.minOppGames) || 3);
  var minLeagueTeamGames = Math.max(20, Number(cfg.minLeagueTeamGames) || 20);
  if (currentLeagueN < 2 * minLeagueTeamGames) {
    previousSeasonKey = bbOpponentPreviousSeasonKey(context, row.seasonKey);
    var previousBucket = previousSeasonKey && market.bySeason[previousSeasonKey];
    if (previousBucket && previousBucket.leagueN > 0) {
      var previousSum = isScoredMetric ? previousBucket.leagueAllowedSum : previousBucket.leagueScoredSum;
      var previousAvg = previousSum / previousBucket.leagueN;
      if (Number.isFinite(previousAvg)) {
        var currentWeight = currentLeagueN / (currentLeagueN + 2 * minLeagueTeamGames);
        leagueReference = currentLeagueN > 0 ? currentWeight * leagueReference + (1 - currentWeight) * previousAvg : previousAvg;
        previousSeasonGames = previousBucket.leagueN;
        leagueTeamGames += previousSeasonGames;
      }
    }
  }
  base.opponentGames = Math.max(0, opponentGames);
  base.leagueTeamGames = Math.max(0, leagueTeamGames);
  base.previousSeasonKey = previousSeasonKey;
  base.previousSeasonTeamObservations = previousSeasonGames;
  if (opponentGames < minOppGames || leagueTeamGames < minLeagueTeamGames) { base.reason = "minimum_sample_not_met"; return base; }
  var opponentReference = opponentSum / opponentGames;
  if (!Number.isFinite(opponentReference) || !Number.isFinite(leagueReference)) { base.reason = "reference_average_unavailable"; return base; }
  var isQuarter = /^q[1-4]$/.test(period);
  var factor = Number(cfg.factor) > 0 ? Number(cfg.factor) : 0.7;
  var cap = isQuarter ? Math.min(3, Number(cfg.cap) > 0 ? Number(cfg.cap) / 2 : 3) : (Number(cfg.cap) > 0 ? Number(cfg.cap) : 6);
  var adjustment = factor * (leagueReference - opponentReference);
  adjustment = Math.max(-cap, Math.min(cap, adjustment));
  var adjusted = Math.max(0, raw + adjustment);
  base.value = adjusted; base.adjustment = adjusted - raw; base.applied = true;
  base.reason = "opponent_adjusted"; base.opponentReference = opponentReference; base.leagueReference = leagueReference;
  return base;
}

function bbTeamSeasonAvg(idx, seasonKey, teamId, period, beforeTs, excludeRec) {
  var list = idx.bySeason[seasonKey] || [], sc = 0, al = 0, n = 0;
  list.forEach(function (r) {
    if (Number.isFinite(beforeTs) && (!(Number(r.t) > 0) || Number(r.t) >= beforeTs)) return;
    if (excludeRec && r === excludeRec) return;  
    var home = r.h === String(teamId), away = r.a === String(teamId); if (!home && !away) return;
    var v = bbPerVal(r, home, period), o = bbPerVal(r, !home, period); if (!Number.isFinite(v) || !Number.isFinite(o)) return;
    sc += v; al += o; n++;
  });
  return n ? { scored: sc / n, allowed: al / n, n: n } : { scored: NaN, allowed: NaN, n: 0 };
}

function bbLeagueSeasonAvg(idx, seasonKey, period, beforeTs, excludeRec) {
  var list = idx.bySeason[seasonKey] || [], sum = 0, n = 0;
  list.forEach(function (r) {
    if (Number.isFinite(beforeTs) && (!(Number(r.t) > 0) || Number(r.t) >= beforeTs)) return;
    if (excludeRec && r === excludeRec) return;
    var a = bbPerVal(r, true, period), b = bbPerVal(r, false, period);
    if (Number.isFinite(a) && Number.isFinite(b)) { sum += a + b; n += 2; }
  });
  return n ? { perTeam: sum / n, n: n } : { perTeam: NaN, n: 0 };
}

var BB_TEAM_CONTEXT_CONFIG = {
  oppAdj: { factor: 0.7, cap: 6, minOppGames: 3, minLeagueTeamGames: 20 },
  earlySeason: { blendBelow: 8, prior: 8, firstRounds: 5 }
};

function bbH2HBlend(proj, avgH2H, hw, period, side) {
  if (!Number.isFinite(proj) || !Number.isFinite(avgH2H) || !Number.isFinite(hw) || hw <= 0) return proj;
  const dev = Number(avgH2H) - Number(proj);
  return proj + hw * dev;
}

var BB_SPORTY_ALIASES = { "se": "south east", "utd": "united", "st": "saint", "intl": "international", "munich": "munchen", "muenchen": "munchen", "cologne": "koln", "koeln": "koln", "belgrade": "beograd", "nuremberg": "nurnberg", "turin": "torino", "milan": "milano", "athens": "athina", "moscow": "moskva" };

var BB_SPORTY_PHRASES = [
  ["niners chemnitz", "chemnitz"], ["bv chemnitz 99", "chemnitz"], ["chemnitz 99", "chemnitz"],
  ["south east melbourne phoenix", "semelbourne phoenix"], ["s e melbourne phoenix", "semelbourne phoenix"], ["melbourne phoenix", "semelbourne phoenix"],
  ["new zealand breakers", "nz breakers"], ["ratiopharm ulm", "ulm"], ["bahcesehir college istanbul", "bahcesehir koleji"], ["bahcesehir college", "bahcesehir koleji"], ["bahcesehir kolej", "bahcesehir koleji"], ["bahcesehir koleji istanbul", "bahcesehir koleji"], ["mhp riesen ludwigsburg", "ludwigsburg"], ["telekom baskets bonn", "bonn"],
  ["real madrid baloncesto", "real madrid"], ["olympiacos piraeus", "olympiacos"], ["panathinaikos athina", "panathinaikos"],
  ["crvena zvezda", "zvezda"], ["red star", "zvezda"], ["partizan mozzart bet", "partizan"], ["maccabi playtika tel aviv", "maccabi tel aviv"],
  ["michigan wolverines", "michigan"], ["kansas jayhawks", "kansas"], ["valencia basket", "valencia"],
  ["bayern munich", "bayern"], ["bayern munchen", "bayern"], ["olympiacos piraeus", "olympiacos"], ["fenerbahce beko", "fenerbahce"],
  ["la lakers", "los angeles lakers"]
];

function bbNormTeam(s) {
  s = String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9 ]+/g, " ");
  var stop = { bc: 1, fc: 1, kk: 1, bk: 1, cb: 1, sk: 1, ac: 1, bv: 1, sc: 1, sv: 1, tsv: 1, cd: 1, bbc: 1, pbc: 1, ud: 1, basket: 1, baskets: 1, basketball: 1, club: 1, the: 1, de: 1, team: 1 };
  s = " " + s.split(/\s+/).filter(Boolean).map(function (w) { return BB_SPORTY_ALIASES[w] || w; }).join(" ") + " ";
  BB_SPORTY_PHRASES.forEach(function (ph) { s = s.split(" " + ph[0] + " ").join(" " + ph[1] + " "); });
  return s.split(" ").filter(function (w) { return w && !stop[w]; });
}

function bbNameScore(a, b) {
  var A = bbNormTeam(a), B = bbNormTeam(b); if (!A.length || !B.length) return 0;
  var hit = 0; A.forEach(function (w) { if (B.some(function (x) { return x === w || (w.length >= 4 && x.length >= 4 && (x.indexOf(w) === 0 || w.indexOf(x) === 0)); })) hit++; });
  return hit >= 2 ? hit / Math.min(A.length, B.length) : hit / Math.max(A.length, B.length);
}

var BB_SPORTY_SPONSOR = { jungkwanjang: 0, kgc: 1, sono: 1, skygunners: 0, hyundai: 0, mobis: 0, playtika: 1, mozzart: 1, bet: 1, meridianbet: 1, soccerbet: 1, efes: 0, anadolu: 1, unicaja: 0, ratiopharm: 1, telekom: 1, mhp: 1, emporio: 1, armani: 1, ea7: 1, olimpia: 0, virtus: 0, segafredo: 1, umana: 1, reyer: 0, openjobmetis: 1, bertram: 1, derthona: 0, germani: 1, unahotels: 1, dolomiti: 1, energia: 1, nutribullet: 1, banco: 1, sardegna: 1, givova: 1, estra: 1, vanoli: 1, baxi: 1, surne: 1, morabanc: 1, coviran: 1, hiopos: 1, dreamland: 1, gran: 0, canaria: 0, bilbao: 0, joventut: 0, zunder: 1, recoletas: 1, leyma: 1, monbus: 1, rio: 1, breogan: 0 };

function bbSportyDice(a, b) {
  if (!a || !b) return 0; if (a === b) return 1; if (a.length < 2 || b.length < 2) return 0;
  var m = {}, i, n = 0; for (i = 0; i < a.length - 1; i++) { var g = a.substr(i, 2); m[g] = (m[g] || 0) + 1; }
  for (i = 0; i < b.length - 1; i++) { var h = b.substr(i, 2); if (m[h] > 0) { m[h]--; n++; } }
  return (2 * n) / (a.length + b.length - 2);
}

function bbSportyCover(A, compactB, Btoks) { 
  var tot = 0, hit = 0, ok = {}, p = 0;
  (Btoks || []).forEach(function (w) { ok[p] = 1; p += w.length; });
  A.forEach(function (w) {
    if (w.length < 3 || BB_SPORTY_SPONSOR[w] === 1) return; tot += w.length;
    var i = compactB.indexOf(w);
    while (i >= 0 && !ok[i]) i = compactB.indexOf(w, i + 1);
    if (i >= 0) { hit += w.length; ok[i + w.length] = 1; }
  });
  return tot ? hit / tot : 0;
}

function bbSportyNameScore2(a, b) {
  var A = bbNormTeam(a), B = bbNormTeam(b); if (!A.length || !B.length) return 0;
  var cA = A.join(""), cB = B.join("");
  var tok = bbNameScore(a, b);
  var cov = Math.max(bbSportyCover(A, cB, B), bbSportyCover(B, cA, A));
  var dice = bbSportyDice(cA, cB);
  var city = (A[0] && B[0] && A[0].length >= 4 && (A[0] === B[0] || cB.indexOf(A[0]) === 0 || cA.indexOf(B[0]) === 0)) ? 0.15 : 0;
  return Math.min(1, Math.max(tok, cov * 0.95, dice) + (Math.max(tok, cov, dice) < 1 ? city : 0));
}

function bbStrictTeamNameMatch(a, b) {
  var A = bbNormTeam(a), B = bbNormTeam(b);
  if (!A.length || !B.length) return false;
  var qual = /^(women|womens|woman|w|fem|femenino|feminin|feminine|ladies|u1[0-9]|u2[0-3]|ii|iii|b|castilla|filial|reserve|reserves|youth|junior|juniors|academy)$/;
  var qA = A.filter(function (w) { return qual.test(w); }).sort().join(","), qB = B.filter(function (w) { return qual.test(w); }).sort().join(",");
  if (qA !== qB) return false;
  if (A.join("") === B.join("")) return true;
  if (bbSportyNameScore2(a, b) < 0.85) return false;
  var keep = function (w) { return BB_SPORTY_SPONSOR[w] !== 1; };
  var restA = A.slice(1).filter(keep), restB = B.slice(1).filter(keep);
  if (A[0] === B[0] && ((restA.length === 0) !== (restB.length === 0))) return false;
  if (A[0] === B[0] && restA.length && restB.length) {
    var sub = function (x, y) { return x.every(function (w) { return y.indexOf(w) >= 0; }); };
    if (!sub(restA, restB) && !sub(restB, restA)) return false;
  }
  return true;
}

function bbSportyOutcomePrices(m) {
  var out = { over: null, under: null, ambiguous: false, reason: null };
  try {
    if (!m || m.status == null || Number(m.status) !== 0) return out;
    var arr = m.outcomes || m.outcomeList || m.selections;
    if (!Array.isArray(arr)) return out;
    var candidates = { over: [], under: [] }, seen = { over: 0, under: 0 };
    arr.forEach(function (o) {
      if (!o || typeof o !== "object" || o.isActive === 0 || o.isActive === false || o.active === 0 || o.active === false || (o.status != null && Number(o.status) !== 0)) return;
      var explicitActive = (o.status != null && Number(o.status) === 0) || o.isActive === true || o.isActive === 1 || o.active === true || o.active === 1;
      if (!explicitActive) return;
      var label = String(o.desc || o.description || o.name || o.label || "").toLowerCase(), id = String(o.id == null ? "" : o.id);
      var side = /\bover\b/.test(label) ? "over" : /\bunder\b/.test(label) ? "under" : (id === "12" ? "over" : id === "13" ? "under" : "");
      if (side) seen[side]++;
      var raw = o.odds != null ? o.odds : (o.odd != null ? o.odd : (o.price != null ? o.price : o.decimalOdds));
      var v = bbStrictFinite(raw) ? Number(raw) : NaN;
      if (side && Number.isFinite(v) && v > 1 && v < 100) candidates[side].push(v);
    });
    ["over","under"].forEach(function(side){
      if (seen[side] > 1) { out.ambiguous = true; out.reason = "duplicate_active_"+side+"_outcomes"; }
      else if (candidates[side].length === 1) out[side] = candidates[side][0];
    });
    if (out.ambiguous) { out.over = null; out.under = null; }
  } catch (_e) { out.over = null; out.under = null; out.ambiguous = true; out.reason = "outcome_parse_error"; }
  return out;
}

function bbSportyOutcomeIds(m) {
  var out = { over: null, under: null }, seen = { over: 0, under: 0 };
  try {
    var arr = m && (m.outcomes || m.outcomeList || m.selections);
    if (!Array.isArray(arr)) return out;
    arr.forEach(function (o) {
      if (!o || typeof o !== "object" || o.id == null || o.isActive === 0 || o.isActive === false || o.active === 0 || o.active === false || (o.status != null && Number(o.status) !== 0)) return;
      var explicitActive = (o.status != null && Number(o.status) === 0) || o.isActive === true || o.isActive === 1 || o.active === true || o.active === 1;
      if (!explicitActive) return;
      var label = String(o.desc || o.description || o.name || o.label || "").toLowerCase(), id = String(o.id);
      var side = /\bover\b/.test(label) ? "over" : /\bunder\b/.test(label) ? "under" : (id === "12" ? "over" : id === "13" ? "under" : "");
      if (!side) return;
      seen[side]++;
      out[side] = id;
    });
    if (seen.over > 1) out.over = null;
    if (seen.under > 1) out.under = null;
  } catch (_e) {}
  return out;
}

function bbSportyOutcomeSide(o, home, away) {
  var label = String(o && (o.desc || o.description || o.name || o.label) || "").toLowerCase(), id = String(o && o.id != null ? o.id : "");
  var hw = /\bhome\b|\bhost\b/.test(label), aw = /\baway\b|\bvisitor\b|\bguest\b/.test(label);
  if (hw && !aw) return "home";
  if (aw && !hw) return "away";
  var nh = bbSportyNameIn(label, home), na = bbSportyNameIn(label, away);
  if (nh && !na) return "home";
  if (na && !nh) return "away";
  if (id === "1714" || id === "4") return "home";
  if (id === "1715" || id === "5") return "away";
  return "";
}

function bbSportySidePrices(m, home, away) {
  var out = { home: null, away: null, hid: null, aid: null }, seen = { home: 0, away: 0 };
  try {
    if (!m || m.status == null || Number(m.status) !== 0) return out;
    var arr = m.outcomes || m.outcomeList || m.selections;
    if (!Array.isArray(arr)) return out;
    arr.forEach(function (o) {
      if (!o || typeof o !== "object" || o.id == null || o.isActive === 0 || o.isActive === false || o.active === 0 || o.active === false || (o.status != null && Number(o.status) !== 0)) return;
      var explicitActive = (o.status != null && Number(o.status) === 0) || o.isActive === true || o.isActive === 1 || o.active === true || o.active === 1;
      if (!explicitActive) return;
      var side = bbSportyOutcomeSide(o, home, away); if (!side) return;
      var raw = o.odds != null ? o.odds : (o.odd != null ? o.odd : (o.price != null ? o.price : o.decimalOdds));
      var v = bbStrictFinite(raw) ? Number(raw) : NaN;
      if (!(Number.isFinite(v) && v > 1 && v < 100)) return;
      seen[side]++; out[side] = v; out[side === "home" ? "hid" : "aid"] = String(o.id);
    });
    if (seen.home !== 1) { out.home = null; out.hid = null; }  
    if (seen.away !== 1) { out.away = null; out.aid = null; }
  } catch (_e) {}
  return out;
}

function bbSportyPickLine(markets, id, wantLine, anchor) {
  var list = (markets || []).filter(function (m) {
    return String(m.id) === String(id) &&
      m.status != null && Number(m.status) === 0 &&
      /total=-?[\d.]+/.test(String(m.specifier || ""));
  }).map(function (m) {
    var mt = /total=(-?[\d.]+)/.exec(String(m.specifier || ""));
    return mt ? { line: Number(mt[1]), specifier: String(m.specifier || ""), m: m } : null;
  }).filter(function (x) { return !!x && Number.isFinite(x.line); });
  if (!list.length) return null;
  if (Number.isFinite(wantLine)) {
    list = list.filter(function (x) { return x.line === wantLine; });
    if (list.length !== 1) return null;  
  } else {
    var _priced = list.filter(function (x) {
      var pr = bbSportyOutcomePrices(x.m);
      return Number.isFinite(pr.over) && pr.over > 1 && Number.isFinite(pr.under) && pr.under > 1;
    });
    if (_priced.length) list = _priced;
    else {
      var _uniqueLines = Array.from(new Set(list.map(function (x) { return x.line; })));
      if (_uniqueLines.length !== 1 || list.length !== 1) return null;
    }
    list.sort(function (a, b) { return a.line - b.line || a.specifier.localeCompare(b.specifier); });
    if (Number.isFinite(anchor) && anchor > 0 && list.length > 1) {  
      var _best = list[0]; list.forEach(function (x) { if (Math.abs(x.line - anchor) < Math.abs(_best.line - anchor)) _best = x; }); list = [_best];
    } else if (list.length > 1) {
      var _bb = null, _bd = Infinity;
      list.forEach(function (x) {
        var pr = bbSportyOutcomePrices(x.m);
        if (!Number.isFinite(pr.over) || !Number.isFinite(pr.under) || !(pr.over > 1) || !(pr.under > 1)) return;
        var d = Math.abs(Math.log(pr.over / pr.under));
        if (d < _bd - 1e-12 || (Math.abs(d - _bd) < 1e-12 && (!(_bb) || x.line < _bb.line))) { _bd = d; _bb = x; }
      });
      if (_bb) list = [_bb];
      else return null;  
    }
  }
  var _pr = bbSportyOutcomePrices(list[0].m);  
  return { line: list[0].line, specifier: list[0].specifier, over: _pr.over, under: _pr.under, mid: String(list[0].m._rid != null ? list[0].m._rid : list[0].m.id), oids: bbSportyOutcomeIds(list[0].m) };  
}

function bbSportyNameIn(d, name) {
  var n = String(name || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (n.length < 3) return false;
  var esc = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(^|[^a-z0-9])" + esc + "([^a-z0-9]|$)").test(String(d || "").toLowerCase());
}

function bbSportyIsExplicitFtHandicapLabel(value) {
  var d = String(value || "").toLowerCase().replace(/[–—]/g, "-").replace(/[_/]+/g, " ").replace(/\s+/g, " ").trim();
  if (!d || /\b(team|player|first|second|half|quarter|period|1h|2h|q[1-4])\b/.test(d)) return false;
  return /\b(handicap|spread)\b/.test(d) && !/\b(?:set|map|inning)\b/.test(d);
}

function bbSportyParseHandicapSpecifier(specifier) {
  const raw = String(specifier == null ? "" : specifier);
  if (!raw.trim()) return { ok:false, line:NaN, key:"", original:raw, reason:"missing_specifier" };
  const parts = raw.split(/[|&;,\s]+/).filter(Boolean);
  const aliases = new Set(["hcp", "handicap", "spread"]);
  const found = [];
  let malformed = false;
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq < 0) {
      const bare = part.toLowerCase();
      if (aliases.has(bare)) malformed = true;
      continue;
    }
    const key = part.slice(0, eq).trim().toLowerCase();
    if (!aliases.has(key)) continue;
    const valueText = part.slice(eq + 1).trim();
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(valueText)) { malformed = true; continue; }
    const line = Number(valueText);
    if (!Number.isFinite(line) || Math.abs(line) > 50) { malformed = true; continue; }
    found.push({ key, line });
  }
  if (malformed) return { ok:false, line:NaN, key:"", original:raw, reason:"malformed_or_out_of_range_handicap_value" };
  if (!found.length) return { ok:false, line:NaN, key:"", original:raw, reason:"handicap_line_not_in_specifier" };
  const distinct = Array.from(new Set(found.map(x => x.line)));
  if (distinct.length !== 1) return { ok:false, line:NaN, key:"", original:raw, reason:"conflicting_duplicate_handicap_values" };
  return { ok:true, line:distinct[0], key:found[0].key, aliases:found.map(x => x.key), original:raw, reason:"" };
}

function bbSportyHandicapLadder(markets, home, away) {
  var out = [];
  (markets || []).forEach(function (m) {
    if (!m || m.status == null || Number(m.status) !== 0) return;
    var d = String(m.desc || m.name || m.description || "").toLowerCase().replace(/[–—]/g, "-");
    if (!bbSportyIsExplicitFtHandicapLabel(d)) return;
    var spec = String(m.specifier || ""), periodValues = spec.split(/[|&;,\s]+/).filter(function(part){return /^period=/i.test(part);}).map(function(part){return part.slice(part.indexOf("=")+1);});
    if (periodValues.some(function(value){return !/^(?:0|ft|full[-_ ]?time|match|game)$/i.test(value);}) || new Set(periodValues).size > 1) return;
    var parsedSpecifier = bbSportyParseHandicapSpecifier(spec);
    if (!parsedSpecifier.ok) return;
    var line = parsedSpecifier.line;
    var sp = bbSportySidePrices(m, home, away);
    var ho = sp.home, ao = sp.away;
    var score = Number.isFinite(ho) && Number.isFinite(ao) && ho > 1 && ao > 1 ? Math.abs(Math.log(ho / ao)) : Infinity;
    out.push({ line: line, score: score, specifier: spec, mid: String(m.id), homePrice: ho, awayPrice: ao, hids: { home: sp.hid, away: sp.aid } });
  });
  return out;
}

function bbSportyHasBookableHandicap(markets, home, away) {
  try {
    return bbSportyHandicapLadder(markets, home, away).some(function (h) {
      return !!(h && Number.isFinite(Number(h.line)) && Math.abs(Number(h.line)) <= 50 &&
        String(h.mid || "").trim() && String(h.specifier || "").trim() &&
        String(h.hids && h.hids.home || "").trim() && String(h.hids && h.hids.away || "").trim() &&
        Number.isFinite(Number(h.homePrice)) && Number(h.homePrice) > 1 && Number(h.homePrice) < 100 &&
        Number.isFinite(Number(h.awayPrice)) && Number(h.awayPrice) > 1 && Number(h.awayPrice) < 100);
    });
  } catch (_e) { return false; }
}

function bbSportyResolveHandicapLine(markets, home, away, wantLine) {
  var candidates = bbSportyHandicapLadder(markets, home, away).filter(function (c) {
    return !(Number.isFinite(wantLine) && Math.abs(c.line - wantLine) > 1e-9);
  });
  if (!candidates.length) return null;
  candidates.sort(function (a, b) {
    if (a.score !== b.score) return a.score - b.score;
    return Math.abs(a.line) - Math.abs(b.line) || a.line - b.line;
  });
  if (candidates.length > 1 && !Number.isFinite(candidates[0].score) && !Number.isFinite(candidates[1].score)) return null;
  var c0 = candidates[0];
  return { line: c0.line, specifier: c0.specifier, mid: c0.mid, over: null, under: null, oids: null, homePrice: c0.homePrice, awayPrice: c0.awayPrice, hids: c0.hids };
}

function bbSportyH2Plausible(line, ctx) {
  var ft = ctx ? Number(ctx.ft) : NaN, h1 = ctx ? Number(ctx.h1) : NaN, v = Number(line);
  if (!(ft > 0) || !Number.isFinite(v)) return true;
  if (v < ft * 0.40 || v > ft * 0.58) return false;
  if (h1 >= ft * 0.42 && h1 <= ft * 0.58) return Math.abs(v - (ft - h1)) <= Math.max(4, ft * 0.018);
  return true;
}

function bbSportyEngineSidesReversed(sportyHome, sportyAway, engineA, engineB, hint) {
  var direct = bbStrictTeamNameMatch(engineA, sportyHome) && bbStrictTeamNameMatch(engineB, sportyAway);
  var reverse = bbStrictTeamNameMatch(engineA, sportyAway) && bbStrictTeamNameMatch(engineB, sportyHome);
  if (reverse && !direct) return true;
  if (direct && !reverse) return false;
  var d1 = bbSportyNameScore2(engineA, sportyHome), d2 = bbSportyNameScore2(engineB, sportyAway);
  var r1 = bbSportyNameScore2(engineA, sportyAway), r2 = bbSportyNameScore2(engineB, sportyHome);
  var directScore = Math.min(d1, d2), reverseScore = Math.min(r1, r2);
  if (reverseScore >= 0.70 && reverseScore > directScore + 0.03) return true;
  if (directScore >= 0.70 && directScore > reverseScore + 0.03) return false;
  return hint === true;
}

var BB_QX = {
  keys: ["hq", "lq"],
  minLeagueGames: 30,       
  minPooledGames: 60,       
  minTeamsPool: 14,         
  minTeamGames: 5,          
  teamWindow: 5, shrinkPrior: 8,
  sims: 6000, volScale: 0.45, thresholdFactor: 0.6, thresholdFloor: 2.0,
  singleQuarterSpread: 1.5,  
  lineMin: 20, lineMax: 90
};

function bbQxIsKey(mk) { mk = String(mk || "").toLowerCase(); return mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk); }

function bbQxTeamShape(games, lgShares, league, market) {
  var rows = [[], [], [], []], n = 0, i, j;
  (Array.isArray(games) ? games : []).forEach(function (g, originalIndex) {
    if (!g || !(Number(g.G) > 0) || !Array.isArray(g.tot) || g.tot.length < 4) return;
    n++;
    for (var q = 0; q < 4; q++) {
      var value = Number(g.tot[q]) / Number(g.G);
      if (Number.isFinite(value) && value >= 0) rows[q].push({ value: value, originalIndex: originalIndex });
    }
  });
  var out = [0, 0, 0, 0], sum = 0, lam = n / (n + BB_QX.shrinkPrior);
  for (i = 0; i < 4; i++) {
    var teamShare = bbCombineRecentWindows(rows[i], null, league || "", market || ("q" + (i + 1)));
    out[i] = (Number.isFinite(teamShare) ? lam * teamShare : 0) + (1 - (Number.isFinite(teamShare) ? lam : 0)) * Number(lgShares[i] || 0);
    sum += out[i];
  }
  if (!(sum > 0)) return { shape: lgShares.slice(), n: n, lambda: 0 };
  return { shape: out.map(function (v) { return v / sum; }), n: n, lambda: lam, windowMode: bbLastWindowMode(league || "", market || "") };
}

function bbQxTeamScoringShape(games, teamId, lgShares, league, market, scoreMode, opponentContext) {
  var valid = [], i, j, mode = scoreMode === "allowed" ? "allowed" : "own", adjustedGames = 0;
  (Array.isArray(games) ? games : []).forEach(function (g, originalIndex) {
    if (!g) return;
    var own = Array.isArray(g.own) && g.own.length >= 4 ? g.own.slice(0, 4).map(Number) : null;
    var allowed = Array.isArray(g.allowed) && g.allowed.length >= 4 ? g.allowed.slice(0, 4).map(Number) : null;
    if ((!own || !allowed) && Array.isArray(g.q) && g.q.length >= 4) {
      var home = g.rec && String(g.rec.hKey) === String(teamId);
      own = g.q.slice(0, 4).map(function (pair) { return Number(pair && pair[home ? 0 : 1]); });
      allowed = g.q.slice(0, 4).map(function (pair) { return Number(pair && pair[home ? 1 : 0]); });
    }
    if (opponentContext && g.rec && own && allowed &&
        own.every(function (v) { return Number.isSafeInteger(v) && v >= 0; }) &&
        allowed.every(function (v) { return Number.isSafeInteger(v) && v >= 0; })) {
      var rowAdjusted = false;
      for (var q = 0; q < 4; q++) {
        var period = "q" + (q + 1);
        var ownAdj = bbOpponentAdjustedPeriodValue(opponentContext, g.rec, teamId, period, "scored", own[q]);
        var allowedAdj = bbOpponentAdjustedPeriodValue(opponentContext, g.rec, teamId, period, "allowed", allowed[q]);
        if (ownAdj && ownAdj.applied) { own[q] = ownAdj.value; rowAdjusted = true; }
        if (allowedAdj && allowedAdj.applied) { allowed[q] = allowedAdj.value; rowAdjusted = true; }
      }
      if (rowAdjusted) adjustedGames++;
    }
    var values = mode === "allowed" ? allowed : own;
    if (!values || !values.every(function (v) { return Number.isFinite(v) && v >= 0; })) return;
    var total = values.reduce(function (a, b) { return a + b; }, 0);
    if (!(total > 0)) return;
    valid.push({ values: values, total: total, originalIndex: originalIndex });
  });
  var n = valid.length, lam = n / (n + BB_QX.shrinkPrior), out = [0, 0, 0, 0], sum = 0;
  for (j = 0; j < 4; j++) {
    var shareRows = valid.map(function (r) { return { value: r.values[j] / r.total, originalIndex: r.originalIndex }; });
    var qMarket = "q" + (j + 1);
    var share = bbCombineRecentWindows(shareRows, null, league || "", qMarket);
    out[j] = (Number.isFinite(share) ? lam * share : 0) + (1 - (Number.isFinite(share) ? lam : 0)) * Number(lgShares[j] || 0);
    sum += out[j];
  }
  if (!(sum > 0)) return { shape: lgShares.slice(), n: n, lambda: 0, q1Mean: NaN, q1Sd: NaN, scoreMode: mode, opponentAdjustedGames: adjustedGames };
  var _periodMatch = /^q([1-4])$/.exec(String(market || "q1").toLowerCase());
  var _periodIndex = _periodMatch ? Number(_periodMatch[1]) - 1 : 0;
  var q1Rows = valid.map(function (r) { return { value: r.values[_periodIndex], originalIndex: r.originalIndex }; });
  var q1Mean = bbCombineRecentWindows(q1Rows, null, league || "", "q" + (_periodIndex + 1));
  var q1Window = q1Rows.slice(0, 5).map(function (r) { return r.value; });
  var q1Sd = NaN;
  if (q1Window.length) { var q1Avg = q1Window.reduce(function (a, b) { return a + b; }, 0) / q1Window.length; q1Sd = Math.sqrt(q1Window.reduce(function (a, b) { return a + (b - q1Avg) * (b - q1Avg); }, 0) / q1Window.length); }
  return { shape: out.map(function (v) { return v / sum; }), n: n, lambda: lam, q1Mean: q1Mean, q1Sd: q1Sd, periodIndex:_periodIndex, windowMode: bbLastWindowMode(league || "", "q" + (_periodIndex + 1)), scoreMode: mode, opponentAdjustedGames: adjustedGames, opponentAdjustmentEnabled: !!(opponentContext && opponentContext.ok) };
}

function bbQxRng(seed) {  
  var a = seed >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function bbQxSummarise(arr, line, calArr) {
  arr = Array.isArray(arr) ? arr.filter(bbStrictFinite).map(Number) : [];
  var n = arr.length, sum = 0, sq = 0, over = 0, under = 0, i, v;
  var sorted = arr.slice().sort(function (a, b) { return a - b; });
  if (!n) return { mean: NaN, sd: NaN, median: NaN, p10: NaN, p90: NaN, pOver: NaN, pUnder: NaN, pushRate: 0, pOverCal: NaN, pUnderCal: NaN };
  for (i = 0; i < n; i++) { v = arr[i]; sum += v; sq += v * v; if (Number.isFinite(line)) { if (v > line) over++; else if (v < line) under++; } }
  var mean = sum / n, sd = Math.sqrt(Math.max(0, sq / n - mean * mean));
  var dec = over + under, pO = dec > 0 ? over / dec : NaN, pU = dec > 0 ? under / dec : NaN;  
  var cOver = 0, cUnder = 0;
  if (calArr && Number.isFinite(line)) { calArr.forEach(function (x) { if (x > line) cOver++; else if (x < line) cUnder++; }); }
  var cd = cOver + cUnder;
  return { mean: mean, sd: sd, median: n % 2 ? sorted[Math.floor(n / 2)] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2, p10: sorted[Math.floor(n * 0.1)], p90: sorted[Math.floor(n * 0.9)],
    pOver: pO, pUnder: pU, pushRate: n ? (n - dec) / n : 0, pOverCal: cd ? cOver / cd : NaN, pUnderCal: cd ? cUnder / cd : NaN };
}

var BB_UNIFIED_SIM_CONFIG = Object.freeze({ version: "unified_full_market_sim_v4_regulation_periods_ot_inclusive_ft", simulations: 6000, minValid: 5000, probabilityTolerance: 1e-9, directionConfidenceZ: 1.96 });

function bbUnifiedSimClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, Number(v))); }

function bbUnifiedSimNormal(rng) {
  var u = Math.max(1e-12, rng()), v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function bbUnifiedSimSummary(values, line) {
  var arr = Array.isArray(values) ? values.filter(bbStrictFinite).map(Number) : [], n = arr.length, hasLine=bbStrictFinite(line);
  if (!n) return { n: 0, mean: NaN, sd: NaN, median: NaN, p10: NaN, p90: NaN, over: NaN, under: NaN, push: NaN, conditionalOver: NaN, conditionalUnder: NaN, decisiveN:0, overSE:NaN, underSE:NaN, pushSE:NaN };
  var sum = 0, sq = 0, ov = 0, un = 0, pu = 0, sorted = arr.slice().sort(function(a,b){return a-b;});
  for (var i=0;i<n;i++) { var x=arr[i]; sum += x; sq += x*x; if (hasLine) { if (x > Number(line)) ov++; else if (x < Number(line)) un++; else pu++; } }
  var mean=sum/n, denom=ov+un, pOver=hasLine?ov/n:NaN, pUnder=hasLine?un/n:NaN, pPush=hasLine?pu/n:NaN;
  return { n:n, mean:mean, sd:Math.sqrt(Math.max(0,sq/n-mean*mean)), median:n%2?sorted[Math.floor(n/2)]:(sorted[n/2-1]+sorted[n/2])/2,
    p10:sorted[Math.floor(n*.10)], p90:sorted[Math.min(n-1,Math.floor(n*.90))],
    over:pOver, under:pUnder, push:pPush, conditionalOver:denom?ov/denom:NaN, conditionalUnder:denom?un/denom:NaN,
    decisiveN:hasLine?denom:0, overSE:hasLine?Math.sqrt(pOver*(1-pOver)/n):NaN,
    underSE:hasLine?Math.sqrt(pUnder*(1-pUnder)/n):NaN, pushSE:hasLine?Math.sqrt(pPush*(1-pPush)/n):NaN };
}

function bbUnifiedCalibrateForecastErrorSamples(values, param, nonNegative) {
  var arr=Array.isArray(values)?values.map(Number).filter(Number.isFinite):[];
  if(!arr.length) return [];
  if(!param || param.source!=="verified forecast-error ledger" ||
     !bbStrictFinite(param.forecastErrorSD) || Number(param.forecastErrorSD)<=0) return arr.slice();
  if(arr.length<2) return arr.slice();
  var mean=arr.reduce(function(a,b){return a+b;},0)/arr.length;
  var variance=arr.reduce(function(a,b){var d=b-mean;return a+d*d;},0)/(arr.length-1);
  var currentSd=Math.sqrt(Math.max(0,variance)), targetSd=Number(param.forecastErrorSD);
  if(!(currentSd>0) || !Number.isFinite(currentSd) || !Number.isFinite(targetSd) || targetSd<=0) return arr.slice();
  var bias=bbStrictFinite(param.bias)?Number(param.bias):0;
  if(!Number.isFinite(bias)) bias=0;
  return arr.map(function(v){var x=mean+bias+(v-mean)*(targetSd/currentSd); x=Math.round(x); return nonNegative?Math.max(0,x):x;});
}

function bbUnifiedSimMarginSummary(margins, line) {
  var vals=(Array.isArray(margins)?margins:[]).map(function(x){return Number(x)+Number(line);});
  return bbUnifiedSimSummary(vals,0);
}

function bbUnifiedSimJointWou(sim, line, side, direction) {
  var a=sim&&sim.samples&&sim.samples.margin, t=sim&&sim.samples&&sim.samples.ft;
  if (!Array.isArray(a)||!Array.isArray(t)||a.length!==t.length||!a.length||!bbStrictFinite(line)) return null;
  var win=0,push=0,loss=0,winnerOk=0,winnerOther=0,totalSupport=0,totalOther=0,totalPush=0,home=String(side||"").toLowerCase()==="home",over=String(direction||"").toLowerCase()==="over";
  for (var i=0;i<a.length;i++) {
    var margin=Number(a[i]), winner=home?margin>0:margin<0, total=Number(t[i]);
    if (winner) winnerOk++; else winnerOther++;
    if (total===Number(line)) totalPush++;
    else if (over?total>Number(line):total<Number(line)) totalSupport++;
    else totalOther++;
    if (winner && total===Number(line)) push++;
    else if (winner && (over?total>Number(line):total<Number(line))) win++;
    else loss++;
  }
  var n=a.length, d=win+loss, wd=winnerOk+winnerOther, td=totalSupport+totalOther;
  return { n:n, win:win/n, push:push/n, loss:loss/n, conditionalWin:d?win/d:NaN, decisiveN:d,
    winnerConditional:wd?winnerOk/wd:NaN,totalConditional:td?totalSupport/td:NaN,totalPush:totalPush,winnerN:wd,totalN:td,source:"same-game joint simulation" };
}

function bbUnifiedWilsonLowerBound(probability, sampleSize) {
  const n = Number(sampleSize), p = Number(probability), z = 1.96;
  if (!(Number.isFinite(n) && n >= 1 && Number.isFinite(p) && p >= 0 && p <= 1)) return NaN;
  const den = 1 + z*z/n, mid = (p + z*z/(2*n))/den;
  const half = z*Math.sqrt((p*(1-p)/n) + (z*z/(4*n*n)))/den;
  return Math.max(0, mid-half);
}

function bbVerifyUnifiedSimulationProvenance(p) {
  try {
    const cfg = BB_UNIFIED_SIM_CONFIG;
    const s = p && p.fullMarketSimulation;
    const finite = (v) => typeof bbStrictFinite === "function" ? bbStrictFinite(v) : (v !== null && v !== "" && Number.isFinite(Number(v)));
    const close = (a, b, tol) => finite(a) && finite(b) && Math.abs(Number(a) - Number(b)) <= tol;
    const key = String(p && p.marketKey || "").toLowerCase();
    if (!cfg || !s || !key) return { ok:false, reason:"missing_simulation_metadata" };
    if (String(p.modelType || "") !== "unified_full_market_simulation" || String(p.probabilityModel || "") !== "unified_full_market_simulation") {
      return { ok:false, reason:"simulation_model_label_mismatch" };
    }
    if (s.version !== cfg.version || p.simulationVersion !== cfg.version) return { ok:false, reason:"simulation_version_mismatch" };
    if (String(s.marketKey || "").toLowerCase() !== key) return { ok:false, reason:"simulation_market_mismatch" };
    const n = Number(s.simulations), validN = Number(s.validSimulations);
    if (!Number.isInteger(n) || n !== Number(cfg.simulations) || !Number.isInteger(validN) || validN < Number(cfg.minValid) || validN > n || Number(p.simulationN) !== n) {
      return { ok:false, reason:"simulation_sample_count_invalid" };
    }
    if (typeof s.source !== "string" || !s.source.trim() || p.simulationSource !== s.source || p.probabilitySource !== s.source ||
        typeof s.uncertaintySource !== "string" || !s.uncertaintySource.trim()) {
      return { ok:false, reason:"simulation_source_provenance_missing" };
    }
    if (!finite(p.winProbability) || !finite(p.pushProbability) || !finite(p.lossProbability) ||
        Number(p.winProbability) < 0 || Number(p.winProbability) > 1 || Number(p.pushProbability) < 0 || Number(p.pushProbability) > 1 ||
        Number(p.lossProbability) < 0 || Number(p.lossProbability) > 1 ||
        !close(Number(p.winProbability) + Number(p.pushProbability) + Number(p.lossProbability), 1, 1e-8)) {
      return { ok:false, reason:"simulation_probability_mass_invalid" };
    }
    if (!close(s.selectedWin, p.winProbability, 1e-10) || !close(s.selectedConditionalWin, p.decisiveWinProbability, 1e-10)) {
      return { ok:false, reason:"simulation_probability_handoff_mismatch" };
    }
    return { ok:true, reason:"verified_unified_full_market_simulation" };
  } catch (e) {
    return { ok:false, reason:"simulation_provenance_check_failed:" + String(e && e.message || e) };
  }
}

function bbApplyUnifiedSimulationToPick(p, sim) {
  if(!p||!sim||sim.ok!==true)return p;
  var mk=String(p.marketKey||"").toLowerCase(), profile=null, selected=NaN, opposite=NaN, push=0, cond=NaN, source="unified 6,000-outcome full-game simulation";
  if((mk==="ft"||mk==="team_a"||mk==="team_b"||mk==="h2"||mk==="winner"||mk==="handicap"||mk==="w_ou")&&!(sim.meta&&sim.meta.overtimeModel&&sim.meta.overtimeModel.formatKnown===true)){
    if(p.pick!=="NO PLAY"&&typeof forcePickNoPlayWithNote==="function")forcePickNoPlayWithNote(p,"The competition's regulation duration/period format is unverified; a regulation-only simulation cannot be calculated safely.");
    p.winProbability=null;p.pushProbability=null;p.lossProbability=null;p.confidence=null;
    p.overtimeSettlementScope="UNVERIFIED_REGULATION_FORMAT";
    p.simulationSettlementStatus="BLOCKED_UNVERIFIED_REGULATION_FORMAT";return p;
  }
  var _otSensitive={ft:1,team_a:1,team_b:1,h2:1,winner:1,handicap:1,w_ou:1};
  var _scopeRaw=String(p.marketSettlementScope||"").trim().toLowerCase(),_scope=_scopeRaw||"unknown";
  if(_otSensitive[mk]){
    sim=bbUnifiedSimRegulationView(sim);
    p.simulationSettlementStatus=_scope==="overtime_included"
      ? "REGULATION_MODEL_VS_OFFICIAL_OT_INCLUSIVE_MARKET_LINE"
      : _scope==="regulation_only" ? "REGULATION_ONLY"
      : "REGULATION_MODEL_EXTERNAL_SETTLEMENT_SCOPE_UNVERIFIED";
    p.simulationProjectionScope="REGULATION_ONLY";
    p.overtimeSettlementScope=_scope==="overtime_included" ? "OFFICIAL_MARKET_RULES_OT_INCLUDED"
      : _scope==="regulation_only" ? "OFFICIAL_MARKET_RULES_REGULATION_ONLY"
      : "EXTERNAL_SETTLEMENT_SCOPE_UNVERIFIED_NOT_A_MODEL_BLOCKER";
  }
  if(mk==="handicap"){
    if(!Array.isArray(sim.samples.handicap_margin)||!bbStrictFinite(p.line)){ if(p.pick!=="NO PLAY"&&typeof forcePickNoPlayWithNote==="function")forcePickNoPlayWithNote(p,"Unified simulation could not produce a valid handicap distribution."); p.winProbability=null;p.pushProbability=null;p.lossProbability=null;p.confidence=null; return p; }
    profile=bbUnifiedSimMarginSummary(sim.marketSamples&&sim.marketSamples.handicap_margin||sim.samples.handicap_margin,Number(p.line));
    var hs=String(p.side||"").toLowerCase(); selected=hs==="home"?profile.over:profile.under; opposite=hs==="home"?profile.under:profile.over;
  }else if(mk==="winner"){
    profile=bbUnifiedSimSummary(sim.marketSamples&&sim.marketSamples.winner_margin||sim.samples.winner_margin,0); var ws=String(p.pick||"").toUpperCase(); selected=ws.indexOf("TEAM B")>=0?profile.under:profile.over; opposite=ws.indexOf("TEAM B")>=0?profile.over:profile.under;
  }else if(mk==="w_ou"){
    profile=bbUnifiedSimJointWou(sim,p.line,p.side,p.wouDir);
    if(!profile){if(p.pick!=="NO PLAY"&&typeof forcePickNoPlayWithNote==="function")forcePickNoPlayWithNote(p,"Unified simulation could not produce the same-game winner/total joint distribution.");p.winProbability=null;p.pushProbability=null;p.lossProbability=null;p.confidence=null;return p;}
    selected=profile.win; push=profile.push; opposite=profile.loss; cond=profile.conditionalWin;
  }else{
    var _marketArray=sim.marketSamples&&Array.isArray(sim.marketSamples[mk])?sim.marketSamples[mk]:sim.samples&&sim.samples[mk];
    profile=Array.isArray(_marketArray)&&_marketArray.length?bbUnifiedSimSummary(_marketArray,Number(p.line)):(sim.markets[mk]||null);
    if(!profile){
      var _requiredSimMarkets={ft:1,team_a:1,team_b:1,h1:1,h2:1,h1_team_a:1,h1_team_b:1,q1:1,q2:1,q3:1,q4:1,hq:1,lq:1,q1_team_a:1,q1_team_b:1,winner:1};
      if(p.pick!=="NO PLAY"&&_requiredSimMarkets[mk]&&typeof forcePickNoPlayWithNote==="function")forcePickNoPlayWithNote(p,"Unified simulation distribution unavailable for this market; no old probability fallback was used.");
      if(_requiredSimMarkets[mk]){p.winProbability=null;p.pushProbability=null;p.lossProbability=null;p.confidence=null;}
      return p;
    }
    var txt=String(p.pick||"").toUpperCase();
    if(txt.indexOf("OVER")===0){selected=profile.over;opposite=profile.under;}
    else if(txt.indexOf("UNDER")===0){selected=profile.under;opposite=profile.over;}
    else return p;
  }
  if(!profile)return p;
  if(!Number.isFinite(cond)){
    push=Number.isFinite(profile.push)?profile.push:0;
    cond=selected!=null&&Number.isFinite(Number(selected))?Number(selected)/Math.max(1e-12,1-push):NaN;
  }
  var decisiveN = Number.isFinite(Number(profile.decisiveN)) ? Math.max(0, Math.round(Number(profile.decisiveN))) : (Number.isFinite(Number(profile.n)) ? Math.max(0, Math.round(Number(profile.n) * (1 - (Number.isFinite(Number(push)) ? Number(push) : 0)))) : Number(sim.simulations));
  var conditionalLower = bbUnifiedWilsonLowerBound(cond, decisiveN);
  var winnerN = mk === "w_ou" ? (Number.isFinite(Number(profile.winnerN)) ? Number(profile.winnerN) : Number(profile.n || sim.simulations)) : 0;
  var totalN = mk === "w_ou" ? (Number.isFinite(Number(profile.totalN)) ? Number(profile.totalN) : Math.max(0, Number(profile.n || sim.simulations) - Number(profile.totalPush || 0))) : 0;
  var winnerLower = mk === "w_ou" ? bbUnifiedWilsonLowerBound(profile.winnerConditional, winnerN) : null;
  var totalLower = mk === "w_ou" ? bbUnifiedWilsonLowerBound(profile.totalConditional, totalN) : null;
  var conditionalSE = Number.isFinite(Number(cond)) && decisiveN > 0 ? Math.sqrt(Number(cond)*(1-Number(cond))/decisiveN) : NaN;
  var winnerSE = mk === "w_ou" && Number.isFinite(Number(profile.winnerConditional)) && winnerN > 0 ? Math.sqrt(Number(profile.winnerConditional)*(1-Number(profile.winnerConditional))/winnerN) : NaN;
  var totalSE = mk === "w_ou" && Number.isFinite(Number(profile.totalConditional)) && totalN > 0 ? Math.sqrt(Number(profile.totalConditional)*(1-Number(profile.totalConditional))/totalN) : NaN;
  var directionSupported = mk==="w_ou"
    ? (Number.isFinite(winnerLower)&&winnerLower>0.5+BB_UNIFIED_SIM_CONFIG.probabilityTolerance&&Number.isFinite(totalLower)&&totalLower>0.5+BB_UNIFIED_SIM_CONFIG.probabilityTolerance)
    : (Number.isFinite(cond)&&Number.isFinite(conditionalLower)&&conditionalLower>0.5+BB_UNIFIED_SIM_CONFIG.probabilityTolerance&&Number.isFinite(Number(selected))&&Number(selected)>Number(opposite||0));
  p.fullMarketSimulation={version:sim.version,marketKey:mk,simulations:sim.simulations,validSimulations:Number(sim.meta&&sim.meta.validSimulations)||0,mean:bbStrictFinite(profile.mean)?Number(profile.mean):null,sd:bbStrictFinite(profile.sd)?Number(profile.sd):null,
    pOver:bbStrictFinite(profile.over)?Number(profile.over):null,pUnder:bbStrictFinite(profile.under)?Number(profile.under):null,pPush:bbStrictFinite(profile.push)?Number(profile.push):0,
    selectedWin:bbStrictFinite(selected)?Number(selected):null,selectedConditionalWin:bbStrictFinite(cond)?Number(cond):null,conditionalWilsonLower95:bbStrictFinite(conditionalLower)?conditionalLower:null,
    winnerWilsonLower95:bbStrictFinite(winnerLower)?winnerLower:null,totalWilsonLower95:bbStrictFinite(totalLower)?totalLower:null,decisiveSampleN:decisiveN,
    probabilitySE:bbStrictFinite(conditionalSE)?conditionalSE:null,winnerConditionalSE:bbStrictFinite(winnerSE)?winnerSE:null,totalConditionalSE:bbStrictFinite(totalSE)?totalSE:null,
    pOverSE:bbStrictFinite(profile.overSE)?Number(profile.overSE):null,pUnderSE:bbStrictFinite(profile.underSE)?Number(profile.underSE):null,pPushSE:bbStrictFinite(profile.pushSE)?Number(profile.pushSE):null,
    source:source,uncertaintySource:sim.meta.uncertaintySource,settlementStatus:p.simulationSettlementStatus||null,
    quarterMarketsEnabled:!!sim.meta.quarterMarketsEnabled,periodCount:sim.meta.periodCount,
    forecastErrorInputs:sim.meta.forecastErrorInputs||{},forecastErrorSampleDetails:sim.meta.forecastErrorSampleDetails||{},
    forecastErrorInput:mk==="w_ou"?{ft:(sim.meta.forecastErrorMarketInputs||{}).ft||null,team_a:(sim.meta.forecastErrorMarketInputs||{}).team_a||null,team_b:(sim.meta.forecastErrorMarketInputs||{}).team_b||null,joint:true,calibrationApplied:false,calibrationNote:"joint winner/total uses canonical same-game samples; marginal bias/SD rescale is not applied"}:((sim.meta.forecastErrorMarketInputs||{})[mk]||null)};
  p.simulationProbability=bbStrictFinite(cond)?Number(cond):null; p.simulationN=sim.simulations; p.simulationSource=source; p.simulationVersion=sim.version;
  if(p.pick==="NO PLAY")return p;
  if(!directionSupported){
    var failReason="Unified full-game simulations did not support the selected direction";
    if(mk==="w_ou") failReason+=" (winner-leg "+(Number(profile.winnerConditional)*100).toFixed(1)+"%, total-leg "+(Number(profile.totalConditional)*100).toFixed(1)+"%)";
    else if(Number.isFinite(cond))failReason+=" (conditional simulated win probability "+(cond*100).toFixed(1)+"%)";
    if(mk!=="w_ou"&&Number.isFinite(conditionalSE))failReason+=" ±"+(conditionalSE*100).toFixed(2)+"% SE";
    if(typeof forcePickNoPlayWithNote==="function")forcePickNoPlayWithNote(p,failReason);else{p.pick="NO PLAY";p.noPlayReason=failReason;}
    p.winProbability=null;p.pushProbability=null;p.lossProbability=null;p.confidence=null;p.confidenceFinalized=false;
    return p;
  }
  p.winProbability=Number(selected); p.pushProbability=Number(push)||0; p.lossProbability=Math.max(0,1-p.winProbability-p.pushProbability);
  p.decisiveWinProbability=cond; p.probabilitySource=source; p.probabilityModel="unified_full_market_simulation"; p.modelType="unified_full_market_simulation";
  p.probabilityFittedN=0; p.confidenceFinalized=false; p.confidence=null;
  if(!p.confidenceTrace||typeof p.confidenceTrace!=="object")p.confidenceTrace={};
  p.confidenceTrace.finalWinProbability=p.winProbability;p.confidenceTrace.simulationConditionalWin=cond;p.confidenceTrace.simulationN=sim.simulations;
  if(bbStrictFinite(p.marketPrice)&&Number(p.marketPrice)>1){p.evPerUnit=p.winProbability*(Number(p.marketPrice)-1)-p.lossProbability;if(bbStrictFinite(p.noVigProb))p.edgeVsMarket=p.winProbability-Number(p.noVigProb);}
  return p;
}

function bbUnifiedSimForecastErrorInput(param) {
  var p=param||{}, source=String(p.source||"conservative fallback prior");
  var qualified=source==="verified forecast-error ledger";
  return {source:source,n:bbStrictFinite(p.forecastErrorN)?Math.max(0,Number(p.forecastErrorN)):0,
    sd:bbStrictFinite(p.forecastErrorSD)?Number(p.forecastErrorSD):null,scope:p.scope||null,
    bias:qualified&&bbStrictFinite(p.bias)?Number(p.bias):0,
    consumedSD:bbStrictFinite(p.sd)&&Number(p.sd)>0?Number(p.sd):null,
    calibrationApplied:qualified&&bbStrictFinite(p.forecastErrorSD)&&Number(p.forecastErrorSD)>0};
}

function bbUnifiedSimRegulationView(sim) {
  if(!sim||sim.ok!==true||!sim.samples)return sim;
  var oa=(sim.meta&&sim.meta.overtimeAllowance)||{},a=Number(oa.teamA)||0,b=Number(oa.teamB)||0,total=Number.isFinite(Number(oa.total))?Number(oa.total):a+b;
  var samples=Object.assign({},sim.samples),marketSamples=Object.assign({},sim.marketSamples||{});
  samples.ft=Array.isArray(samples.ft)?samples.ft.map(function(v){var x=Number(v);return Number.isFinite(x)?x-total:v;}):samples.ft;
  samples.team_a=Array.isArray(samples.team_a)?samples.team_a.map(function(v){var x=Number(v);return Number.isFinite(x)?x-a:v;}):samples.team_a;
  samples.team_b=Array.isArray(samples.team_b)?samples.team_b.map(function(v){var x=Number(v);return Number.isFinite(x)?x-b:v;}):samples.team_b;
  samples.margin=Array.isArray(samples.margin)?samples.margin.map(function(v){var x=Number(v);return Number.isFinite(x)?x-(a-b):v;}):samples.margin;
  samples.winner_margin=Array.isArray(samples.winner_margin)?samples.winner_margin.map(function(v){var x=Number(v);return Number.isFinite(x)?x-(a-b):v;}):samples.winner_margin;
  samples.handicap_margin=Array.isArray(samples.handicap_margin)?samples.handicap_margin.map(function(v){var x=Number(v);return Number.isFinite(x)?x-(a-b):v;}):samples.handicap_margin;
  marketSamples.ft=Array.isArray(marketSamples.ft)?marketSamples.ft.map(function(v){var x=Number(v);return Number.isFinite(x)?x-total:v;}):marketSamples.ft;
  marketSamples.team_a=Array.isArray(marketSamples.team_a)?marketSamples.team_a.map(function(v){var x=Number(v);return Number.isFinite(x)?x-a:v;}):marketSamples.team_a;
  marketSamples.team_b=Array.isArray(marketSamples.team_b)?marketSamples.team_b.map(function(v){var x=Number(v);return Number.isFinite(x)?x-b:v;}):marketSamples.team_b;
  marketSamples.winner_margin=Array.isArray(marketSamples.winner_margin)?marketSamples.winner_margin.map(function(v){var x=Number(v);return Number.isFinite(x)?x-(a-b):v;}):marketSamples.winner_margin;
  marketSamples.handicap_margin=Array.isArray(marketSamples.handicap_margin)?marketSamples.handicap_margin.map(function(v){var x=Number(v);return Number.isFinite(x)?x-(a-b):v;}):marketSamples.handicap_margin;
  return Object.assign({},sim,{samples:samples,marketSamples:marketSamples,regulationView:true});
}

function clampNumber(val, min, max) {
  if (typeof val !== "number") return Number.NaN;
  if (val == null || typeof val === "boolean" || Array.isArray(val)) return Number.NaN;
  const n = Number(val);
  let lo = Number(min);
  let hi = Number(max);
  if (!Number.isFinite(n) || !Number.isFinite(lo) || !Number.isFinite(hi)) return Number.NaN;
  if (lo > hi) {
    const tmp = lo;
    lo = hi;
    hi = tmp;
  }
  return Math.max(lo, Math.min(hi, n));
}

function ssSofaEventBody(input) {
  let ev = input && typeof input === "object" ? input : null;
  for (let i = 0; i < 5 && ev; i++) {
    let next = null;
    if (ev.event && typeof ev.event === "object") next = ev.event;
    else if (ev.data && ev.data.event && typeof ev.data.event === "object") next = ev.data.event;
    else if (ev.result && ev.result.event && typeof ev.result.event === "object") next = ev.result.event;
    if (!next || next === ev) break;
    ev = next;
  }
  return ev || {};
}

function ssSofaNormalizeTeam(input) {
  if (!input || typeof input !== "object") return input || null;
  return Object.assign({}, input, {
    id: input.id ?? input.teamId ?? input.teamID ?? input.team_id ?? null,
    name: input.name ?? input.teamName ?? input.team_name ?? input.full_name ?? input.shortName ?? input.short_name ?? "",
    shortName: input.shortName ?? input.short_name ?? input.abbreviation ?? input.abbr ?? "",
    slug: input.slug ?? input.teamSlug ?? input.team_slug ?? ""
  });
}

function ssSofaNormalizeScore(input) {
  if (input == null) return null;
  if (typeof input !== "object") {
    const n = Number(input);
    return Number.isFinite(n) ? { current:n, display:n } : null;
  }
  const out = Object.assign({}, input);
  const aliases = {
    current: ["current", "score", "points", "total", "value"],
    display: ["display", "displayScore", "display_score"],
    normaltime: ["normaltime", "normalTime", "normal_time", "regulation", "regulation_score"],
    overtime: ["overtime", "overTime", "over_time", "ot"],
    period1: ["period1", "period_1", "period_1_score", "q1", "quarter1", "quarter_1", "firstHalfPeriod1"],
    period2: ["period2", "period_2", "period_2_score", "q2", "quarter2", "quarter_2", "firstHalfPeriod2"],
    period3: ["period3", "period_3", "period_3_score", "q3", "quarter3", "quarter_3"],
    period4: ["period4", "period_4", "period_4_score", "q4", "quarter4", "quarter_4"]
  };
  Object.keys(aliases).forEach(key => {
    if (out[key] != null) return;
    const found = aliases[key].find(name => input[name] != null);
    if (found) out[key] = input[found];
  });
  return out;
}

function ssSofaNormalizeEvent(input, trustedBasketballTeamId) {
  const raw = ssSofaEventBody(input);
  if (!raw || typeof raw !== "object") return {};
  const tournamentRaw = raw.tournament || raw.tournamentData || raw.tournament_data || {};
  const uniqueRaw = tournamentRaw.uniqueTournament || tournamentRaw.unique_tournament ||
    tournamentRaw.uniqueTournamentData || tournamentRaw.unique_tournament_data ||
    raw.uniqueTournament || raw.unique_tournament || {};
  const uniqueId = uniqueRaw.id ?? uniqueRaw.uniqueTournamentId ?? uniqueRaw.unique_tournament_id ??
    tournamentRaw.uniqueTournamentId ?? tournamentRaw.unique_tournament_id ?? raw.unique_tournament_id ?? null;
  const tournamentId = tournamentRaw.id ?? tournamentRaw.tournamentId ?? tournamentRaw.tournament_id ?? raw.tournament_id ?? null;
  const uniqueName = uniqueRaw.name ?? uniqueRaw.uniqueTournamentName ?? uniqueRaw.unique_tournament_name ??
    tournamentRaw.uniqueTournamentName ?? tournamentRaw.unique_tournament_name ?? "";
  const tournamentName = tournamentRaw.name ?? tournamentRaw.tournamentName ?? tournamentRaw.tournament_name ?? "";
  const uniqueSlug = uniqueRaw.slug ?? uniqueRaw.unique_tournament_slug ?? "";
  const tournamentSlug = tournamentRaw.slug ?? tournamentRaw.tournament_slug ?? "";
  const uniqueTournament = uniqueId != null ? Object.assign({}, uniqueRaw, { id:uniqueId, name:uniqueName || tournamentName, slug:uniqueSlug }) : (Object.keys(uniqueRaw).length ? uniqueRaw : undefined);
  const categoryRaw = tournamentRaw.category ?? raw.category ?? null;
  const category = typeof categoryRaw === "string" ? { name:categoryRaw } : categoryRaw;
  const sportRaw = raw.sport || raw.sports || (category && category.sport) || null;
  const statusRaw = raw.status || raw.eventStatus || raw.event_status || {};
  let statusType = statusRaw.type ?? statusRaw.status ?? raw.status_type ?? raw.statusType ?? "";
  if (!statusType && (Number(statusRaw.code ?? raw.status_code) === 100 || /^(ended|final|finished|complete|completed)$/i.test(String(statusRaw.description || statusRaw.name || "")))) statusType = "finished";
  const homeRaw = raw.homeTeam || raw.home_team || raw.home || raw.team_home || null;
  const awayRaw = raw.awayTeam || raw.away_team || raw.away || raw.team_away || null;
  const homeScoreRaw = raw.homeScore ?? raw.home_score ?? raw.homeResult ?? raw.home_result ?? null;
  const awayScoreRaw = raw.awayScore ?? raw.away_score ?? raw.awayResult ?? raw.away_result ?? null;
  let startTimestamp = raw.startTimestamp ?? raw.start_timestamp ?? raw.timestamp ?? raw.eventTimestamp ?? raw.event_timestamp ?? null;
  if (startTimestamp == null) {
    const timeText = raw.startTime ?? raw.start_time ?? raw.date ?? raw.startDate ?? raw.start_date ?? "";
    const ms = Date.parse(String(timeText));
    if (Number.isFinite(ms)) startTimestamp = Math.floor(ms / 1000);
  }
  const normalized = Object.assign({}, raw, {
    id: raw.id ?? raw.eventId ?? raw.event_id ?? raw.gameId ?? raw.game_id ?? null,
    startTimestamp: Number(startTimestamp) || 0,
    status: Object.assign({}, statusRaw, { type:String(statusType || "").trim() }),
    homeTeam: ssSofaNormalizeTeam(homeRaw),
    awayTeam: ssSofaNormalizeTeam(awayRaw),
    homeScore: ssSofaNormalizeScore(homeScoreRaw),
    awayScore: ssSofaNormalizeScore(awayScoreRaw),
    tournament: Object.assign({}, tournamentRaw, {
      id: tournamentId,
      name: tournamentName || uniqueName,
      slug: tournamentSlug,
      category,
      uniqueTournament
    }),
    season: raw.season || raw.seasonInfo || raw.season_info || null,
    __bbSofaSourceShape: (raw.homeTeam || raw.awayTeam) ? "native_camel" : "normalized_or_snake"
  });
  if (sportRaw && !normalized.sport) normalized.sport = sportRaw;
  if (trustedBasketballTeamId != null && String(trustedBasketballTeamId).trim())
    normalized.__bbTrustedBasketballTeamId = String(trustedBasketballTeamId).trim();
  return normalized;
}

function injuryOpponentBoostMultiplier(injMult, factor) {
  if (injMult == null || injMult === "") return 1;
  const inj = Number(injMult);
  const f = Number(factor);
  if (!(inj < 1) || !Number.isFinite(inj) || !Number.isFinite(f)) return 1;
  return 1 + Math.min(0.2, (1 - inj) * f);
}

const TUNABLE_PARAM_REGISTRY = {
  h2hFactor: {
    value: 1.0,
    min: 0.5,
    max: 1.0,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1", "team_a", "team_b"],
    description: "Overall H2H blend scaling factor applied on top of getH2HWeight's output",
    lastVerifiedAt: null},
  h2hMaxWeight: {
    value: 0.35,
    min: 0.35,
    max: 0.35,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "Fixed H2H blend weight: 35% when sufficient H2H data exists",
    lastVerifiedAt: null},
  h2hTierInsufficientPenalty: {
    value: 0.55,
    min: 0.3,
    max: 0.9,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "getH2HWeight multiplier applied when sampleTier is 'insufficient'",
    lastVerifiedAt: null},
  h2hTierThinPenalty: {
    value: 0.85,
    min: 0.5,
    max: 1.0,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "getH2HWeight multiplier applied when sampleTier is 'thin'",
    lastVerifiedAt: null},
  h2hDivergenceThreshold: {
    value: 0.12,
    min: 0.05,
    max: 0.3,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description:
      "getH2HWeight relative-divergence threshold above which the divergence penalty kicks in",
    lastVerifiedAt: null},
  h2hDivergenceSlope: {
    value: 2.5,
    min: 0.5,
    max: 5.0,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "getH2HWeight slope applied to divergence beyond h2hDivergenceThreshold",
    lastVerifiedAt: null},
  h2hInjuryRiskSlope: {
    value: 1.5,
    min: 0.5,
    max: 3.0,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "getH2HWeight slope applied to injury-gap risk in the context penalty",
    lastVerifiedAt: null},
  h2hVolRiskSlope: {
    value: 0.4,
    min: 0.1,
    max: 1.0,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "getH2HWeight slope applied to volatility-ratio risk in the context penalty",
    lastVerifiedAt: null},
  h2hBlowoutGapThreshold: {
    value: 15,
    min: 8,
    max: 25,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "getH2HWeight point-gap threshold above which the blowout-risk penalty applies",
    lastVerifiedAt: null},
  h2hBlowoutRisk: {
    value: 0.2,
    min: 0.05,
    max: 0.4,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description:
      "getH2HWeight fixed risk deduction applied when blowoutGap exceeds h2hBlowoutGapThreshold",
    lastVerifiedAt: null},
  h2hPaceRisk: {
    value: 0.15,
    min: 0.05,
    max: 0.35,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "getH2HWeight fixed risk deduction applied when paceGapRisk is true",
    lastVerifiedAt: null},
  pickBlowoutGapThreshold: {
    value: 15,
    min: 8,
    max: 25,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1", "team_a", "team_b", "h1_team_a", "h1_team_b"],
    description: "Projection blowout-gap threshold used by the final pick eligibility gate, independently of H2H risk weighting.",
    lastVerifiedAt: null},
  pickBlowoutThresholdMult: {
    value: 1.15,
    min: 1.0,
    max: 1.5,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1", "team_a", "team_b", "h1_team_a", "h1_team_b"],
    description: "Final pick threshold multiplier when projected game gap exceeds pickBlowoutGapThreshold.",
    lastVerifiedAt: null},
  trapVolRatioThreshold: {
    value: 1.15,
    min: 1.0,
    max: 2.0,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "detectTrap: minimum volatility ratio required to flag a moderate-edge caution",
    lastVerifiedAt: null},
  trapEdgePctMin: {
    value: 0.02,
    min: 0.0,
    max: 0.1,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description:
      "detectTrap: lower bound of the edge-pct band that counts as a moderate-edge caution",
    lastVerifiedAt: null},
  trapEdgePctMax: {
    value: 0.06,
    min: 0.02,
    max: 0.2,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description:
      "detectTrap: upper bound of the edge-pct band that counts as a moderate-edge caution",
    lastVerifiedAt: null},
  h2hLookbackSeasons: {
    value: 4,
    min: 1,
    max: 6,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "How many prior seasons of H2H games to fetch (fetchH2HCore lookbackYears)",
    lastVerifiedAt: null},
  recencyWeights: {
    value: [1.35, 1.20, 1.05, 0.90, 0.75, 0.60, 0.45, 0.35, 0.25, 0.16],
    min: null,
    max: null,
    type: "weight_vector",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "Last-5-only equal-per-game input policy; no longer recency horizon is configured",
    lastVerifiedAt: null},
  h2hContextFloor: {
    value: 0.2,
    min: 0,
    max: 1,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "Floor for H2H context weight after injury/vol/blowout haircuts",
    lastVerifiedAt: null},
  halfShareH1: {
    value: 0.5,
    min: 0.2,
    max: 0.8,
    type: "scalar",
    scope: "global",
    appliesTo: ["h1"],
    description: "H1 share of full-game projection prior",
    lastVerifiedAt: null},
  teamWeightBase: {
    value: 0.5,
    min: 0.5,
    max: 0.5,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1", "team_a", "team_b"],
    description:
      "Fixed 50/50 offense (scored) vs defense (opponent allowed) blend; runtime ignores dynamic tuning",
    lastVerifiedAt: null},
  injuryOppBoostFactor: {
    value: 0.2,
    min: 0.0,
    max: 0.5,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description:
      "How much an injured team's opponent projection increases (INJURY_OPPONENT_BOOST_FACTOR)",
    lastVerifiedAt: null},
  injuryUsageRedistribution: {
    value: 0.3,
    min: 0.0,
    max: 0.6,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description:
      "fetchInjuryMeta: fraction of an injured player's lost production assumed recaptured by teammates' usage bump, applied before the maxInjCap",
    lastVerifiedAt: null},
  underEdgeFactor: {
    value: 1.0,
    min: 1.0,
    max: 2.5,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1", "team_a", "team_b", "h1_team_a", "h1_team_b"],
    description:
      "Compatibility-only legacy setting; the active calculation returns a neutral multiplier and applies the protected additive +2.0 Under threshold instead.",
    lastVerifiedAt: null},
  paceClampMinNbaNcaa: {
    value: 0.65,
    min: 0.5,
    max: 0.9,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description:
      "Lower pace clamp bound for NBA/NCAA-tier leagues (getEffectivePaceClamp wide.min)",
    lastVerifiedAt: null},
  paceClampMaxNbaNcaa: {
    value: 1.35,
    min: 1.1,
    max: 1.5,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description:
      "Upper pace clamp bound for NBA/NCAA-tier leagues (getEffectivePaceClamp wide.max)",
    lastVerifiedAt: null},
  paceClampMinOther: {
    value: 0.7,
    min: 0.5,
    max: 0.9,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "Lower pace clamp bound for non-NBA/NCAA leagues",
    lastVerifiedAt: null},
  paceClampMaxOther: {
    value: 1.3,
    min: 1.1,
    max: 1.5,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "Upper pace clamp bound for non-NBA/NCAA leagues",
    lastVerifiedAt: null},
  advancedBlendWeight: {
    value: 0.0,
    min: 0.0,
    max: 1.0,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft"],
    description:
      "Weight given to the ESPN-boxscore-derived pace/ortg/drtg blend vs. the points-path projection. H1 is points-only and does not consume this parameter.",
    lastVerifiedAt: null},
  gradeBandB: {
    value: 0.02,
    min: 0.0,
    max: 0.08,
    type: "scalar",
    scope: "global",
    appliesTo: [
      "ft",
      "h1",
      "team_a",
      "team_b",
      "winner"],
    description: "Probability points above the price break-even where grade B starts",
    lastVerifiedAt: null},
  gradeBandA: {
    value: 0.05,
    min: 0.02,
    max: 0.12,
    type: "scalar",
    scope: "global",
    appliesTo: [
      "ft",
      "h1",
      "team_a",
      "team_b",
      "winner"],
    description: "Probability points above the price break-even where grade A starts",
    lastVerifiedAt: null},
  advBetaOffense: {
    value: 1.0,
    min: 0.25,
    max: 1.5,
    type: "scalar",
    scope: "league",
    appliesTo: ["ft"],
    description: "ESPN advanced-ratings offense weight used by the FT advanced path. H1 is points-only.",
    lastVerifiedAt: null},
  advBetaDefense: {
    value: 1.0,
    min: 0.25,
    max: 1.5,
    type: "scalar",
    scope: "league",
    appliesTo: ["ft"],
    description: "ESPN advanced-ratings opponent-defense weight used by the FT advanced path. H1 is points-only.",
    lastVerifiedAt: null},
  edgeMult: {
    value: 1.0,
    min: 1.0,
    max: 1.0,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "Protected no-op. Edge scaling is disabled so thresholds and fitted probabilities use the raw projection edge.",
    lastVerifiedAt: null},
  injuryMult: {
    value: 1.0,
    min: 0.5,
    max: 1.5,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1"],
    description: "Optional extra injury-impact scale. Default 1.0 is a no-op. Audit #7.",
    lastVerifiedAt: null},
  teamVolScale: {
    value: 0.7071067811865476,
    min: 0.7071067811865476,
    max: 0.7071067811865476,
    type: "scalar",
    scope: "global",
    appliesTo: ["team_a", "team_b", "h1_team_a", "h1_team_b"],
    description:
      "Protected fixed conversion from full-game total SD to team-level SD (1/sqrt(2)).",
    lastVerifiedAt: null},
  edgeFTPointThreshold: {
    value: 5.0,
    min: 2.0,
    max: 15.0,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft"],
    description: "Point edge threshold required for FT picks",
    lastVerifiedAt: null},
  edgeH1PointThreshold: {
    value: 6.0,
    min: 2.0,
    max: 15.0,
    type: "scalar",
    scope: "global",
    appliesTo: ["h1"],
    description: "Point edge threshold required for 1H picks",
    lastVerifiedAt: null},
  edgeTeamPointThreshold: {
    value: 8.0,
    min: 3.0,
    max: 20.0,
    type: "scalar",
    scope: "global",
    appliesTo: ["team_a", "team_b"],
    description: "Point edge threshold required for Team Total picks",
    lastVerifiedAt: null},
  edgeWinnerPointThreshold: {
    value: 5.0,
    min: 1.0,
    max: 20.0,
    type: "scalar",
    scope: "global",
    appliesTo: ["winner"],
    description:
      "Margin-projection point threshold (vs. combined margin volatility) required before a Winner pick is made",
    lastVerifiedAt: null},
  maxVolRatioOver: {
    value: 1.5, min: 1.0, max: 3.0, type: "scalar", scope: "global",
    appliesTo: ["ft", "h1", "team_a", "team_b"],
    description: "Volatility-ratio cap above which an Over is forced to NO PLAY (applyBBMarketGate). Provisional - validate on settled data.",
    lastVerifiedAt: null},
  fatigueShortRestPenalty: {
    value: -1.0,
    min: -4.0,
    max: 0,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1", "team_a", "team_b"],
    description: "Point signal (per team, before market scaling) for 1 day rest after a short previous gap. Live-wired in buildTeamMarketIntelSignal.",
    lastVerifiedAt: null},
  fatigueMarketScale: {
    value: 1,
    min: 0.1,
    max: 1.0,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1", "team_a", "team_b", "h1_team_a", "h1_team_b"],
    marketOverrides: {
      ft: { value: 1, lastVerifiedAt: null },
      h1: { value: 0.5, lastVerifiedAt: null },
      team_a: { value: 0.5, lastVerifiedAt: null },
      team_b: { value: 0.5, lastVerifiedAt: null },
      h1_team_a: { value: 0.5, lastVerifiedAt: null },
      h1_team_b: { value: 0.5, lastVerifiedAt: null }
    },
    lastVerifiedAt: null},
  fatigueB2BPenalty: {
    value: -2.5,
    min: -6.0,
    max: 0,
    type: "scalar",
    scope: "global",
    appliesTo: ["ft", "h1", "team_a", "team_b", "h1_team_a", "h1_team_b"],
    description:
      "Point signal applied by buildTeamMarketIntelSignal when a team has under 1 day of rest (back-to-back); market scaling is resolved centrally by getFatigueMarketScale.",
    lastVerifiedAt: null},
  injuryOppBoostFactor_NOTE: null};

function bbClampRegistryValue(key, value) {
  const entry = TUNABLE_PARAM_REGISTRY[key];
  if (!entry || entry.type !== "scalar") return value;
  const hasRange = bbStrictFinite(entry.min) && bbStrictFinite(entry.max);
  const n = bbStrictFinite(value) ? Number(value) : NaN;
  if (!Number.isFinite(n)) {
    const fallback = bbStrictFinite(entry.value) ? Number(entry.value) : (bbStrictFinite(entry.min) ? Number(entry.min) : NaN);
    if (!Number.isFinite(fallback)) return NaN;
    return hasRange ? Math.min(Number(entry.max), Math.max(Number(entry.min), fallback)) : fallback;
  }
  if (!hasRange) return n;
  return Math.min(Number(entry.max), Math.max(Number(entry.min), n));
}

function bbNormalizeGradeLabel(value) {
  var g = String(value == null ? "" : value).trim().toUpperCase();
  if (/^(?:C[+-]?|D[+-]?)$/.test(g)) return "C";
  if (/^A[+-]?$/.test(g)) return "A";
  if (/^B[+-]?$/.test(g)) return "B";
  return "UNRATED";
}

function bbCanonicalPredictionGrade(p) {
  if (!p || typeof p !== "object") return "UNRATED";
  const valid = function (v) { const g = bbNormalizeGradeLabel(v); return g === "A" || g === "B" || g === "C" ? g : ""; };
  if (p.confidenceFinalized === true) {
    const finalRaw = String(p.finalConfidenceGrade == null ? "" : p.finalConfidenceGrade).trim();
    const finalGrade = valid(finalRaw);
    if (finalGrade) return finalGrade;
    if (finalRaw) return "UNRATED";
  }
  const display = String(p.confidenceDisplay == null ? "" : p.confidenceDisplay).trim().toUpperCase();
  const confidence = String(p.confidence == null ? "" : p.confidence).trim().toUpperCase();
  if (p.confidenceFinalized !== true && display === "UNRATED" && !/^[ABC][+-]?$/.test(confidence)) return "UNRATED";
  const fields = ["finalConfidenceGrade", "confidenceGrade", "grade", "confidence", "confidenceDisplay"];
  for (let i = 0; i < fields.length; i++) { const g = valid(p[fields[i]]); if (g) return g; }
  return "UNRATED";
}

function bbSetFinalConfidenceGrade(p, value) {
  if (!p || typeof p !== "object") return "UNRATED";
  if (bbStrictFinite(p.winProbability)) {
    var _pushForDecisive = bbStrictFinite(p.pushProbability) ? Number(p.pushProbability) : 0;
    p.decisiveWinProbability = bbConditionalWinProbability(Number(p.winProbability), _pushForDecisive);
  } else {
    p.decisiveWinProbability = NaN;
  }
  var normalized = bbNormalizeGradeLabel(value);
  var grade = ["A", "B", "C"].includes(normalized) ? normalized : "UNRATED";
  p.confidenceFinalized = true;
  p.finalConfidenceGrade = grade;
  p.confidence = grade === "UNRATED" ? null : grade;
  p.confidenceGrade = grade;
  p.confidenceDisplay = grade;
  p.grade = grade;
  return grade;
}

const LOCK_MIN_HOLDOUT_DECISIVE = 100;

const LOCK_MIN_HOLDOUT_WINRATE = 0.55;

const LOCK_MAX_OVERFIT_GAP = 0.08;

const LOCK_MIN_SIGNIFICANCE_P = 0.05;

const LOCK_NULL_WINRATE = 0.5238;

function _lockEvidenceSignificance(decisive, winRate, nullRate) {
  const n = bbStrictFinite(decisive) ? Number(decisive) : 0;
  const p = bbStrictFinite(winRate) ? Number(winRate) : NaN;
  const p0 = bbStrictFinite(nullRate) ? Number(nullRate) : LOCK_NULL_WINRATE;
  if (n <= 0 || !bbStrictFinite(p)) return { z: null, pValue: 1, significant: false };
  const se = Math.sqrt((p0 * (1 - p0)) / n);
  if (!bbStrictFinite(se) || se <= 0) return { z: null, pValue: 1, significant: false };
  const z = (p - p0) / se;
  const pValue = _normalCdf(-z);  
  return { z, pValue, significant: pValue < LOCK_MIN_SIGNIFICANCE_P };
}

function validateLockEvidence(evalResult, opts) {
  opts = opts || {};
  const minDecisive = bbStrictFinite(opts.minDecisive)
    ? Number(opts.minDecisive)
    : LOCK_MIN_HOLDOUT_DECISIVE;
  const minWinRate = bbStrictFinite(opts.minWinRate) ? Number(opts.minWinRate) : LOCK_MIN_HOLDOUT_WINRATE;
  const maxGap = bbStrictFinite(opts.maxGap) ? Number(opts.maxGap) : LOCK_MAX_OVERFIT_GAP;
  if (!evalResult || !evalResult.holdout) {
    return { ok: false, reason: "Missing holdout evaluation" };
  }
  const h = evalResult.holdout;
  if (!h.sampleOk || h.decisive < minDecisive) {
    return {
      ok: false,
      reason: "Holdout sample too small (" + (h.decisive || 0) + "/" + minDecisive + " decisive)"};
  }
  if (h.winRate < minWinRate) {
    return {
      ok: false,
      reason:
        "Holdout win rate " +
        (h.winRate * 100).toFixed(1) +
        "% below minimum " +
        (minWinRate * 100).toFixed(1) +
        "%"};
  }
  const _sig = _lockEvidenceSignificance(h.decisive, h.winRate, opts.nullWinRate);
  if (!_sig.significant) {
    return {
      ok: false,
      reason:
        "Holdout win rate not statistically significant vs breakeven (p=" +
        (bbStrictFinite(_sig.pValue) ? _sig.pValue.toFixed(3) : "n/a") +
        ", need p<" +
        LOCK_MIN_SIGNIFICANCE_P +
        ")"};
  }
  if (evalResult.overfitSuspect || (evalResult.gap != null && evalResult.gap > maxGap)) {
    return {
      ok: false,
      reason:
        "Overfit suspect (train−holdout gap " + ((evalResult.gap || 0) * 100).toFixed(1) + " pts)"};
  }
  if (!(evalResult.searchScore > 0)) {
    return { ok: false, reason: "searchScore is zero — config rejected by evaluation guards" };
  }
  return { ok: true };
}

function testConfigurationSignificance(challengerRecord, baselineRecord, requiredZ = 1.0) {
  const nc = challengerRecord.wins + challengerRecord.losses;
  const nb = baselineRecord.wins + baselineRecord.losses;
  if (nc < 5 || nb < 5) return { significant: false, z: 0 };
  const pc = challengerRecord.wins / nc;
  const pb = baselineRecord.wins / nb;
  if (pc <= pb) return { significant: false, z: 0 };
  const pooledP = (challengerRecord.wins + baselineRecord.wins) / (nc + nb);
  if (pooledP <= 0 || pooledP >= 1) return { significant: false, z: 0 };
  const se = Math.sqrt(pooledP * (1 - pooledP) * (1 / nc + 1 / nb));
  const z = (pc - pb) / se;
  return { significant: z >= requiredZ, z, requiredZ };
}

function calculateCalibrationMetrics(evaluationResults) {
  const rows = (Array.isArray(evaluationResults) ? evaluationResults : []).filter((r) =>
    r && !r.isNoPlay && (r.win || r.loss) &&
    bbStrictFinite(r.winProbability) && Number(r.winProbability) >= 0 && Number(r.winProbability) <= 1 &&
    bbStrictFinite(r.pushProbability) && Number(r.pushProbability) >= 0 && Number(r.pushProbability) < 1 &&
    bbStrictFinite(r.lossProbability) && Number(r.lossProbability) >= 0 && Number(r.lossProbability) <= 1 &&
    Math.abs(Number(r.winProbability) + Number(r.pushProbability) + Number(r.lossProbability) - 1) <= 0.02);
  const valid = rows.map((r) => {
    const pWin = Number(r.winProbability);
    const pLoss = Number(r.lossProbability);
    const decisive = pWin + pLoss;
    return { r, conditionalWin: decisive > 0 ? pWin / decisive : NaN };
  }).filter((x) => Number.isFinite(x.conditionalWin) && x.conditionalWin >= 0 && x.conditionalWin <= 1);
  if (!valid.length) return { brier: null, ece: null, count: 0 };
  let brierSum = 0;
  const bins = Array.from({ length: 10 }, () => ({ sp: 0, so: 0, n: 0 }));
  valid.forEach(({ r, conditionalWin }) => {
    const outcome = r.win ? 1 : 0;
    const wp = conditionalWin;
    brierSum += Math.pow(wp - outcome, 2);
    const bi = Math.min(9, Math.floor(wp * 10));
    bins[bi].sp += wp; bins[bi].so += outcome; bins[bi].n++;
  });
  const brier = brierSum / valid.length;
  const ece = bins.filter((b) => b.n > 0).reduce((sum, b) => sum + (b.n / valid.length) * Math.abs(b.sp / b.n - b.so / b.n), 0);
  return { brier, ece, count: valid.length };
}

function _seededRandom(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function seededShuffle(arr, seed) {
  const rnd = _seededRandom(seed);
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function empiricalBayesShrink(groupCoeff, groupN, pooledCoeff, tau = 40) {
  if (!groupCoeff || !pooledCoeff) return groupCoeff || pooledCoeff || null;
  const n = Math.max(0, Number(groupN) || 0);
  const w = n / (n + tau);
  const out = {};
  const keys = new Set([...Object.keys(groupCoeff), ...Object.keys(pooledCoeff)]);
  keys.forEach((k) => {
    const g = bbStrictFinite(groupCoeff[k]) ? groupCoeff[k] : pooledCoeff[k];
    const p = bbStrictFinite(pooledCoeff[k]) ? pooledCoeff[k] : g;
    if (!bbStrictFinite(g) || !bbStrictFinite(p)) return;
    out[k] = w * g + (1 - w) * p;
  });
  return out;
}

function computeRMSE(evalResults) {
  const valid = (evalResults || []).filter(
    (r) =>
      r &&
      !r.isNoPlay &&
      bbStrictFinite(r.proj) &&
      bbStrictFinite(r.actual) &&
      bbStrictFinite(r.lineVal) &&
      r.lineVal !== 0,
  );
  if (!valid.length) return null;
  const sq = valid.reduce((s, r) => s + Math.pow((r.proj - r.actual) / r.lineVal, 2), 0);
  return Math.sqrt(sq / valid.length);
}

function pairedBootstrapTest(baselineWins, challengerWins, iterations = 2000, seed = 1) {
  const n = Math.min(Array.isArray(baselineWins) ? baselineWins.length : 0, Array.isArray(challengerWins) ? challengerWins.length : 0);
  if (n < 8) return { significant: false, p: 1, ciLow: 0, ciHigh: 0, n, meanDelta: 0 };
  const deltas = Array.from({ length: n }, (_, i) => Number(challengerWins[i]) - Number(baselineWins[i]));
  const meanDelta = deltas.reduce((a, b) => a + b, 0) / n;
  const rnd = _seededRandom(seed);
  const reps = Math.max(1000, Number(iterations) || 2000);
  const boot = new Array(reps);
  for (let b = 0; b < reps; b++) {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += deltas[Math.floor(rnd() * n)];
    boot[b] = sum / n;
  }
  boot.sort((a, b) => a - b);
  const ciLow = boot[Math.floor((reps - 1) * 0.025)];
  const ciHigh = boot[Math.floor((reps - 1) * 0.975)];
  let extreme = 0;
  for (let b = 0; b < reps; b++) {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += deltas[i] * (rnd() < 0.5 ? -1 : 1);
    if (Math.abs(sum / n) >= Math.abs(meanDelta)) extreme++;
  }
  const p = (extreme + 1) / (reps + 1);
  return { significant: p < 0.05 && meanDelta > 0, p, ciLow, ciHigh, n, meanDelta };
}

function buildWalkForwardFolds(sortedPicks, numFolds = 4) {
  const picks = Array.isArray(sortedPicks) ? sortedPicks : [];
  const grouped = new Map();
  picks.forEach((pick, index) => {
    const eventId = String(pick?.eventId || pick?.fixtureMeta?.eventId || pick?.snapshot?.eventId || pick?.snapshot?.fixtureMeta?.eventId || pick?.gameId || pick?.fixtureId || "").trim();
    const fallback = [pick?.eventDate || pick?.snapshot?.eventDate || "", pick?.homeTeam || pick?.teamA || "", pick?.awayTeam || pick?.teamB || "", pick?.league || ""].join("|").toLowerCase();
    const key = eventId ? "event:" + eventId : fallback.replace(/\|/g, "") ? "fallback:" + fallback : "pick:" + index;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(pick);
  });
  const events = Array.from(grouped.values());
  const n = events.length;
  if (n < 2) return [{ train: [], val: picks.slice() }];
  const minFoldVal = 15;
  const usableFolds = Math.max(1, Math.min(Math.max(1, Number(numFolds) || 4), Math.floor(n / (minFoldVal * 2))));
  const foldSize = Math.max(1, Math.floor(n / (usableFolds + 1)));
  const flatten = (groups) => groups.reduce((all, group) => all.concat(group), []);
  const folds = [];
  for (let i = 1; i <= usableFolds; i++) {
    const trainEnd = foldSize * i;
    const valEnd = i === usableFolds ? n : Math.min(n, foldSize * (i + 1));
    if (trainEnd < 10 || valEnd - trainEnd < minFoldVal) continue;
    folds.push({ train: flatten(events.slice(0, trainEnd)), val: flatten(events.slice(trainEnd, valEnd)) });
  }
  if (!folds.length) {
    const splitIdx = Math.max(1, Math.min(n - 1, Math.floor(n * 0.7)));
    folds.push({ train: flatten(events.slice(0, splitIdx)), val: flatten(events.slice(splitIdx)) });
  }
  return folds;
}

const LEAGUE_EDGE_POINT_THRESHOLDS = {
  aba: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  aba_pre: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  acb: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  albania_national_championship: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  albania_superliga: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  albania_w: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  angola_league: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  argentina_liga_argentina: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  argentina_liga_femenina: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  argentina_lnb: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  argentina_super_20: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  armenia_a_league: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  aus_big_v: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  aus_big_v_w: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  aus_nbl1_central: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  aus_nbl1_central_w: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  aus_nbl1_east: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  aus_nbl1_east_w: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  aus_nbl1_north: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  aus_nbl1_north_w: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  aus_nbl1_south: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  aus_nbl1_south_w: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  aus_nbl1_west: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  aus_nbl1_west_w: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  aus_wnbl: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  ausnbl: { ft: 5.0, h1: 4.0, h2: 4.0, team: 4.0, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 6.0, h2: 6.0, team: 6.0, h1t: 4.5, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 15.0 },  
  australia_nbl1: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  australia_nbl1_wildcard: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  australia_nbl1_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  australia_nbl_1_wildcard_women: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  austria_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  austria_super_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  austria_superliga: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  austria_superliga_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  austria_zweite: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  azerbaijan_abl: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  bahrain_premier: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  bal: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  bbl: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  bcl: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  belarus_premier: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  belarus_premier_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  belgium_beker_van_belgie: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  belgium_top: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  belgium_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  bih_1st: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  bih_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  bleague: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  bnxt: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  bolivia_libobasquet: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  bosnia_and_herzegovina_1_division_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  brazil_catarinense: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  brazil_catarinense_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  brazil_copa_super_8: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  brazil_lbf_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  brazil_nbb: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  brazil_paulista_divisao_especial_a_1: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  brazil_paulista_divisao_especial_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  bulgaria_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  bulgaria_nbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  bulgaria_super_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  bulgaria_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  canada_nbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  cba: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "C", sdFT: 16.0 },  
  cebl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  champions_league: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  chile_lnb: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  chile_lnb2: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  china_cba_club_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  china_cba_preseason: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  china_nbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  china_wcba: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  chinese_taipei_sbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  chinese_taipei_t1_league: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  chinese_taipei_wsbl_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  club_friendly: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  colombia_wplay: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  costarica_lsb: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  croatia_croatian_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  croatia_premier: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  croatia_premijer_liga_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  croatia_prva_liga: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  cuba_lsb: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  cyprus_div_a: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  cyprus_division_a_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  cyprus_super_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  czech_republic_cesky_pohar: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  czech_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  czechia_1_liga: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  denmark_bliga: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  denmark_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  dr_lnb: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  ecuador_basquetpro: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  egypt_premier: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  el_salvador_liga_mayor_de_baloncesto_femenino: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  el_salvador_lmb: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  el_salvador_lnb_tercera: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  england_slb: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  england_slb_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  england_slb_cup_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  england_slb_trophy: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  england_slb_trophy_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  england_slb_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  estonia_kml: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  estonia_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  eurocup: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  euroleague: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  fiba_ac: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  fiba_ac_w: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  fiba_asia_preq: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  fiba_eb: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  fiba_eb_q: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  fiba_eb_w: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  fiba_intercontinental_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  fiba_u20eb_a: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  fiba_u20eb_b: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  fiba_wc: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  fiba_wc_q_africa: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  fiba_wc_q_americas: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  fiba_wc_q_asia: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  fiba_wc_q_europe: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  fiba_wc_w: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  finland_1_division: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  finland_1_division_b: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  finland_1_division_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  finland_koris: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  finland_korisliiga_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  finland_suomen_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  france_coupe_de_france_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  france_leaders_cup_lnb: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  france_leaders_cup_lnb_elite_2: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  france_lfb_w: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  france_match_des_champions: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  france_match_des_champions_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  france_nationale_1: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  france_supercoupe: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  france_u21_espoirs_elite: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  gb_super_league_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  georgia_georgia_league_u22: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  georgia_super: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  georgia_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  germany_bbl_pokal_26_27: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  germany_champions_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  germany_dbbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  germany_pro_b: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  germany_proa: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  greece_a1_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  greece_cup_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  greece_elite_league: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  greece_greece_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  greece_super_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  greece_super_cup_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  greece_womens_basketball_league_1: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  guatemala_national: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  hongkong_a1: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  hungary_magyar_kupa: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  hungary_magyar_kupa_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  hungary_nb1: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  hungary_nb_i_a_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  iceland_1st: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  iceland_urvalsdeild: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  iceland_urvalsdeild_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  india_inbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  indonesia_ibl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  indonesia_ibl_all_indonesian: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_aba_liga_2: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_alpe_adria_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_asean_basketball_league: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_asia_ch_ship_w_level_i: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_asia_ch_ship_w_level_ii: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_asia_cup_qualification: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_asia_cup_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_asian_games: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_asian_games_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_aswbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_balkan_league: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_baltic_basketball_league: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_basketball_international_u18_european_challengers_women: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_basketball_supercup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_centrobasket_championship_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_champions_league_americas: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_champions_league_asia_east: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_club_friendly_games_women: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_commonwealth_games: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_commonwealth_games_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_czech_slovak_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_estonian_latvian_league: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_eurobasket_women_qualification: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_eurochallenge: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_eurocup_women: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  international_euroleague_supercup_2026: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_euroleague_women: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  international_european_north_basketball_league: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_fiba_afrobasket: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_fiba_afrobasket_qualification: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_fiba_afrobasket_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_fiba_afrocan: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_fiba_americas_league: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_fiba_americup_qualifiers: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_fiba_asia_champions_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_fiba_asia_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_fiba_europe_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_fiba_oceania_championship: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_fiba_oceania_championship_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_fiba_s_american_ch_sh: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_international_friendly_games_women: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_liga_aba_super_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_liga_sudamericana: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_olympic_games_qf: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_olympic_tournament: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  international_olympic_tournament_women: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  international_olympic_tournament_women_qualification: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  international_pan_american_games: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_pan_american_games_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_sea_games: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_south_american_championship_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_the_asian_tournament: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_u17_world_cup: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u17_world_cup_women: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u18_ec_div_a: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u18_ec_div_b: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u18_eurobasket_div_a_women: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u18_eurobasket_div_b_women: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u18_european_challengers: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u18_fiba_americup: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u18_fiba_asia_cup: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u18_next_generation_tournament: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u19_world_championship: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u19_world_championship_women: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u20_central_american_and_caribbean_games: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u20_central_american_and_caribbean_games_women: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u20_eurobasket_div_a_women: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u20_eurobasket_div_b_women: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u20_european_challengers: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u20_european_challengers_women: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u20_international_friendly_games: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_u22_torneo_interligas: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_united_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_united_league_super_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_united_youth_league: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  international_waba_liga_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_wasl_final_8: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_wasl_gulf_league: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_wasl_west_asia: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_wbbl_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  international_william_jones_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  international_world_cup_women_qualification: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  intl_friendly: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  iran_super_league: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  ireland_super_league: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  isl: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  israel_league_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  israel_national_league: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  israel_supercup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  israel_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  italy_a1_w: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  italy_a2: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  italy_a2_w: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  italy_cup_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  italy_final_eight: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  italy_serb: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  italy_serie_a2_lnp_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  italy_supercoppa: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  italy_supercoppa_lnp: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  italy_supercoppa_lnp_serie_b: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  italy_supercoppa_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  japan_b_league_one: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  japan_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  jordan_premier: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  kazakhstan_champ: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  kazakhstan_kazakhstan_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  kazakhstan_national_league: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  korea_kbl: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  korea_w: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  kosovo_superleague: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  kuwait_div1: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  latvia_lbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  latvia_lsbl_2_division_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  latvia_nbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  latvia_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  lba: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  lebanon_1st: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  lithuania_king_mindaugas_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  lithuania_moteru_lyga_division_a_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  lithuania_moteru_lyga_division_b_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  lithuania_nkl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  lithuania_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  lkl: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  luxembourg_total: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  macedonia_superleague: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  macedonia_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  mali_coupe_de_mali: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  mali_coupe_de_mali_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  malta_div1: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  malta_shield_trophy: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  malta_shield_trophy_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  mexico_cibacopa: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  mexico_lnbp: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  mexico_lnbpf_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  moldova_div1: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  moldova_divizia_nationala_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  moldova_w: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  mongolia_league: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  montenegro_i_a_zckl_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  montenegro_i_b_mckl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  montenegro_liga: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  montenegro_montenegro_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  montenegro_montenegro_cup_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  morocco_n1: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  nba: { ft: 6.0, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 9.5, h1: 7.0, h2: 7.0, team: 7.0, h1t: 5.0, qx: 7.0, q: 5.0, q1t: 3.5 }, tier: "A", sdFT: 17.5 },  
  nba_gl: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  nba_summer: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  nbl_cz: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  ncaa: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  ncaaw: { ft: 5.0, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 7.5, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.0 },  
  netherlands_basketball_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  netherlands_basketball_netherlands_super_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  netherlands_bnxt_dutch_league: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  new_zealand_tauihi_league_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  nicaragua_lsb: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  nigeria_premier: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  north_macedonia_super_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  norway_blno: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  norway_blno_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  nznbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  panama_lpb: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  paraguay_lnb: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  paraguay_lnbf: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  pba: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  peru_lnb: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  phil_mpbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  philippines_pba_on_tour: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  plk: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  poland_1liga: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  poland_blk: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  poland_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  poland_superpuchar_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  portugal_lfb_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  portugal_lpb: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  portugal_proliga: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  portugal_super_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  portugal_supertaca_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  portugal_taca: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  portugal_taca_da_liga_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  portugal_taca_de_portugal: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  portugal_taca_de_portugal_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  proa: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  prob: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  puerto_rico_bsn: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  puerto_rico_bsnf: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  qatar_league: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  republic_of_korea_kbl_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  romania_cup_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  romania_cupa_romaniei: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  romania_liga_i: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  romania_ln: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  romania_supercupa: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  romania_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  russia_premier_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  russia_russian_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  russia_super: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  rwanda: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  safrica_bnl: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  saudi_league: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  saudi_league_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  senegal_n1: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  serbia_1_zls_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  serbia_2_mls: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  serbia_2_zls_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  serbia_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  serbia_kls: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  serbia_serbian_cup_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  serbia_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  singapore_nbl: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  slovakia_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  slovakia_extraliga_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  slovakia_sbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  slovenia_1_skl_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  slovenia_1a: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  slovenia_pokal: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  slovenia_superpokal: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  slovenia_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  spain_copa_de_la_reina_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  spain_copa_del_rey_2026: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  spain_liga_femenina: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  spain_liga_femenina_2_women: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  spain_liga_femenina_challenge_women: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  spain_primera: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  spain_segunda: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  spain_supercopa: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  spain_supercopa_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  sweden_sbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  sweden_sbl_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  sweden_superettan: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  sweden_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  swiss_sbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  swiss_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  switzerland_nlb: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  switzerland_swiss_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  switzerland_swiss_cup_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  taipei_tpbl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  thailand_tbl: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  tunisia_champ: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  turkey_bsl: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  turkey_kbsl: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  turkey_tb2l: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  turkey_tbl: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  turkiye_cup_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  turkiye_federation_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  turkiye_super_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  turkiye_super_cup_women: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  turkiye_turkiye_kupasi: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  uae_national_league: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  ukraine_acbu_superleague: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  ukraine_fbu_superleague: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  ukraine_superleague: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  united_league: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.0, h1: 5.0, h2: 5.5, team: 5.0, h1t: 3.5, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.0 },  
  uruguay_lfb_w: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  uruguay_liga_de_ascenso: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  uruguay_lub: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  usa_college_basketball_crown: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  usa_college_basketball_invitational: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  usa_college_insider_tournament: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  usa_national_invitation_tournament: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  usa_nba_cup_2026: { ft: 6.0, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 9.5, h1: 7.0, h2: 7.0, team: 7.0, h1t: 5.0, qx: 7.0, q: 5.0, q1t: 3.5 }, tier: "A", sdFT: 17.5 },  
  usa_nba_g_league_tip_off_tournament: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  usa_nba_preseason: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  usa_ncaa_division_i_national_championship: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  usa_ncaa_division_i_national_championship_women: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  usa_ncaa_division_iii_national_championship: { ft: 6.0, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.5, h1: 6.5, h2: 7.0, team: 6.5, h1t: 5.0, qx: 7.0, q: 4.5, q1t: 3.5 }, tier: "C", sdFT: 17.0 },  
  usa_the_basketball_classic: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  usa_wnba_commissioners_cup: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  usa_women_s_basketball_invitation_tournament: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  usa_womens_basketball_invitational: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  usa_womens_national_invitation_tournament: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  uzbekistan_super: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  venezuela_sl: { ft: 5.0, h1: 3.5, h2: 4.0, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 2.0, strong: { ft: 8.0, h1: 5.5, h2: 6.0, team: 5.5, h1t: 4.0, qx: 6.0, q: 4.0, q1t: 3.0 }, tier: "C", sdFT: 14.5 },  
  vietnam_vba: { ft: 5.5, h1: 4.0, h2: 4.0, team: 4.0, h1t: 3.0, qx: 3.0, q: 3.0, q1t: 2.0, strong: { ft: 9.0, h1: 6.5, h2: 6.5, team: 6.5, h1t: 4.5, qx: 6.5, q: 4.5, q1t: 3.5 }, tier: "D", sdFT: 16.0 },  
  wnba: { ft: 4.5, h1: 3.5, h2: 3.5, team: 3.5, h1t: 2.5, qx: 2.5, q: 2.5, q1t: 1.5, strong: { ft: 7.5, h1: 5.5, h2: 5.5, team: 5.5, h1t: 4.0, qx: 5.5, q: 3.5, q1t: 2.5 }, tier: "B", sdFT: 13.5 },  
  wnba_pre: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  unknown: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 },  
  default: { ft: 6.5, h1: 4.5, h2: 4.5, team: 4.5, h1t: 3.5, qx: 3.0, q: 3.0, q1t: 2.5, strong: { ft: 10.0, h1: 7.0, h2: 7.5, team: 7.0, h1t: 5.0, qx: 7.5, q: 5.0, q1t: 3.5 }, tier: "E", sdFT: 18.0 }};

const BB_PROTECTED_EDGE_POLICY = (function () {
  const deep = (o) => { Object.keys(o).forEach((k) => { if (o[k] && typeof o[k] === "object") deep(o[k]); }); return Object.freeze(o); };
  return deep({
    version: "protected-edge-v1",
    overEdgeBump: 0,
    overBumpBuckets: [],
    underThresholdAdd: 2,
    maxSplitDisagreementMultiple: 1.5,  
    edgeMultMin: 1,
    edgeMultMax: 1,
    minAbsoluteEdge: 0.5,
    blowoutMultFloor: 1.15,
    blowoutGapMax: 15,
    registryFallback: { ft: 5, h1: 6, h2: 6, team: 8, winner: 5, h1team: 3.5, qext: 2 },
    recentForm: { window: 5, windowCombined: 5, minValid: 5, minValidTeam: 5, minShare: 0.6, perTeamShareVeto: false, offenceAndOpponentDefenceRequired: true, enabled: false },
    h2h: { window: BB_H2H_WINDOW, minValid: BB_H2H_MIN_MEETINGS, supportShare: BB_H2H_SUPPORT_SHARE, canVeto: true, canRescue: false, vetoOnConflict: true }});
})();

var BB_MARGIN_THRESHOLD_MIN = 7.5;

function bbMarginThresholdFloor(league) {
  var lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "default") : String(league || "default").toLowerCase().trim();
  var row = LEAGUE_EDGE_POINT_THRESHOLDS[lk] || LEAGUE_EDGE_POINT_THRESHOLDS.default || {};
  var ft = Number(row.ft);
  if (!(Number.isFinite(ft) && ft > 0)) ft = Number((LEAGUE_EDGE_POINT_THRESHOLDS.default || {}).ft);
  var reg = Number(BB_PROTECTED_EDGE_POLICY && BB_PROTECTED_EDGE_POLICY.registryFallback && BB_PROTECTED_EDGE_POLICY.registryFallback.winner) || 5;
  return Math.max(BB_MARGIN_THRESHOLD_MIN, reg, Number.isFinite(ft) && ft > 0 ? ft : 0);
}

function _bbLeagueFtEdge(league) {
  var lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "default") : String(league || "default").toLowerCase().trim();
  var row = LEAGUE_EDGE_POINT_THRESHOLDS[lk] || LEAGUE_EDGE_POINT_THRESHOLDS.default || {};
  var ft = Number(row.ft);
  if (!(Number.isFinite(ft) && ft > 0)) ft = Number((LEAGUE_EDGE_POINT_THRESHOLDS.default || {}).ft);
  return Number.isFinite(ft) && ft > 0 ? ft : 5;
}

function bbHandicapThresholdFloor(league) { return Math.ceil(_bbLeagueFtEdge(league) * 1.25 * 2) / 2 + 2; }

let LEAGUE_BASES = {
  albania_national_championship: 148,  
  argentina_liga_argentina: 158.0,  
  argentina_super_20: 175.5,  
  australia_nbl_1_wildcard_women: 145.5,  
  australia_nbl1: 174.5,  
  australia_nbl1_wildcard: 162.0,  
  australia_nbl1_women: 154.0,  
  austria_cup: 158.5,  
  austria_super_cup: 156,  
  austria_superliga_women: 130.0,  
  belgium_beker_van_belgie: 163.0,  
  bosnia_and_herzegovina_1_division_women: 136.5,  
  brazil_catarinense: 149.0,  
  brazil_catarinense_women: 121.0,  
  brazil_copa_super_8: 171.0,  
  brazil_paulista_divisao_especial_a_1: 155.0,  
  brazil_paulista_divisao_especial_women: 128.0,  
  bulgaria_cup: 171.0,  
  bulgaria_super_cup: 158,  
  canada_nbl: 212.5,  
  china_cba_club_cup: 181.5,  
  china_cba_preseason: 169.5,  
  chinese_taipei_sbl: 152.0,  
  chinese_taipei_t1_league: 196.0,  
  chinese_taipei_wsbl_women: 132.0,  
  croatia_croatian_cup: 163.5,  
  croatia_premijer_liga_women: 144.0,  
  croatia_prva_liga: 160.5,  
  cyprus_division_a_women: 134,  
  cyprus_super_cup: 154,  
  czech_republic_cesky_pohar: 168.0,  
  czechia_1_liga: 162.0,  
  el_salvador_liga_mayor_de_baloncesto_femenino: 128,  
  el_salvador_lnb_tercera: 148,  
  england_slb_cup: 170.0,  
  england_slb_cup_women: 161.0,  
  england_slb_trophy: 169.5,  
  england_slb_trophy_women: 149.0,  
  finland_1_division: 163.0,  
  finland_1_division_b: 171.5,  
  finland_1_division_women: 130.5,  
  finland_korisliiga_women: 148.0,  
  finland_suomen_cup: 166.5,  
  france_coupe_de_france_women: 137.5,  
  france_leaders_cup_lnb: 170.0,  
  france_leaders_cup_lnb_elite_2: 170.5,  
  france_match_des_champions: 162,  
  france_match_des_champions_women: 128.5,  
  france_nationale_1: 159.5,  
  france_supercoupe: 164.0,  
  france_u21_espoirs_elite: 160.0,  
  georgia_georgia_league_u22: 150,  
  germany_bbl_pokal_26_27: 166.5,  
  germany_champions_cup: 168,  
  germany_pro_b: 159.5,  
  greece_cup_women: 144.0,  
  greece_elite_league: 157.0,  
  greece_greece_cup: 156.5,  
  greece_super_cup: 158.0,  
  greece_super_cup_women: 140,  
  greece_womens_basketball_league_1: 147.0,  
  hungary_magyar_kupa: 156.0,  
  hungary_magyar_kupa_women: 148.5,  
  hungary_nb_i_a_women: 146.0,  
  indonesia_ibl_all_indonesian: 134.5,  
  international_aba_liga_2: 160.5,  
  international_alpe_adria_cup: 176.5,  
  international_asean_basketball_league: 164.5,  
  international_asia_ch_ship_w_level_i: 137.0,  
  international_asia_ch_ship_w_level_ii: 131.5,  
  international_asia_cup_qualification: 153.5,  
  international_asia_cup_women: 148.0,  
  international_asian_games: 152.0,  
  international_asian_games_women: 146.0,  
  international_aswbl: 123.5,  
  international_balkan_league: 160.5,  
  international_baltic_basketball_league: 155.0,  
  international_basketball_supercup: 172.0,  
  international_basketball_international_u18_european_challengers_women: 119.0,  
  international_centrobasket_championship_women: 142.0,  
  international_champions_league_americas: 169.0,  
  international_champions_league_asia_east: 177.0,  
  international_club_friendly_games_women: 140,  
  international_commonwealth_games: 152.0,  
  international_commonwealth_games_women: 140.5,  
  international_czech_slovak_cup: 170.0,  
  international_estonian_latvian_league: 169.0,  
  international_eurobasket_women_qualification: 142.0,  
  international_eurochallenge: 157.5,  
  international_eurocup_women: 143.0,  
  international_euroleague_supercup_2026: 158,  
  international_euroleague_women: 142.5,  
  international_european_north_basketball_league: 169.0,  
  international_fiba_afrobasket: 148.0,  
  international_fiba_afrobasket_qualification: 156,  
  international_fiba_afrobasket_women: 132.0,  
  international_fiba_afrocan: 130.0,  
  international_fiba_americas_league: 165.5,  
  international_fiba_americup_qualifiers: 152.5,  
  international_fiba_asia_champions_cup: 158,  
  international_fiba_asia_cup: 161.0,  
  international_fiba_europe_cup: 163.0,  
  international_fiba_oceania_championship: 156,  
  international_fiba_oceania_championship_women: 140,  
  international_fiba_s_american_ch_sh: 143.5,  
  international_international_friendly_games_women: 140,  
  international_liga_aba_super_cup: 156.5,  
  international_liga_sudamericana: 152.5,  
  international_olympic_games_qf: 156,  
  international_olympic_tournament: 172.0,  
  international_olympic_tournament_women: 146.5,  
  international_olympic_tournament_women_qualification: 137.5,  
  international_pan_american_games: 150.0,  
  international_pan_american_games_women: 135.5,  
  international_sea_games: 150.5,  
  international_south_american_championship_women: 127.0,  
  international_the_asian_tournament: 177.5,  
  international_u17_world_cup: 166.0,  
  international_u17_world_cup_women: 127.0,  
  international_u18_ec_div_a: 147.5,  
  international_u18_ec_div_b: 147.5,  
  international_u18_eurobasket_div_a_women: 125.5,  
  international_u18_eurobasket_div_b_women: 131.0,  
  international_u18_european_challengers: 144.0,  
  international_u18_fiba_americup: 156.0,  
  international_u18_fiba_asia_cup: 148.5,  
  international_u18_next_generation_tournament: 175.0,  
  international_u19_world_championship: 156.5,  
  international_u19_world_championship_women: 139.5,  
  international_u20_central_american_and_caribbean_games: 153.0,  
  international_u20_central_american_and_caribbean_games_women: 125.0,  
  international_u20_eurobasket_div_a_women: 136.5,  
  international_u20_eurobasket_div_b_women: 131.5,  
  international_u20_european_challengers: 143.0,  
  international_u20_european_challengers_women: 130.0,  
  international_u20_international_friendly_games: 150,  
  international_u22_torneo_interligas: 149.0,  
  international_united_cup: 169.0,  
  international_united_league_super_cup: 164.0,  
  international_united_youth_league: 148,  
  international_waba_liga_women: 140.5,  
  international_wasl_final_8: 175.0,  
  international_wasl_gulf_league: 168.0,  
  international_wasl_west_asia: 168.5,  
  international_wbbl_women: 147.5,  
  international_william_jones_cup: 159.0,  
  international_world_cup_women_qualification: 144.0,  
  israel_league_cup: 165.0,  
  israel_national_league: 171.0,  
  israel_supercup: 166,  
  italy_cup_women: 137.5,  
  italy_final_eight: 170.5,  
  italy_serie_a2_lnp_cup: 161.5,  
  italy_supercoppa: 169.5,  
  italy_supercoppa_lnp: 167.0,  
  italy_supercoppa_lnp_serie_b: 150,  
  italy_supercoppa_women: 129.0,  
  japan_b_league_one: 164.5,  
  kazakhstan_kazakhstan_cup: 148.5,  
  kazakhstan_national_league: 159.5,  
  latvia_lsbl_2_division_women: 124,  
  latvia_nbl: 169.0,  
  lithuania_king_mindaugas_cup: 172.0,  
  lithuania_moteru_lyga_division_a_women: 136,  
  lithuania_moteru_lyga_division_b_women: 128,  
  lithuania_nkl: 169.5,  
  mali_coupe_de_mali: 148,  
  mali_coupe_de_mali_women: 130,  
  malta_shield_trophy: 150,  
  malta_shield_trophy_women: 136,  
  mexico_lnbpf_women: 160.5,  
  moldova_divizia_nationala_women: 123.0,  
  montenegro_i_a_zckl_women: 146.0,  
  montenegro_i_b_mckl: 151.5,  
  montenegro_montenegro_cup: 166.0,  
  montenegro_montenegro_cup_women: 136,  
  netherlands_basketball_cup: 166.0,  
  netherlands_basketball_netherlands_super_cup: 156,  
  netherlands_bnxt_dutch_league: 160.0,  
  new_zealand_tauihi_league_women: 163.0,  
  north_macedonia_super_cup: 152,  
  philippines_pba_on_tour: 195.0,  
  poland_cup: 168.0,  
  poland_superpuchar_women: 138,  
  portugal_super_cup: 160,  
  portugal_supertaca_women: 142,  
  portugal_taca_da_liga_women: 142,  
  portugal_taca_de_portugal: 169.0,  
  portugal_taca_de_portugal_women: 139.0,  
  republic_of_korea_kbl_cup: 170.0,  
  romania_cup_women: 139.0,  
  romania_cupa_romaniei: 167.5,  
  romania_liga_i: 150,  
  romania_supercupa: 156,  
  russia_russian_cup: 160,  
  serbia_1_zls_women: 149.0,  
  serbia_2_mls: 166.0,  
  serbia_2_zls_women: 134.5,  
  serbia_cup: 167.5,  
  serbia_serbian_cup_women: 134,  
  slovakia_cup: 169.5,  
  slovakia_extraliga_women: 134.5,  
  slovenia_1_skl_women: 135.0,  
  slovenia_pokal: 171.0,  
  slovenia_superpokal: 156,  
  spain_copa_de_la_reina_women: 140.5,  
  spain_copa_del_rey_2026: 176.5,  
  spain_liga_femenina_2_women: 138,  
  spain_liga_femenina_challenge_women: 138.5,  
  spain_supercopa: 181.0,  
  spain_supercopa_women: 139.5,  
  sweden_sbl_women: 151.0,  
  sweden_superettan: 165.5,  
  switzerland_nlb: 150.0,  
  switzerland_swiss_cup: 163.5,  
  switzerland_swiss_cup_women: 147.5,  
  turkiye_cup_women: 154.5,  
  turkiye_federation_cup: 145.0,  
  turkiye_super_cup: 168,  
  turkiye_super_cup_women: 150,  
  turkiye_turkiye_kupasi: 169.0,  
  ukraine_acbu_superleague: 159.0,  
  ukraine_fbu_superleague: 151.0,  
  uruguay_liga_de_ascenso: 156.5,  
  usa_college_basketball_crown: 156.5,  
  usa_college_basketball_invitational: 153.5,  
  usa_college_insider_tournament: 146.5,  
  usa_national_invitation_tournament: 151.0,  
  usa_nba_cup_2026: 233.5,  
  usa_nba_g_league_tip_off_tournament: 234.0,  
  usa_nba_preseason: 229.0,  
  usa_ncaa_division_i_national_championship: 149.5,  
  usa_ncaa_division_i_national_championship_women: 136.5,  
  usa_ncaa_division_iii_national_championship: 146,  
  usa_the_basketball_classic: 147.0,  
  usa_wnba_commissioners_cup: 168,  
  usa_women_s_basketball_invitation_tournament: 132.0,  
  usa_womens_basketball_invitational: 140.0,  
  usa_womens_national_invitation_tournament: 130.0,  
  nba: 230.0,  
  ncaa: 149.5,  
  nba_gl: 228.0,  
  ncaaw: 130.5,  
  wnba: 174.0,  
  wnba_pre: 158.0,  
  nba_summer: 181.0,  
  cebl: 182.5,  
  pba: 194.5,  
  phil_mpbl: 168.5,  
  cba: 178.5,  
  china_nbl: 182.5,  
  taipei_tpbl: 191.5,  
  bleague: 163.0,  
  korea_kbl: 157.0,  
  indonesia_ibl: 160.5,  
  ausnbl: 183.5,  
  aus_nbl1_east: 167.0,  
  aus_nbl1_north: 187.5,  
  aus_nbl1_south: 183.5,  
  aus_nbl1_west: 187.5,  
  aus_nbl1_central: 176.5,  
  aus_nbl1_east_w: 150.0,  
  aus_nbl1_north_w: 159.5,  
  aus_nbl1_south_w: 158.5,  
  aus_nbl1_west_w: 165.0,  
  aus_nbl1_central_w: 145.5,  
  aus_big_v: 181.5,  
  aus_big_v_w: 145.0,  
  nznbl: 180.5,  
  puerto_rico_bsn: 183.5,  
  mexico_cibacopa: 180,
  mexico_lnbp: 170.0,  
  argentina_lnb: 161.0,  
  brazil_nbb: 161.0,  
  brazil_lbf_w: 142,
  chile_lnb: 160.5,  
  chile_lnb2: 148.5,  
  uruguay_lub: 171.0,  
  uruguay_lfb_w: 128.0,  
  venezuela_sl: 160.5,  
  el_salvador_lmb: 158.5,  
  euroleague: 172.0,  
  eurocup: 170.5,  
  champions_league: 167.0,  
  acb: 177.0,  
  lba: 170.5,  
  bbl: 168.5,  
  turkey_bsl: 167.5,  
  proa: 172.5,  
  bcl: 167.5,  
  isl: 171.5,  
  aba: 169.0,  
  bnxt: 168.0,  
  united_league: 162.5,  
  spain_primera: 162.0,  
  spain_segunda: 157.5,  
  italy_a2: 157.0,  
  italy_serb: 154.5,  
  italy_a1_w: 137.5,  
  italy_a2_w: 126.5,  
  germany_proa: 168.0,  
  prob: 165.0,  
  france_lfb_w: 141.0,  
  turkey_tbl: 161.5,  
  turkey_tb2l: 149.0,  
  lkl: 173.0,  
  plk: 170.5,  
  poland_1liga: 165.5,  
  england_slb: 171.5,  
  england_slb_w: 152.5,  
  gb_super_league_w: 146,
  serbia_kls: 173.0,  
  croatia_premier: 162.5,  
  slovenia_1a: 156,
  bih_1st: 163.5,  
  austria_superliga: 167.0,  
  austria_zweite: 158.5,  
  belgium_top: 162.5,  
  bulgaria_nbl: 170.5,  
  cyprus_div_a: 163.5,  
  nbl_cz: 170.5,  
  denmark_bliga: 173.5,  
  estonia_kml: 164.0,  
  finland_koris: 171.5,  
  georgia_super: 167.5,  
  hungary_nb1: 171.0,  
  iceland_urvalsdeild: 187.0,  
  iceland_urvalsdeild_w: 165.0,  
  iceland_1st: 172,
  latvia_lbl: 177.5,  
  lebanon_1st: 176.5,  
  portugal_lpb: 169.5,  
  portugal_proliga: 153.5,  
  portugal_taca: 169.0,  
  portugal_lfb_w: 143.5,  
  romania_ln: 171.5,  
  sweden_sbl: 175.5,  
  swiss_sbl: 167.5,  
  bal: 169,  
  rwanda: 144,
  fiba_wc: 169.0,  
  fiba_eb: 163.5,  
  fiba_u20eb_a: 147.5,  
  fiba_u20eb_b: 146.0,  
  fiba_ac: 155.0,  
  fiba_wc_q_africa: 145.0,  
  fiba_wc_q_americas: 159.5,  
  fiba_wc_q_asia: 154.5,  
  fiba_wc_q_europe: 161.5,  
  fiba_eb_q: 151.5,  
  fiba_asia_preq: 162,
  intl_friendly: 168,
  club_friendly: 172,
  aba_pre: 163.5,  
  albania_superliga: 148,
  albania_w: 128,
  argentina_liga_femenina: 134,
  armenia_a_league: 144,
  aus_wnbl: 157.0,  
  azerbaijan_abl: 142,
  belarus_premier: 156.5,  
  belarus_premier_w: 134,
  china_wcba: 162.5,  
  colombia_wplay: 157.5,  
  dr_lnb: 178.0,  
  fiba_intercontinental_cup: 182.0,  
  germany_dbbl: 140.0,  
  greece_a1_w: 147.0,  
  hongkong_a1: 152,
  iran_super_league: 157.0,  
  ireland_super_league: 148,
  jordan_premier: 160.0,  
  kazakhstan_champ: 159.5,  
  kosovo_superleague: 148,
  macedonia_superleague: 165.0,  
  macedonia_w: 130,
  moldova_div1: 150,
  moldova_w: 132,
  montenegro_liga: 169.5,  
  nigeria_premier: 146,
  norway_blno: 172.0,  
  norway_blno_w: 140.0,  
  paraguay_lnb: 156.0,  
  paraguay_lnbf: 132,
  poland_blk: 152.5,  
  puerto_rico_bsnf: 145.5,  
  russia_premier_w: 143.5,  
  russia_super: 157.0,  
  saudi_league: 148,
  saudi_league_w: 122,
  slovakia_sbl: 166.0,  
  spain_liga_femenina: 144.0,  
  turkey_kbsl: 154.5,  
  uae_national_league: 148,
  ukraine_superleague: 153.0,  
  fiba_ac_w: 136.5,  
  fiba_eb_w: 138.5,  
  fiba_wc_w: 147.0,  
  angola_league: 152,
  bahrain_premier: 146,
  belgium_w: 140,
  bih_w: 136.5,  
  bolivia_libobasquet: 159.0,  
  bulgaria_w: 134,
  costarica_lsb: 156.0,  
  cuba_lsb: 138,
  czech_w: 151.5,  
  denmark_w: 140,
  ecuador_basquetpro: 150,
  egypt_premier: 152,
  estonia_w: 130,
  georgia_w: 128,
  guatemala_national: 144,
  india_inbl: 140,
  israel_w: 149.0,  
  japan_w: 135.0,  
  korea_w: 124.0,  
  kuwait_div1: 146,
  latvia_w: 130,
  lithuania_w: 136,
  luxembourg_total: 150,
  malta_div1: 150,
  mongolia_league: 140,
  morocco_n1: 144,
  nicaragua_lsb: 146,
  panama_lpb: 148,
  peru_lnb: 148,
  qatar_league: 176.0,  
  romania_w: 140.0,  
  safrica_bnl: 132.5,  
  senegal_n1: 144,
  serbia_w: 149.0,  
  singapore_nbl: 140,
  slovenia_w: 135.0,  
  sweden_w: 151.0,  
  swiss_w: 148.5,  
  thailand_tbl: 181.5,  
  tunisia_champ: 131.5,  
  uzbekistan_super: 148,
  vietnam_vba: 170.5,  
  unknown: 160};

const LEAGUE_REGULATION_MINUTES = {
  albania_national_championship: 40,
  argentina_liga_argentina: 40,
  argentina_super_20: 40,
  australia_nbl_1_wildcard_women: 40,
  australia_nbl1: 40,
  australia_nbl1_wildcard: 40,
  australia_nbl1_women: 40,
  austria_cup: 40,
  austria_super_cup: 40,
  austria_superliga_women: 40,
  belgium_beker_van_belgie: 40,
  bosnia_and_herzegovina_1_division_women: 40,
  brazil_catarinense: 40,
  brazil_catarinense_women: 40,
  brazil_copa_super_8: 40,
  brazil_paulista_divisao_especial_a_1: 40,
  brazil_paulista_divisao_especial_women: 40,
  bulgaria_cup: 40,
  bulgaria_super_cup: 40,
  canada_nbl: 48,
  china_cba_club_cup: 40,
  china_cba_preseason: 40,
  chinese_taipei_sbl: 40,
  chinese_taipei_t1_league: 48,
  chinese_taipei_wsbl_women: 40,
  croatia_croatian_cup: 40,
  croatia_premijer_liga_women: 40,
  croatia_prva_liga: 40,
  cyprus_division_a_women: 40,
  cyprus_super_cup: 40,
  czech_republic_cesky_pohar: 40,
  czechia_1_liga: 40,
  el_salvador_liga_mayor_de_baloncesto_femenino: 40,
  el_salvador_lnb_tercera: 40,
  england_slb_cup: 40,
  england_slb_cup_women: 40,
  england_slb_trophy: 40,
  england_slb_trophy_women: 40,
  finland_1_division: 40,
  finland_1_division_b: 40,
  finland_1_division_women: 40,
  finland_korisliiga_women: 40,
  finland_suomen_cup: 40,
  france_coupe_de_france_women: 40,
  france_leaders_cup_lnb: 40,
  france_leaders_cup_lnb_elite_2: 40,
  france_match_des_champions: 40,
  france_match_des_champions_women: 40,
  france_nationale_1: 40,
  france_supercoupe: 40,
  france_u21_espoirs_elite: 40,
  georgia_georgia_league_u22: 40,
  germany_bbl_pokal_26_27: 40,
  germany_champions_cup: 40,
  germany_pro_b: 40,
  greece_cup_women: 40,
  greece_elite_league: 40,
  greece_greece_cup: 40,
  greece_super_cup: 40,
  greece_super_cup_women: 40,
  greece_womens_basketball_league_1: 40,
  hungary_magyar_kupa: 40,
  hungary_magyar_kupa_women: 40,
  hungary_nb_i_a_women: 40,
  indonesia_ibl_all_indonesian: 40,
  international_aba_liga_2: 40,
  international_alpe_adria_cup: 40,
  international_asean_basketball_league: 40,
  international_asia_ch_ship_w_level_i: 40,
  international_asia_ch_ship_w_level_ii: 40,
  international_asia_cup_qualification: 40,
  international_asia_cup_women: 40,
  international_asian_games: 40,
  international_asian_games_women: 40,
  international_aswbl: 40,
  international_balkan_league: 40,
  international_baltic_basketball_league: 40,
  international_basketball_supercup: 40,
  international_basketball_international_u18_european_challengers_women: 40,
  international_centrobasket_championship_women: 40,
  international_champions_league_americas: 40,
  international_champions_league_asia_east: 40,
  international_club_friendly_games_women: 40,
  international_commonwealth_games: 40,
  international_commonwealth_games_women: 40,
  international_czech_slovak_cup: 40,
  international_estonian_latvian_league: 40,
  international_eurobasket_women_qualification: 40,
  international_eurochallenge: 40,
  international_eurocup_women: 40,
  international_euroleague_supercup_2026: 40,
  international_euroleague_women: 40,
  international_european_north_basketball_league: 40,
  international_fiba_afrobasket: 40,
  international_fiba_afrobasket_qualification: 40,
  international_fiba_afrobasket_women: 40,
  international_fiba_afrocan: 40,
  international_fiba_americas_league: 40,
  international_fiba_americup_qualifiers: 40,
  international_fiba_asia_champions_cup: 40,
  international_fiba_asia_cup: 40,
  international_fiba_europe_cup: 40,
  international_fiba_oceania_championship: 40,
  international_fiba_oceania_championship_women: 40,
  international_fiba_s_american_ch_sh: 40,
  international_international_friendly_games_women: 40,
  international_liga_aba_super_cup: 40,
  international_liga_sudamericana: 40,
  international_olympic_games_qf: 40,
  international_olympic_tournament: 40,
  international_olympic_tournament_women: 40,
  international_olympic_tournament_women_qualification: 40,
  international_pan_american_games: 40,
  international_pan_american_games_women: 40,
  international_sea_games: 40,
  international_south_american_championship_women: 40,
  international_the_asian_tournament: 40,
  international_u17_world_cup: 40,
  international_u17_world_cup_women: 40,
  international_u18_ec_div_a: 40,
  international_u18_ec_div_b: 40,
  international_u18_eurobasket_div_a_women: 40,
  international_u18_eurobasket_div_b_women: 40,
  international_u18_european_challengers: 40,
  international_u18_fiba_americup: 40,
  international_u18_fiba_asia_cup: 40,
  international_u18_next_generation_tournament: 40,
  international_u19_world_championship: 40,
  international_u19_world_championship_women: 40,
  international_u20_central_american_and_caribbean_games: 40,
  international_u20_central_american_and_caribbean_games_women: 40,
  international_u20_eurobasket_div_a_women: 40,
  international_u20_eurobasket_div_b_women: 40,
  international_u20_european_challengers: 40,
  international_u20_european_challengers_women: 40,
  international_u20_international_friendly_games: 40,
  international_u22_torneo_interligas: 40,
  international_united_cup: 40,
  international_united_league_super_cup: 40,
  international_united_youth_league: 40,
  international_waba_liga_women: 40,
  international_wasl_final_8: 40,
  international_wasl_gulf_league: 40,
  international_wasl_west_asia: 40,
  international_wbbl_women: 40,
  international_william_jones_cup: 40,
  international_world_cup_women_qualification: 40,
  israel_league_cup: 40,
  israel_national_league: 40,
  israel_supercup: 40,
  italy_cup_women: 40,
  italy_final_eight: 40,
  italy_serie_a2_lnp_cup: 40,
  italy_supercoppa: 40,
  italy_supercoppa_lnp: 40,
  italy_supercoppa_lnp_serie_b: 40,
  italy_supercoppa_women: 40,
  japan_b_league_one: 40,
  kazakhstan_kazakhstan_cup: 40,
  kazakhstan_national_league: 40,
  latvia_lsbl_2_division_women: 40,
  latvia_nbl: 40,
  lithuania_king_mindaugas_cup: 40,
  lithuania_moteru_lyga_division_a_women: 40,
  lithuania_moteru_lyga_division_b_women: 40,
  lithuania_nkl: 40,
  mali_coupe_de_mali: 40,
  mali_coupe_de_mali_women: 40,
  malta_shield_trophy: 40,
  malta_shield_trophy_women: 40,
  mexico_lnbpf_women: 40,
  moldova_divizia_nationala_women: 40,
  montenegro_i_a_zckl_women: 40,
  montenegro_i_b_mckl: 40,
  montenegro_montenegro_cup: 40,
  montenegro_montenegro_cup_women: 40,
  netherlands_basketball_cup: 40,
  netherlands_basketball_netherlands_super_cup: 40,
  netherlands_bnxt_dutch_league: 40,
  new_zealand_tauihi_league_women: 40,
  north_macedonia_super_cup: 40,
  philippines_pba_on_tour: 48,
  poland_cup: 40,
  poland_superpuchar_women: 40,
  portugal_super_cup: 40,
  portugal_supertaca_women: 40,
  portugal_taca_da_liga_women: 40,
  portugal_taca_de_portugal: 40,
  portugal_taca_de_portugal_women: 40,
  republic_of_korea_kbl_cup: 40,
  romania_cup_women: 40,
  romania_cupa_romaniei: 40,
  romania_liga_i: 40,
  romania_supercupa: 40,
  russia_russian_cup: 40,
  serbia_1_zls_women: 40,
  serbia_2_mls: 40,
  serbia_2_zls_women: 40,
  serbia_cup: 40,
  serbia_serbian_cup_women: 40,
  slovakia_cup: 40,
  slovakia_extraliga_women: 40,
  slovenia_1_skl_women: 40,
  slovenia_pokal: 40,
  slovenia_superpokal: 40,
  spain_copa_de_la_reina_women: 40,
  spain_copa_del_rey_2026: 40,
  spain_liga_femenina_2_women: 40,
  spain_liga_femenina_challenge_women: 40,
  spain_supercopa: 40,
  spain_supercopa_women: 40,
  sweden_sbl_women: 40,
  sweden_superettan: 40,
  switzerland_nlb: 40,
  switzerland_swiss_cup: 40,
  switzerland_swiss_cup_women: 40,
  turkiye_cup_women: 40,
  turkiye_federation_cup: 40,
  turkiye_super_cup: 40,
  turkiye_super_cup_women: 40,
  turkiye_turkiye_kupasi: 40,
  ukraine_acbu_superleague: 40,
  ukraine_fbu_superleague: 40,
  uruguay_liga_de_ascenso: 40,
  usa_college_basketball_crown: 40,
  usa_college_basketball_invitational: 40,
  usa_college_insider_tournament: 40,
  usa_national_invitation_tournament: 40,
  usa_nba_cup_2026: 48,
  usa_nba_g_league_tip_off_tournament: 48,
  usa_nba_preseason: 48,
  usa_ncaa_division_i_national_championship: 40,
  usa_ncaa_division_i_national_championship_women: 40,
  usa_ncaa_division_iii_national_championship: 40,
  usa_the_basketball_classic: 40,
  usa_wnba_commissioners_cup: 40,
  usa_women_s_basketball_invitation_tournament: 40,
  usa_womens_basketball_invitational: 40,
  usa_womens_national_invitation_tournament: 40,
  nba: 48,
  ncaa: 40,
  nba_gl: 48,
  ncaaw: 40,
  wnba: 40,
  wnba_pre: 40,
  nba_summer: 40,
  cebl: 40,
  pba: 48,
  phil_mpbl: 40,
  cba: 40,
  china_nbl: 40,
  taipei_tpbl: 48,
  bleague: 40,
  korea_kbl: 40,
  indonesia_ibl: 40,
  ausnbl: 40,
  aus_nbl1_east: 40,
  aus_nbl1_north: 40,
  aus_nbl1_south: 40,
  aus_nbl1_west: 40,
  aus_nbl1_central: 40,
  aus_nbl1_east_w: 40,
  aus_nbl1_north_w: 40,
  aus_nbl1_south_w: 40,
  aus_nbl1_west_w: 40,
  aus_nbl1_central_w: 40,
  aus_big_v: 40,
  aus_big_v_w: 40,
  nznbl: 40,
  puerto_rico_bsn: 40,
  mexico_cibacopa: 40,
  mexico_lnbp: 40,
  argentina_lnb: 40,
  brazil_nbb: 40,
  brazil_lbf_w: 40,
  chile_lnb: 40,
  chile_lnb2: 40,
  uruguay_lub: 40,
  uruguay_lfb_w: 40,
  venezuela_sl: 40,
  el_salvador_lmb: 40,
  euroleague: 40,
  eurocup: 40,
  champions_league: 40,
  acb: 40,
  lba: 40,
  bbl: 40,
  turkey_bsl: 40,
  proa: 40,
  bcl: 40,
  isl: 40,
  aba: 40,
  bnxt: 40,
  united_league: 40,
  spain_primera: 40,
  spain_segunda: 40,
  italy_a2: 40,
  italy_serb: 40,
  italy_a1_w: 40,
  italy_a2_w: 40,
  germany_proa: 40,
  prob: 40,
  france_lfb_w: 40,
  turkey_tbl: 40,
  turkey_tb2l: 40,
  lkl: 40,
  plk: 40,
  poland_1liga: 40,
  england_slb: 40,
  england_slb_w: 40,
  gb_super_league_w: 40,
  serbia_kls: 40,
  croatia_premier: 40,
  slovenia_1a: 40,
  bih_1st: 40,
  austria_superliga: 40,
  austria_zweite: 40,
  belgium_top: 40,
  bulgaria_nbl: 40,
  cyprus_div_a: 40,
  nbl_cz: 40,
  denmark_bliga: 40,
  estonia_kml: 40,
  finland_koris: 40,
  georgia_super: 40,
  hungary_nb1: 40,
  iceland_urvalsdeild: 40,
  iceland_urvalsdeild_w: 40,
  iceland_1st: 40,
  latvia_lbl: 40,
  lebanon_1st: 40,
  portugal_lpb: 40,
  portugal_proliga: 40,
  portugal_taca: 40,
  portugal_lfb_w: 40,
  romania_ln: 40,
  sweden_sbl: 40,
  swiss_sbl: 40,
  bal: 40,
  rwanda: 40,
  fiba_wc: 40,
  fiba_eb: 40,
  fiba_u20eb_a: 40,
  fiba_u20eb_b: 40,
  fiba_ac: 40,
  fiba_wc_q_africa: 40,
  fiba_wc_q_americas: 40,
  fiba_wc_q_asia: 40,
  fiba_wc_q_europe: 40,
  fiba_eb_q: 40,
  fiba_asia_preq: 40,
  intl_friendly: 40,
  club_friendly: 40,
  aba_pre: 40,
  albania_superliga: 40,
  albania_w: 40,
  argentina_liga_femenina: 40,
  armenia_a_league: 40,
  aus_wnbl: 40,
  azerbaijan_abl: 40,
  belarus_premier: 40,
  belarus_premier_w: 40,
  china_wcba: 40,
  colombia_wplay: 40,
  dr_lnb: 40,
  fiba_intercontinental_cup: 40,
  germany_dbbl: 40,
  greece_a1_w: 40,
  hongkong_a1: 40,
  iran_super_league: 40,
  ireland_super_league: 40,
  jordan_premier: 40,
  kazakhstan_champ: 40,
  kosovo_superleague: 40,
  macedonia_superleague: 40,
  macedonia_w: 40,
  moldova_div1: 40,
  moldova_w: 40,
  montenegro_liga: 40,
  nigeria_premier: 40,
  norway_blno: 40,
  norway_blno_w: 40,
  paraguay_lnb: 40,
  paraguay_lnbf: 40,
  poland_blk: 40,
  puerto_rico_bsnf: 40,
  russia_premier_w: 40,
  russia_super: 40,
  saudi_league: 40,
  saudi_league_w: 40,
  slovakia_sbl: 40,
  spain_liga_femenina: 40,
  turkey_kbsl: 40,
  uae_national_league: 40,
  ukraine_superleague: 40,
  fiba_ac_w: 40,
  fiba_eb_w: 40,
  fiba_wc_w: 40,
  angola_league: 40,
  bahrain_premier: 40,
  belgium_w: 40,
  bih_w: 40,
  bolivia_libobasquet: 40,
  bulgaria_w: 40,
  costarica_lsb: 40,
  cuba_lsb: 40,
  czech_w: 40,
  denmark_w: 40,
  ecuador_basquetpro: 40,
  egypt_premier: 40,
  estonia_w: 40,
  georgia_w: 40,
  guatemala_national: 40,
  india_inbl: 40,
  israel_w: 40,
  japan_w: 40,
  korea_w: 40,
  kuwait_div1: 40,
  latvia_w: 40,
  lithuania_w: 40,
  luxembourg_total: 40,
  malta_div1: 40,
  mongolia_league: 40,
  morocco_n1: 40,
  nicaragua_lsb: 40,
  panama_lpb: 40,
  peru_lnb: 40,
  qatar_league: 40,
  romania_w: 40,
  safrica_bnl: 40,
  senegal_n1: 40,
  serbia_w: 40,
  singapore_nbl: 40,
  slovenia_w: 40,
  sweden_w: 40,
  swiss_w: 40,
  thailand_tbl: 40,
  tunisia_champ: 40,
  uzbekistan_super: 40,
  vietnam_vba: 40,
  unknown: null,
  default: null};

function getLeagueRegulationMinutes(league) {
  const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
  const minutes = LEAGUE_REGULATION_MINUTES[lk];
  return minutes === 40 || minutes === 48 ? minutes : NaN;
}

const LEAGUE_CONFIG_MAP = {
  NBA: { sanityMin: 160, sanityMax: 250 },
  NCAA: { sanityMin: 120, sanityMax: 200 },
  NCAAW: { sanityMin: 100, sanityMax: 175 },
  WNBA: { sanityMin: 130, sanityMax: 200 },
  WNBA_PRE: { sanityMin: 125, sanityMax: 200 },
  NBA_GL: { sanityMin: 155, sanityMax: 245 },
  NBA_SUMMER: { sanityMin: 130, sanityMax: 210 },
  EUROLEAGUE: { sanityMin: 130, sanityMax: 200 },
  EUROCUP: { sanityMin: 125, sanityMax: 195 },
  CHAMPIONS_LEAGUE: { sanityMin: 120, sanityMax: 195 },
  ACB: { sanityMin: 130, sanityMax: 200 },
  LBA: { sanityMin: 125, sanityMax: 195 },
  BBL: { sanityMin: 130, sanityMax: 205 },
  TURKEY_BSL: { sanityMin: 130, sanityMax: 205 },
  AUSNBL: { sanityMin: 130, sanityMax: 210 }};

const BB_DEDUPED_LEAGUE_ALIASES = {"belarus_championship": "belarus_premier", "portugal_campeonato_nacional_liga_feminina": "portugal_lfb_w", "romania_lnb_women": "romania_w", "israel_wbl_women": "israel_w", "international_world_cup_qualification_asia_oceania": "fiba_wc_q_asia"};

function normalizeLeagueKey(league) {
  const raw = String(league == null ? "" : league).trim().toLowerCase();
  if (!raw) return "";
  const _k = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return BB_DEDUPED_LEAGUE_ALIASES[_k] || _k;
}

const LEAGUE_FETCH_RULES = {
  usa_college_basketball_crown: { recentSeasons: 3, scheduleTypes: ["2", "3"], h2hScheduleTypes: ["2", "3"], regulationPeriods: 2 },  
  usa_college_basketball_invitational: { recentSeasons: 3, scheduleTypes: ["2", "3"], h2hScheduleTypes: ["2", "3"], regulationPeriods: 2 },  
  usa_college_insider_tournament: { recentSeasons: 3, scheduleTypes: ["2", "3"], h2hScheduleTypes: ["2", "3"], regulationPeriods: 2 },  
  usa_national_invitation_tournament: { recentSeasons: 3, scheduleTypes: ["2", "3"], h2hScheduleTypes: ["2", "3"], regulationPeriods: 2 },  
  usa_ncaa_division_i_national_championship: { recentSeasons: 3, scheduleTypes: ["2", "3"], h2hScheduleTypes: ["2", "3"], regulationPeriods: 2 },  
  usa_ncaa_division_iii_national_championship: { recentSeasons: 3, scheduleTypes: ["2", "3"], h2hScheduleTypes: ["2", "3"], regulationPeriods: 2 },  
  usa_the_basketball_classic: { recentSeasons: 3, scheduleTypes: ["2", "3"], h2hScheduleTypes: ["2", "3"], regulationPeriods: 2 },  
  nba: {
    recentSeasons: 2,
    scheduleTypes: ["2", "3"],
    h2hScheduleTypes: ["2", "3"],
    regulationPeriods: 4},
  wnba: {
    recentSeasons: 2,
    scheduleTypes: ["2", "3"],
    h2hScheduleTypes: ["2", "3"],
    regulationPeriods: 4},
  usa_nba_preseason: { 
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  wnba_pre: {
    recentSeasons: 2,
    scheduleTypes: ["1"],
    h2hScheduleTypes: ["1"],
    regulationPeriods: 4},
  ncaa: {
    recentSeasons: 3,
    scheduleTypes: ["2", "3"],
    h2hScheduleTypes: ["2", "3"],
    regulationPeriods: 2},
  ncaaw: {
    recentSeasons: 3,
    scheduleTypes: ["2", "3"],
    h2hScheduleTypes: ["2", "3"],
    regulationPeriods: 4},
  nba_gl: {
    recentSeasons: 2,
    scheduleTypes: ["2", "3"],
    h2hScheduleTypes: ["2", "3"],
    regulationPeriods: 4},
  nba_summer: {
    recentSeasons: 1,
    scheduleTypes: ["2", "3"],
    h2hScheduleTypes: ["2", "3"],
    regulationPeriods: 4},
  euroleague: {
    recentSeasons: 6,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  eurocup: {
    recentSeasons: 6,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  champions_league: {
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  turkey_bsl: {
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  acb: {
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  bbl: {
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  ausnbl: {
    recentSeasons: 2,
    scheduleTypes: ["2", "3"],
    h2hScheduleTypes: ["2", "3"],
    regulationPeriods: 4},
  lba: {
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  bleague: {
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  united_league: {
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  proa: {
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  bcl: {
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  aba: {
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  isl: {
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  cebl: {
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4},
  korea_kbl: {
    recentSeasons: 2,
    scheduleTypes: ["1", "2", "3"],
    h2hScheduleTypes: ["1", "2", "3"],
    regulationPeriods: 4}};

const BB_LEAGUE_FORMAT_REGISTRY = Object.freeze({
  albania_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  albania_national_championship: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  albania_superliga: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  angola_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  argentina_liga_argentina: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  argentina_liga_femenina: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  argentina_lnb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  argentina_super_20: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  armenia_a_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aus_big_v: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aus_big_v_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  ausnbl: { periods: 4, basis: "VERIFIED", source: "ausnbl" },
  australia_nbl_1_wildcard_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  australia_nbl1: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aus_nbl1_central_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aus_nbl1_east_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aus_nbl1_north_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aus_nbl1_south_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aus_nbl1_west_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aus_nbl1_central: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aus_nbl1_east: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aus_nbl1_north: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aus_nbl1_south: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aus_nbl1_west: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  australia_nbl1_wildcard: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  australia_nbl1_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aus_wnbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  austria_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  austria_super_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  austria_superliga: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  austria_superliga_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  austria_zweite: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  azerbaijan_abl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bahrain_premier: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  belarus_premier: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  belarus_premier_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  belgium_beker_van_belgie: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  belgium_top: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  belgium_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bolivia_libobasquet: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bosnia_and_herzegovina_1_division_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bih_1st: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bih_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  brazil_catarinense: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  brazil_catarinense_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  brazil_copa_super_8: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  brazil_lbf_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  brazil_nbb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  brazil_paulista_divisao_especial_a_1: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  brazil_paulista_divisao_especial_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bulgaria_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bulgaria_nbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bulgaria_super_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bulgaria_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  cebl: { periods: 4, basis: "VERIFIED", source: "fiba" },
  canada_nbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  chile_lnb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  chile_lnb2: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  cba: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  china_cba_club_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  china_cba_preseason: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  china_nbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  china_wcba: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  taipei_tpbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  chinese_taipei_sbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  chinese_taipei_t1_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  chinese_taipei_wsbl_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  colombia_wplay: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  costarica_lsb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  croatia_croatian_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  croatia_premier: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  croatia_premijer_liga_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  croatia_prva_liga: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  cuba_lsb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  cyprus_div_a: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  cyprus_division_a_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  cyprus_super_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  czechia_1_liga: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  czech_republic_cesky_pohar: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  nbl_cz: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  czech_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  denmark_bliga: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  denmark_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  dr_lnb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  ecuador_basquetpro: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  egypt_premier: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  el_salvador_lmb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  el_salvador_liga_mayor_de_baloncesto_femenino: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  el_salvador_lnb_tercera: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  england_slb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  england_slb_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  england_slb_cup_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  england_slb_trophy: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  england_slb_trophy_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  england_slb_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  gb_super_league_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  estonia_kml: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  estonia_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  finland_1_division: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  finland_1_division_b: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  finland_1_division_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  finland_koris: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  finland_korisliiga_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  finland_suomen_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  france_coupe_de_france_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  france_leaders_cup_lnb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  france_leaders_cup_lnb_elite_2: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  france_lfb_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  prob: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  proa: { periods: 4, basis: "VERIFIED", source: "fiba" },
  france_match_des_champions: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  france_match_des_champions_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  france_nationale_1: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  france_supercoupe: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  france_u21_espoirs_elite: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  georgia_georgia_league_u22: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  georgia_super: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  georgia_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  germany_dbbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bbl: { periods: 4, basis: "VERIFIED", source: "fiba" },
  germany_bbl_pokal_26_27: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  germany_champions_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  germany_proa: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  germany_pro_b: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  greece_a1_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bcl: { periods: 4, basis: "VERIFIED", source: "fiba" },
  greece_cup_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  greece_elite_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  greece_greece_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  greece_super_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  greece_super_cup_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  greece_womens_basketball_league_1: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  guatemala_national: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  hongkong_a1: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  hungary_magyar_kupa: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  hungary_magyar_kupa_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  hungary_nb1: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  hungary_nb_i_a_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  iceland_1st: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  iceland_urvalsdeild: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  iceland_urvalsdeild_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  india_inbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  indonesia_ibl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  indonesia_ibl_all_indonesian: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_aba_liga_2: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aba_pre: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_alpe_adria_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_ac: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_asean_basketball_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_asia_ch_ship_w_level_i: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_asia_ch_ship_w_level_ii: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_asia_cup_qualification: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_asia_cup_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_asia_preq: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_asian_games: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_asian_games_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_aswbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bal: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_balkan_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_baltic_basketball_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_basketball_supercup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_basketball_international_u18_european_challengers_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bnxt: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_centrobasket_championship_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_champions_league_americas: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_champions_league_asia_east: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  club_friendly: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_club_friendly_games_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_commonwealth_games: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_commonwealth_games_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_czech_slovak_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_estonian_latvian_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_eb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_eb_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_eb_q: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_eurobasket_women_qualification: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_eurochallenge: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  eurocup: { periods: 4, basis: "VERIFIED", source: "fiba" },
  international_eurocup_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  euroleague: { periods: 4, basis: "VERIFIED", source: "fiba" },
  international_euroleague_supercup_2026: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_euroleague_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_european_north_basketball_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_fiba_afrobasket: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_fiba_afrobasket_qualification: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_fiba_afrobasket_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_fiba_afrocan: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_fiba_americas_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_fiba_americup_qualifiers: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_ac_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_fiba_asia_champions_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_fiba_asia_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  champions_league: { periods: 4, basis: "VERIFIED", source: "fiba" },
  international_fiba_europe_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_intercontinental_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_fiba_oceania_championship: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_fiba_oceania_championship_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_fiba_s_american_ch_sh: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_wc_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  intl_friendly: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_international_friendly_games_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  aba: { periods: 4, basis: "VERIFIED", source: "fiba" },
  international_liga_aba_super_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_liga_sudamericana: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_olympic_games_qf: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_olympic_tournament: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_olympic_tournament_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_olympic_tournament_women_qualification: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_pan_american_games: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_pan_american_games_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_sea_games: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_south_american_championship_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_the_asian_tournament: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u17_world_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u17_world_cup_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u18_ec_div_a: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u18_ec_div_b: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u18_eurobasket_div_a_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u18_eurobasket_div_b_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u18_european_challengers: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u18_fiba_americup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u18_fiba_asia_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u18_next_generation_tournament: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u19_world_championship: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u19_world_championship_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u20_central_american_and_caribbean_games: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u20_central_american_and_caribbean_games_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_u20eb_a: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u20_eurobasket_div_a_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_u20eb_b: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u20_eurobasket_div_b_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u20_european_challengers: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u20_european_challengers_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u20_international_friendly_games: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_u22_torneo_interligas: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_united_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  united_league: { periods: 4, basis: "VERIFIED", source: "fiba" },
  international_united_league_super_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_united_youth_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_waba_liga_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_wasl_final_8: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_wasl_gulf_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_wasl_west_asia: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_wbbl_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_william_jones_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_wc: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_wc_q_africa: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_wc_q_americas: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_wc_q_asia: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  fiba_wc_q_europe: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  international_world_cup_women_qualification: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  iran_super_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  ireland_super_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  israel_league_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  israel_national_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  isl: { periods: 4, basis: "VERIFIED", source: "fiba" },
  israel_supercup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  israel_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  italy_a1_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  italy_cup_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  italy_final_eight: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  lba: { periods: 4, basis: "VERIFIED", source: "fiba" },
  italy_a2: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  italy_serie_a2_lnp_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  italy_a2_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  italy_serb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  italy_supercoppa: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  italy_supercoppa_lnp: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  italy_supercoppa_lnp_serie_b: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  italy_supercoppa_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  japan_b_league_one: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  bleague: { periods: 4, basis: "VERIFIED", source: "fiba" },
  japan_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  jordan_premier: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  kazakhstan_champ: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  kazakhstan_kazakhstan_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  kazakhstan_national_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  kosovo_superleague: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  kuwait_div1: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  latvia_lbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  latvia_lsbl_2_division_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  latvia_nbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  latvia_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  lebanon_1st: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  lithuania_king_mindaugas_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  lkl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  lithuania_moteru_lyga_division_a_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  lithuania_moteru_lyga_division_b_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  lithuania_nkl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  lithuania_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  luxembourg_total: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  mali_coupe_de_mali: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  mali_coupe_de_mali_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  malta_div1: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  malta_shield_trophy: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  malta_shield_trophy_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  mexico_cibacopa: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  mexico_lnbp: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  mexico_lnbpf_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  moldova_divizia_nationala_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  moldova_div1: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  moldova_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  mongolia_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  montenegro_i_a_zckl_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  montenegro_i_b_mckl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  montenegro_montenegro_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  montenegro_montenegro_cup_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  montenegro_liga: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  morocco_n1: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  netherlands_basketball_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  netherlands_basketball_netherlands_super_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  netherlands_bnxt_dutch_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  nznbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  new_zealand_tauihi_league_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  nicaragua_lsb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  nigeria_premier: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  macedonia_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  north_macedonia_super_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  macedonia_superleague: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  norway_blno: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  norway_blno_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  panama_lpb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  paraguay_lnb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  paraguay_lnbf: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  peru_lnb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  phil_mpbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  philippines_pba_on_tour: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  pba: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  poland_1liga: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  poland_blk: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  poland_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  plk: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  poland_superpuchar_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  portugal_lfb_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  portugal_lpb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  portugal_proliga: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  portugal_super_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  portugal_supertaca_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  portugal_taca: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  portugal_taca_da_liga_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  portugal_taca_de_portugal: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  portugal_taca_de_portugal_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  puerto_rico_bsn: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  puerto_rico_bsnf: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  qatar_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  korea_kbl: { periods: 4, basis: "VERIFIED", source: "fiba" },
  republic_of_korea_kbl_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  korea_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  romania_cup_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  romania_cupa_romaniei: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  romania_liga_i: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  romania_ln: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  romania_supercupa: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  romania_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  russia_premier_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  russia_russian_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  russia_super: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  rwanda: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  saudi_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  saudi_league_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  senegal_n1: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  serbia_1_zls_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  serbia_2_mls: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  serbia_2_zls_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  serbia_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  serbia_kls: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  serbia_serbian_cup_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  serbia_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  singapore_nbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  slovakia_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  slovakia_sbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  slovakia_extraliga_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  slovenia_1a: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  slovenia_1_skl_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  slovenia_pokal: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  slovenia_superpokal: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  slovenia_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  safrica_bnl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  spain_copa_de_la_reina_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  spain_copa_del_rey_2026: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  acb: { periods: 4, basis: "VERIFIED", source: "fiba" },
  spain_liga_femenina_2_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  spain_liga_femenina_challenge_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  spain_liga_femenina: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  spain_primera: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  spain_segunda: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  spain_supercopa: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  spain_supercopa_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  sweden_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  sweden_sbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  sweden_sbl_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  sweden_superettan: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  switzerland_nlb: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  swiss_sbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  swiss_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  switzerland_swiss_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  switzerland_swiss_cup_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  thailand_tbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  tunisia_champ: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  turkiye_cup_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  turkiye_federation_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  turkiye_super_cup: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  turkiye_super_cup_women: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  turkey_bsl: { periods: 4, basis: "VERIFIED", source: "fiba" },
  turkey_kbsl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  turkey_tb2l: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  turkey_tbl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  turkiye_turkiye_kupasi: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  ukraine_acbu_superleague: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  ukraine_fbu_superleague: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  ukraine_superleague: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  uae_national_league: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  uruguay_lfb_w: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  uruguay_liga_de_ascenso: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  uruguay_lub: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  usa_college_basketball_crown: { periods: 2, basis: "VERIFIED", source: "ncaa_men" },
  usa_college_basketball_invitational: { periods: 2, basis: "VERIFIED", source: "ncaa_men" },
  usa_college_insider_tournament: { periods: 2, basis: "VERIFIED", source: "ncaa_men" },
  usa_national_invitation_tournament: { periods: 2, basis: "VERIFIED", source: "ncaa_men" },
  nba: { periods: 4, basis: "VERIFIED", source: "nba" },
  usa_nba_cup_2026: { periods: 4, basis: "VERIFIED", source: "nba" },
  nba_gl: { periods: 4, basis: "VERIFIED", source: "nba_gl" },
  usa_nba_g_league_tip_off_tournament: { periods: 4, basis: "VERIFIED", source: "nba_gl" },
  usa_nba_preseason: { periods: 4, basis: "VERIFIED", source: "nba" },
  nba_summer: { periods: 4, basis: "VERIFIED", source: "nba" },
  usa_ncaa_division_i_national_championship: { periods: 2, basis: "VERIFIED", source: "ncaa_men" },
  usa_ncaa_division_i_national_championship_women: { periods: 4, basis: "VERIFIED", source: "ncaa_women" },
  usa_ncaa_division_iii_national_championship: { periods: 2, basis: "VERIFIED", source: "ncaa_men" },
  ncaaw: { periods: 4, basis: "VERIFIED", source: "ncaa_women" },
  ncaa: { periods: 2, basis: "VERIFIED", source: "ncaa_men" },
  usa_the_basketball_classic: { periods: 2, basis: "VERIFIED", source: "ncaa_men" },
  wnba: { periods: 4, basis: "VERIFIED", source: "wnba" },
  usa_wnba_commissioners_cup: { periods: 4, basis: "VERIFIED", source: "wnba" },
  wnba_pre: { periods: 4, basis: "VERIFIED", source: "wnba" },
  usa_women_s_basketball_invitation_tournament: { periods: 4, basis: "VERIFIED", source: "ncaa_women" },
  usa_womens_basketball_invitational: { periods: 4, basis: "VERIFIED", source: "ncaa_women" },
  usa_womens_national_invitation_tournament: { periods: 4, basis: "VERIFIED", source: "ncaa_women" },
  uzbekistan_super: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  venezuela_sl: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  vietnam_vba: { periods: 4, basis: "STANDARD_FIBA", source: "fiba" },
  unknown: { periods: null, basis: "UNKNOWN", source: null }});

function bbGetLeagueFormatRegistryEntry(league) {
  const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(BB_LEAGUE_FORMAT_REGISTRY, key) ? BB_LEAGUE_FORMAT_REGISTRY[key] : null;
}

function bbResolveVerifiedRegulationPeriods(league, rules) {
  const entry = bbGetLeagueFormatRegistryEntry(league);
  if (!entry || (entry.basis !== "STANDARD_FIBA" && entry.basis !== "VERIFIED")) return null;
  if (entry.periods !== 2 && entry.periods !== 4) return null;
  const ruleP = rules ? Number(rules.regulationPeriods) : NaN;
  if ((ruleP === 2 || ruleP === 4) && ruleP !== entry.periods) return null;  
  return entry.periods;
}

function getLeagueFetchRulesForLeague(league) {
  const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").trim().toLowerCase();
  if (!lk || typeof LEAGUE_FETCH_RULES === "undefined" || !LEAGUE_FETCH_RULES || typeof LEAGUE_FETCH_RULES !== "object") return null;
  const direct = LEAGUE_FETCH_RULES[lk];
  if (direct && typeof direct === "object") return direct;
  return null;
}

const TRACKER_SETTLED_VISIBLE_MS = 10 * 60 * 60 * 1000;

function normalizeModelVersion(version) {
  return String(version || "legacy").trim() || "legacy";
}

function bbTrackerStatusCategory(pick) {
  const result = String(pick?.resultStatus || "").toLowerCase().trim();
  const diagnostic = String(pick?.engineResultStatus || "").toLowerCase().trim();
  if (result === "win" || result === "loss" || result === "push") return result;
  if (result === "no_play_settled" || diagnostic === "no_play_settled") return "no_play_settled";
  if (["invalid_side", "invalid", "invalid_data"].includes(result) ||
      (["invalid_side", "invalid", "invalid_data"].includes(diagnostic) && (!result || result === "pending"))) return "invalid";
  if (!result || result === "pending") return "pending";
  return "unknown";
}

function bbTrackerPickOutcome(pick) {
  const r = String(pick?.resultStatus || "").toLowerCase();
  const s = r || String(pick?.engineResultStatus || "").toLowerCase();
  return s === "win" || s === "loss" || s === "push" ? s : "";
}

function bbTrackerHash53(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  const t = String(str == null ? "" : str);
  for (let i = 0; i < t.length; i++) { const ch = t.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

function bbTrackerLedgerEntryFor(raw) {
  const p = ensureTrackedPickKeys(raw || {});
  const primary = bbTrackerHash53(makeTrackerActiveMergeKey(p) || makeTrackedSignature(p));
  const ks = [primary];
  collectTrackedPickKeys(p).forEach(function (k) { const h = bbTrackerHash53(k); if (ks.indexOf(h) < 0) ks.push(h); });
  const cat = bbTrackerStatusCategory(p);
  const r = cat === "win" || cat === "loss" || cat === "push" ? cat : (cat === "pending" ? "pending" : "void");
  const manualTs = Math.max(safeParseDate(p.manualSettledAt) || 0, safeParseDate(p.manualReopenedAt) || 0);
  const rev = Math.max(manualTs, safeParseDate(p.settledAt) || 0, safeParseDate(p.updatedAt) || 0);
  const lg = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim();
  const priceCandidates = [p.odds, p.marketPrice, p.decimalOdds, p.price, p.snapshot && p.snapshot.marketPrice, p.snapshot && p.snapshot.odds];
  let odds = null;
  for (let oi = 0; oi < priceCandidates.length; oi++) {
    const ov = Number(priceCandidates[oi]);
    if (priceCandidates[oi] != null && priceCandidates[oi] !== "" && Number.isFinite(ov) && ov > 1.01 && ov < 100) { odds = ov; break; }
  }
  const lineRaw = p.line != null ? p.line : p.displayLineUsed;
  const line = lineRaw != null && lineRaw !== "" && Number.isFinite(Number(lineRaw)) ? Number(lineRaw) : null;
  return { key: primary, entry: { r: r, lg: lg || "unknown", mk: String(p.marketKey || "other"), sd: String(p.side || "").toLowerCase(), t: getTrackedPickTimeMs(p) || 0, rev: rev, m: manualTs > 0 ? 1 : 0, od: odds, ln: line, ks: ks } };
}

function bbCompareEvidenceArrays(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = Number(a[i]) || 0, y = Number(b[i]) || 0; if (x !== y) return x > y ? 1 : -1; }
  return 0;
}

function getBucketReliabilityScore(decisiveGames = 0) {
  const n = Number(decisiveGames) || 0;
  if (n <= 0) return 0;
  if (n === 1) return 8;
  if (n === 2) return 15;
  if (n === 3) return 22;
  if (n <= 5) return 32;
  if (n <= 8) return 45;
  if (n <= 12) return 58;
  if (n <= 18) return 72;
  if (n <= 28) return 84;
  if (n <= 45) return 93;
  return 100;
}

function getBucketReliabilityTier(score = 0) {
  if (score >= 93) return "elite";
  if (score >= 84) return "strong";
  if (score >= 72) return "trusted";
  if (score >= 58) return "building";
  if (score >= 45) return "small";
  if (score >= 22) return "tiny";
  return "none";
}

function getStabilizedBucketWinRate(wins = 0, losses = 0, priorGames = 12, priorWinRate = 50) {
  const w = Number(wins) || 0;
  const l = Number(losses) || 0;
  const decisive = w + l;
  if (!decisive) return null;
  const priorWins = priorGames * (priorWinRate / 100);
  return Number((((w + priorWins) / (decisive + priorGames)) * 100).toFixed(2));
}

function getBucketSignalStrength(wins = 0, decisive = 0) {
  const w = Number(wins);
  const d = Number(decisive);
  if (!Number.isFinite(w) || !Number.isFinite(d) || d <= 0 || w < 0 || w > d) return null;
  const stdErr = Math.sqrt(0.25 * d);
  return stdErr > 0 ? Number(((w - 0.5 * d) / stdErr).toFixed(2)) : null;
}

function getBucketSignalDirection(signalStrength = null) {
  if (!bbStrictFinite(signalStrength)) return "neutral";
  if (signalStrength >= 1.96) return "positive";
  if (signalStrength <= -1.96) return "negative";
  return "neutral";
}

function getBucketActionability(decisive = 0, signalStrength = null) {
  return decisive >= 8 && bbStrictFinite(signalStrength) && Math.abs(signalStrength) >= 1.96;
}

function finalizeDerivedBucket(bucket, empiricalPrior = 50) {
  let wins = Number(bucket.wins || 0);
  let losses = Number(bucket.losses || 0);
  if (bucket._eventOutcomeMap instanceof Map && bucket._eventOutcomeMap.size) {
    wins = 0; losses = 0;
    let eventPushes = 0, eventSettled = 0;
    bucket._eventOutcomeMap.forEach((observation) => {
      const eventDecisive = Number(observation.wins || 0) + Number(observation.losses || 0);
      if (eventDecisive > 0) {
        wins += Number(observation.wins || 0) / eventDecisive;
        losses += Number(observation.losses || 0) / eventDecisive;
        eventSettled++;
      }   else if (Number(observation.pushes || 0) > 0) {
        eventPushes++;
        eventSettled++;
      }
    });
    bucket.wins = wins;
    bucket.losses = losses;
    bucket.pushes = eventPushes;
    bucket.settled = eventSettled;
    delete bucket._eventOutcomeMap;
  }
  const decisive = wins + losses;
  const rawWinRate = decisive ? Number(((wins / decisive) * 100).toFixed(2)) : null;
  const _empiricalPrior = bbStrictFinite(empiricalPrior) ? Math.min(60, Math.max(40, Number(empiricalPrior))) : 50;
  const stabilizedWinRate = getStabilizedBucketWinRate(wins, losses, 12, _empiricalPrior);
  const reliabilityScore = getBucketReliabilityScore(decisive);
  const reliabilityTier = getBucketReliabilityTier(reliabilityScore);
  const signalStrength = getBucketSignalStrength(wins, decisive);
  const signalDirection = getBucketSignalDirection(signalStrength);
  const isActionable = getBucketActionability(decisive, signalStrength);
  bucket.decisive = decisive;
  bucket.netWins = wins - losses;
  bucket.rawWinRate = rawWinRate;
  bucket.stabilizedWinRate = stabilizedWinRate;
  bucket.reliabilityScore = reliabilityScore;
  bucket.reliabilityTier = reliabilityTier;
  bucket.signalStrength = signalStrength;
  bucket.signalDirection = signalDirection;
  bucket.isActionable = isActionable;
  bucket.winRate = rawWinRate;
  return bucket;
}

function extractSourceEventTimestamp(eventLike) {
  const e = eventLike || {};
  const candidates = [
    ["startTimestamp", e.startTimestamp],
    ["timestamp", e.timestamp],
    ["startTime", e.startTime],
    ["eventDate", e.eventDate],
    ["date", e.date],
    ["gameDate", e.gameDate],
    ["playedAt", e.playedAt]];
  for (const [field, raw] of candidates) {
    if (raw === null || raw === undefined || raw === "") continue;
    try {
      const n = Number(raw);
      if (Number.isFinite(n) && n > 0) {
        const ms = n < 100000000000 ? n * 1000 : n;
        const d = new Date(ms);
        if (Number.isFinite(d.getTime())) return { value: d.toISOString(), sourceField: field };
      }
    } catch (_n) {}
    const d = new Date(String(raw));
    if (Number.isFinite(d.getTime())) return { value: d.toISOString(), sourceField: field };
  }
  return { value: null, sourceField: null };
}

function _parseMadeAttempted(raw) {
  if (raw == null || raw === "") return { made: NaN, attempted: NaN };
  const s = String(raw).trim();
  const m = s.match(/^(\d+(?:\.\d+)?)\s*[-/]\s*(\d+(?:\.\d+)?)$/);
  if (m) {
    return { made: parseFloat(m[1]), attempted: parseFloat(m[2]) };
  }
  const n = parseFloat(s.replace(/[^0-9.\-]/g, ""));
  return { made: NaN, attempted: bbStrictFinite(n) ? n : NaN };
}

function _readBoxStat(sMap, aliases) {
  if (!sMap || typeof sMap !== "object") return NaN;
  const keys = Object.keys(sMap);
  const read = function (raw) {
    if (raw == null || raw === "") return NaN;
    const pair = _parseMadeAttempted(raw);
    if (bbStrictFinite(pair.attempted) && pair.attempted >= 0) return pair.attempted;
    if (bbStrictFinite(pair.made) && pair.made >= 0) return pair.made;
    return NaN;
  };
  for (let i = 0; i < aliases.length; i++) {
    const a = aliases[i];
    if (sMap[a] != null && sMap[a] !== "") { const n = read(sMap[a]); if (Number.isFinite(n)) return n; }
  }
  for (let i = 0; i < aliases.length; i++) {
    const want = String(aliases[i]).toLowerCase();
    const found = keys.find(function (k) { return String(k).toLowerCase() === want; });
    if (found != null && sMap[found] != null && sMap[found] !== "") { const n = read(sMap[found]); if (Number.isFinite(n)) return n; }
  }
  for (let i = 0; i < aliases.length; i++) {
    const want = String(aliases[i]).toLowerCase();
    if (want.length < 3) continue;
    const found = keys.find(function (k) { return String(k).toLowerCase().indexOf(want) >= 0; });
    if (found != null && sMap[found] != null && sMap[found] !== "") { const n = read(sMap[found]); if (Number.isFinite(n)) return n; }
  }
  return NaN;
}

function _readBoxStatNumeric(sMap, aliases) {
  if (!sMap || typeof sMap !== "object") return NaN;
  const keys = Object.keys(sMap);
  const tryKey = function (raw) {
    if (raw == null || raw === "") return NaN;
    const str = String(raw).replace("%", "").trim();
    const pair = typeof _parseMadeAttempted === "function" ? _parseMadeAttempted(str) : null;
    if (pair && Number.isFinite(pair.made) && Number.isFinite(pair.attempted) && pair.attempted > 0) {
      return pair.made;
    }
    const n = parseFloat(str);
    return Number.isFinite(n) ? n : NaN;
  };
  for (let i = 0; i < aliases.length; i++) {
    const a = aliases[i];
    if (sMap[a] != null) {
      const n = tryKey(sMap[a]);
      if (Number.isFinite(n)) return n;
    }
  }
  for (let i = 0; i < aliases.length; i++) {
    const want = String(aliases[i]).toLowerCase();
    const found = keys.find(function (k) { return String(k).toLowerCase() === want; });
    if (found != null) {
      const n = tryKey(sMap[found]);
      if (Number.isFinite(n)) return n;
    }
  }
  for (let i = 0; i < aliases.length; i++) {
    const want = String(aliases[i]).toLowerCase();
    const found = keys.find(function (k) { return String(k).toLowerCase().indexOf(want) >= 0; });
    if (found != null) {
      const n = tryKey(sMap[found]);
      if (Number.isFinite(n)) return n;
    }
  }
  return NaN;
}

function extractMatchupFromBoxMaps(sMapMine, sMapOpp) {
  const paintMine = _readBoxStatNumeric(sMapMine, [
    "pointsInPaint", "paintPoints", "pointsInThePaint", "PIP"]);
  const paintOpp = _readBoxStatNumeric(sMapOpp, [
    "pointsInPaint", "paintPoints", "pointsInThePaint", "PIP"]);
  const fbMine = _readBoxStatNumeric(sMapMine, [
    "fastBreakPoints", "fastbreakPoints", "fastBreak", "fbPoints"]);
  const fbOpp = _readBoxStatNumeric(sMapOpp, [
    "fastBreakPoints", "fastbreakPoints", "fastBreak", "fbPoints"]);
  let tpaMine = _readBoxStat(sMapMine, [
    "threePointFieldGoalsAttempted",
    "threePointFieldGoalAttempts",
    "threePointAttempts",
    "3PA"]);
  let tpaOpp = _readBoxStat(sMapOpp, [
    "threePointFieldGoalsAttempted",
    "threePointFieldGoalAttempts",
    "threePointAttempts",
    "3PA"]);
  let tpPctMine = _readBoxStatNumeric(sMapMine, [
    "threePointFieldGoalPct", "threePointPct", "3P%", "threePointPercentage"]);
  let tpPctOpp = _readBoxStatNumeric(sMapOpp, [
    "threePointFieldGoalPct", "threePointPct", "3P%", "threePointPercentage"]);
  const tpmMine = _readBoxStatNumeric(sMapMine, [
    "threePointFieldGoalsMade", "threePointMade", "3PM"]);
  const tpmOpp = _readBoxStatNumeric(sMapOpp, [
    "threePointFieldGoalsMade", "threePointMade", "3PM"]);
  if (!Number.isFinite(tpPctMine) && Number.isFinite(tpmMine) && Number.isFinite(tpaMine) && tpaMine > 0) {
    tpPctMine = (100 * tpmMine) / tpaMine;
  }
  if (!Number.isFinite(tpPctOpp) && Number.isFinite(tpmOpp) && Number.isFinite(tpaOpp) && tpaOpp > 0) {
    tpPctOpp = (100 * tpmOpp) / tpaOpp;
  }
  return {
    paintScored: paintMine,
    paintAllowed: paintOpp,
    fbScored: fbMine,
    fbAllowed: fbOpp,
    tpa: tpaMine,
    tpPctAllowed: tpPctOpp};
}

function _extractTeamBoxStatMapFromPlayers(boxscorePlayers, teamId) {
  const sMap = {};
  if (!Array.isArray(boxscorePlayers)) return sMap;
  const myPlayers = boxscorePlayers.find(function (p) { return matchesTeam(p, teamId); });
  if (!myPlayers || !Array.isArray(myPlayers.statistics) || !myPlayers.statistics[0]) return sMap;
  const block = myPlayers.statistics[0];
  if (!Array.isArray(block.athletes) || !block.athletes.length) return sMap;
  const keys = (block.names || block.labels || []).map(function (x) { return String(x || "").trim().toUpperCase(); });
  const find = function (names) { return keys.findIndex(function (k) { return names.indexOf(k) >= 0; }); };
  const iFg = find(["FG", "FGA", "FIELD GOALS"]);
  const iFt = find(["FT", "FTA", "FREE THROWS"]);
  const iOrb = find(["OREB", "OFFENSIVE REBOUNDS", "OFFENSIVE REBOUND"]);
  const iTov = find(["TO", "TOV", "TURNOVERS"]);
  const iMin = find(["MIN", "MINUTES"]);
  if ([iFg, iFt, iOrb, iTov, iMin].some(function (i) { return i < 0; })) return sMap;
  const totals = { fga: 0, fta: 0, oreb: 0, tov: 0 };
  let activeRows = 0, invalidActiveRows = 0;
  const parseCount = function (raw) {
    if (raw == null || String(raw).trim() === "") return NaN;
    const n = Number(String(raw).replace(/,/g, "").trim());
    return Number.isFinite(n) && n >= 0 ? n : NaN;
  };
  const parseMinutesSeconds = function (raw) {
    if (raw == null || String(raw).trim() === "") return NaN;
    const t = String(raw).trim();
    if (/dnp|inactive|did not play|not active/i.test(t)) return 0;
    const mmss = t.match(/^(\d+):(\d{1,2})$/);
    if (mmss) return Number(mmss[1]) * 60 + Number(mmss[2]);
    const n = Number(t);
    return Number.isFinite(n) && n >= 0 ? n * 60 : NaN;
  };
  block.athletes.forEach(function (ath) {
    const st = Array.isArray(ath && ath.stats) ? ath.stats : [];
    const status = String(ath && (ath.status || ath.shortStatus || ath.displayStatus) || "").toLowerCase();
    const explicitDnp = !!(ath && (ath.didNotPlay === true || ath.inactive === true || ath.notPlayed === true)) || /dnp|inactive|did not play|not active/.test(status);
    const minuteRaw = st[iMin];
    const seconds = parseMinutesSeconds(minuteRaw);
    if (explicitDnp || (Number.isFinite(seconds) && seconds <= 0)) return;
    if (!Number.isFinite(seconds)) { invalidActiveRows++; return; }
    const fg = _parseMadeAttempted(st[iFg]);
    const ft = _parseMadeAttempted(st[iFt]);
    const orb = parseCount(st[iOrb]);
    const tov = parseCount(st[iTov]);
    const valid = bbStrictFinite(fg.attempted) && fg.attempted >= 0 &&
      bbStrictFinite(ft.attempted) && ft.attempted >= 0 && Number.isFinite(orb) && Number.isFinite(tov);
    if (!valid) { invalidActiveRows++; return; }
    totals.fga += fg.attempted; totals.fta += ft.attempted; totals.oreb += orb; totals.tov += tov;
    activeRows++;
  });
  if (!activeRows || invalidActiveRows || !(totals.fga > 0)) return sMap;
  sMap.fieldGoalsAttempted = totals.fga;
  sMap.freeThrowsAttempted = totals.fta;
  sMap.offensiveRebounds = totals.oreb;
  sMap.turnovers = totals.tov;
  sMap.__playerFallbackComplete = true;
  sMap.__playerFallbackActiveRows = activeRows;
  return sMap;
}

const BB_FT_POSSESSION_COEFFICIENT = 0.44;

function bbEstimateTeamPossessions(fga, fta, oreb, tov) {
  if (!(bbStrictFinite(fga) && Number(fga) > 0 && bbStrictFinite(fta) && Number(fta) >= 0 && bbStrictFinite(oreb) && Number(oreb) >= 0 && bbStrictFinite(tov) && Number(tov) >= 0)) return NaN;
  return Number(fga) + BB_FT_POSSESSION_COEFFICIENT * Number(fta) - Number(oreb) + Number(tov);
}

function bbBuildPaceAuditFeatureSide(base, extra, opponentExtra, points, opponentBase) {
  base = base || {}; extra = extra || {}; opponentExtra = opponentExtra || {}; opponentBase = opponentBase || {};
  const ratio = (n, d) => Number.isFinite(Number(n)) && Number.isFinite(Number(d)) && Number(d) > 0 ? Number((Number(n) / Number(d)).toFixed(5)) : null;
  const fga = Number.isFinite(base.fga) ? base.fga : null;
  const fta = Number.isFinite(base.fta) ? base.fta : null;
  const oreb = Number.isFinite(base.oreb) ? base.oreb : null;
  const tov = Number.isFinite(base.tov) ? base.tov : null;
  const fgm = Number.isFinite(extra.fgm) ? extra.fgm : null;
  const tpm = Number.isFinite(extra.tpm) ? extra.tpm : null;
  const tpa = Number.isFinite(extra.tpa) ? extra.tpa : null;
  const ftm = Number.isFinite(extra.ftm) ? extra.ftm : null;
  const dreb = Number.isFinite(extra.dreb) ? extra.dreb : null;
  const oppDreb = Number.isFinite(opponentExtra.dreb) ? opponentExtra.dreb : null;
  const tsa = Number.isFinite(fga) && Number.isFinite(fta) ? fga + BB_FT_POSSESSION_COEFFICIENT * fta : null;
  const tovDen = Number.isFinite(fga) && Number.isFinite(fta) && Number.isFinite(tov) ? fga + BB_FT_POSSESSION_COEFFICIENT * fta + tov : null;
  const orebDen = Number.isFinite(oreb) && Number.isFinite(oppDreb) ? oreb + oppDreb : null;
  const available = [];
  const out = {
    fgm, fga, tpm, tpa, ftm, fta, oreb, dreb, drebPct: Number.isFinite(dreb) && dreb >= 0 && Number.isFinite(Number(opponentBase.oreb)) && Number(opponentBase.oreb) >= 0 && dreb + Number(opponentBase.oreb) > 0 ? ratio(dreb, dreb + Number(opponentBase.oreb)) : null,
    assists: Number.isFinite(extra.ast) ? extra.ast : null,
    steals: Number.isFinite(extra.stl) ? extra.stl : null,
    blocks: Number.isFinite(extra.blk) ? extra.blk : null,
    personalFouls: Number.isFinite(extra.pf) ? extra.pf : null,
    turnovers: tov,
    efg: Number.isFinite(fgm) && Number.isFinite(tpm) ? ratio(fgm + 0.5 * tpm, fga) : null,
    twoPointPct: Number.isFinite(fgm) && Number.isFinite(tpm) && Number.isFinite(fga) && Number.isFinite(tpa) ? ratio(fgm - tpm, fga - tpa) : null,
    ts: Number.isFinite(points) && Number.isFinite(tsa) ? ratio(points, 2 * tsa) : null,
    tovPct: Number.isFinite(tovDen) ? ratio(tov, tovDen) : null,
    orebPct: Number.isFinite(orebDen) ? ratio(oreb, orebDen) : null,
    freeThrowRate: Number.isFinite(fta) ? ratio(fta, fga) : null,
    fieldGoalPct: Number.isFinite(fgm) ? ratio(fgm, fga) : null,
    threePointPct: Number.isFinite(tpm) ? ratio(tpm, tpa) : null,
    freeThrowPct: Number.isFinite(ftm) ? ratio(ftm, fta) : null,
    threePointAttemptRate: Number.isFinite(tpa) ? ratio(tpa, fga) : null};
  ["efg", "twoPointPct", "ts", "tovPct", "orebPct", "drebPct", "freeThrowRate", "fieldGoalPct", "threePointPct", "freeThrowPct", "threePointAttemptRate"].forEach(k => { if (Number.isFinite(out[k])) available.push(k); });
  out.availableFeatures = available;
  out.featureCount = available.length;
  return out;
}

function bbPaceAuditRelativeDisagreement(a, b) {
  const x = Number(a), y = Number(b);
  if (!(Number.isFinite(x) && x > 0 && Number.isFinite(y) && y > 0)) return NaN;
  return Math.abs(x - y) / ((x + y) / 2);
}

function normalizeTeamName(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/\ba&m\b/g, "a and m")
    .replace(/[.''()<>&"]/g, "")
    .replace(/\bsaint\b/g, "st")
    .replace(/&/g, " and ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeDashes(str) {
  return String(str ?? "").replace(/[\u2013\u2014\u2212]/g, "-");
}

function normalizeId(raw) {
  if (raw === null || raw === undefined) return "";
  const s = String(raw);
  const tMatch = s.match(/t:(\d+)/);
  if (tMatch) return tMatch[1];
  const numMatch = s.match(/^(\d+)$/);
  if (numMatch) return numMatch[1];
  return s.replace(/\D/g, "") || s;
}

function matchesTeam(competitor, teamId) {
  const tid = String(teamId);
  if (!competitor) return false;
  if (normalizeId(competitor.team?.id) === tid) return true;
  if (normalizeId(competitor.team?.uid) === tid) return true;
  if (normalizeId(competitor.uid) === tid) return true;
  if (normalizeId(competitor.id) === tid) return true;
  return false;
}

function parseMarketRangeMeta(val) {
  if (val === null || val === undefined || !String(val).trim()) return null;
  const raw = String(val).trim();
  const normalizedRaw = normalizeDashes(raw).replace(/(?<!\d),(\d{1,2})(?!\d)/g, ".$1").replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2");  
  const normalizeLine = (num) => Number(num);
  const finitePositive = (num) => Number.isFinite(num) && num > 0;
  const rangeMatch = normalizedRaw.match(
    /^([+-]?(?:\d{1,4}(?:\.\d+)?|\.\d+))\s*-\s*([+-]?(?:\d{1,4}(?:\.\d+)?|\.\d+))$/,
  );
  if (rangeMatch) {
    const a = Number(rangeMatch[1]);
    const b = Number(rangeMatch[2]);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
      return {
        raw,
        normalizedRaw,
        low: null,
        high: null,
        mid: null,
        width: null,
        isRange: true,
        invalid: true,
        invalidReason: "Market range endpoints are not finite numbers"};
    }
    const reversed = b < a;
    const lowRaw = Math.min(a, b);
    const highRaw = Math.max(a, b);
    const width = highRaw - lowRaw;
    const midRaw = (lowRaw + highRaw) / 2;
    return {
      raw,
      normalizedRaw,
      low: lowRaw,
      high: highRaw,
      mid: normalizeLine(midRaw),
      width: Number(width.toFixed(10)),
      rawLow: lowRaw,
      rawHigh: highRaw,
      rawMidpoint: midRaw,
      isRange: true,
      invalid: false,
      reversed};
  }
  const singleMatch = normalizedRaw.match(/^([+-]?(?:\d{1,4}(?:\.\d+)?|\.\d+))$/);
  if (singleMatch) {
    const x = Number(singleMatch[1]);
    if (!Number.isFinite(x) || x <= 0) return { raw, normalizedRaw, low: null, high: null, mid: null, width: null, isRange: false, invalid: true, invalidReason: "Market line must be greater than zero" };
    const line = normalizeLine(x);
    return {
      raw,
      normalizedRaw,
      low: x,
      high: x,
      mid: line,
      width: 0,
      rawLow: x,
      rawHigh: x,
      rawMidpoint: x,
      isRange: false,
      invalid: false};
  }
  const looksRangeLike = /[-–—]/.test(raw);
  return {
    raw,
    normalizedRaw,
    low: null,
    high: null,
    mid: null,
    width: null,
    isRange: false,
    invalid: true,
    invalidReason: looksRangeLike
      ? "Malformed market range: both endpoints must be numeric"
      : "Malformed market line: expected a numeric line or numeric range"};
}

function forcePickNoPlayWithNote(pickRow, noteText) {
  if (!pickRow) return pickRow;
  pickRow.pick = "NO PLAY";
  pickRow.displayPick = "NO PLAY";
  pickRow.bufferedPickText = "NO PLAY";
  pickRow.confidence = null                ;
  pickRow.isLock = false;
  pickRow.lockRestricted = true;
  const reason = String(noteText || pickRow.noPlayReason || pickRow.whyPick || "").trim();
  if (reason) {
    pickRow.noPlayReason = reason;
    pickRow.whyPick = reason;
  }
  if (pickRow.note) pickRow.noteBeforeNoPlay = pickRow.note;
  pickRow.note = null;
  pickRow.intelligenceNote = null;
  pickRow.reconNote = null;
  return pickRow;
}

function applySiblingMarketContradictionGate(picks, rawMarketInputs) {
  if (!Array.isArray(picks) || !picks.length) return picks;
  const raw = rawMarketInputs || {};
  const lineOf = function (key) {
    const meta =
      typeof parseMarketRangeMeta === "function" ? parseMarketRangeMeta(raw[key] || "") : null;
    if (meta && !meta.isRange && !meta.invalid && Number.isFinite(meta.mid)) return meta.mid;
    const row = picks.find(function (p) {
      return p && p.marketKey === key;
    });
    if (row && Number.isFinite(row.line)) return row.line;
    return NaN;
  };
  const forceKeys = function (keys, note, outlierKey) {
    picks.forEach(function (p) {
      if (!p || (outlierKey ? p.marketKey !== outlierKey : keys.indexOf(p.marketKey) < 0)) return;
      if (p.pick === "NO PLAY" || p.pick === "NaN") {
        const prev = String(p.note || "");
        if (note && prev.indexOf(note) < 0) {
          p.note = prev ? note + " · " + prev : note;
        }
        bbSetFinalConfidenceGrade(p, null);
        return;
      }
      forcePickNoPlayWithNote(p, note);
      p.marketContradictionBlocked = true;
    });
  };
  const pickEdgeScale = (key) => {
    const p = picks.find((x) => x && x.marketKey === key);
    const e = Number(p?.edge);
    return Number.isFinite(e) ? Math.abs(e) : 0;
  };
  const pickProjection = (key) => {
    const p = picks.find((x) => x && x.marketKey === key);
    return bbStrictFinite(p?.proj) ? Number(p.proj) : NaN;  
  };
  const pickVol = (key) => {
    const p = picks.find((x) => x && x.marketKey === key);
    return bbStrictFinite(p?.volatility) && Number(p.volatility) > 0 ? Number(p.volatility) : NaN;
  };
  const contradictionThreshold = (keys) => {
    const vols = keys.map(pickVol);
    if (vols.every(Number.isFinite)) return Math.max(3, 0.6 * Math.sqrt(vols.reduce((a, v) => a + v * v, 0)));
    const errors = keys.map((k) => {
      const p = picks.find((x) => x && x.marketKey === k);
      return bbStrictFinite(p?.edge) ? Number(p.edge) : NaN;
    }).filter(Number.isFinite);
    const mean = errors.length ? errors.reduce((a,b) => a+b,0) / errors.length : 0;
    const variance = errors.length > 1 ? errors.reduce((a,b) => a + (b-mean)*(b-mean),0) / (errors.length-1) : 0;
    return Math.max(3, 0.6 * Math.sqrt(Math.max(0, variance)));
  };
  const blockOutlier = (keys, note) => {
    const targetKey = keys[keys.length - 1];
    const componentKeys = keys.slice(0, -1);
    if (!keys.every((k) => Number.isFinite(lineOf(k)) && Number.isFinite(pickProjection(k)))) return;
    const observed = componentKeys.map(lineOf).reduce((s,v) => s + v, 0) - lineOf(targetKey);
    const expected = componentKeys.map(pickProjection).reduce((s,v) => s + v, 0) - pickProjection(targetKey);
    if (!Number.isFinite(observed) || !Number.isFinite(expected)) return;
    const residual = observed - expected;
    const threshold = contradictionThreshold(keys);
    if (Math.abs(residual) <= threshold) return;
    const outlier = keys
      .map((key) => {
        const line = lineOf(key), proj = pickProjection(key);
        const sd = keys.every((k) => Number.isFinite(pickVol(k))) ? pickVol(key) : 1;
        return { key, error: Number.isFinite(line) && Number.isFinite(proj) ? Math.abs(line - proj) / sd : -Infinity };
      })
      .sort((a,b) => b.error - a.error)[0]?.key;
    keys.forEach((k) => {
      const pk = picks.find((x) => x && x.marketKey === k);
      if (!pk) return;
      (pk.crossMarketSignals = pk.crossMarketSignals || []).push({ id: "T6", level: k === outlier ? "BLOCK" : "WARN", note: note + " (residual " + residual.toFixed(1) + " > " + threshold.toFixed(1) + (outlier ? ", outlier " + outlier : "") + ")" });
    });
    if (outlier) forceKeys(keys, note + " (outlier: " + outlier + ")", outlier);
  };
  const _fin = (v) => Number.isFinite(v);
  const _ta = lineOf("team_a"), _tb = lineOf("team_b"), _ft = lineOf("ft");
  if (_fin(_ta) && _fin(_tb) && _fin(_ft)) {
    blockOutlier(["team_a", "team_b", "ft"], "Market contradiction: Team A + Team B vs FT lines");
  }
  const _h1a = lineOf("h1_team_a"), _h1b = lineOf("h1_team_b"), _h1 = lineOf("h1");
  if (_fin(_h1a) && _fin(_h1b) && _fin(_h1)) {
    blockOutlier(["h1_team_a", "h1_team_b", "h1"], "Market contradiction: 1H Team A + 1H Team B vs 1H lines");
  }
  return picks;
}

function bbRecentFormEvidence(sample, line, side, windowN, minValidOverride) {
  const P = BB_PROTECTED_EDGE_POLICY.recentForm;
  const L = Number(line);
  const win = Number.isFinite(windowN) && windowN > 0 ? windowN : P.window;
  const vals = [];
  if (Array.isArray(sample)) for (const x of sample) { if (!bbStrictFinite(x)) continue; const v = Number(x); if (v >= 0) vals.push(v); if (vals.length >= win) break; }
  let support = 0, push = 0, against = 0;
  vals.forEach((v) => { if (v === L) push++; else if ((side === "OVER") === (v > L)) support++; else against++; });
  const n = vals.length;
  const share = n ? support / n : NaN;
  let status = "INSUFFICIENT";
  const _mv = Number.isFinite(minValidOverride) && minValidOverride > 0 ? minValidOverride : P.minValid;
  if (Number.isFinite(L) && L > 0 && n >= _mv) status = share + 1e-9 >= P.minShare ? "PASS" : "FAIL";
  return { side, line: L, n, support, push, against, share, required: P.minShare, minValid: _mv, status };
}

function bbSampleStats(arr) {
  const values=Array.isArray(arr)?arr.filter(bbStrictFinite).map(Number).slice(0,5):[];
  return {n:values.length,mean:values.length?values.reduce((a,b)=>a+b,0)/values.length:NaN,values:values};
}

function bbLastWindowMode(league, market) {
  void league; void market;
  return "last5_equal_per_game";
}

function bbWeightedWindow(clean, weights, rho, maxN) {
  void weights; void rho;
  const selected = Array.isArray(clean) ? clean.slice(0, 5) : [];
  const values = selected.map((x) => x && bbStrictFinite(x.value) ? Number(x.value) : NaN).filter(Number.isFinite);
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : NaN;
}

function bbCombineRecentWindows(clean, weights, league, market) {
  void weights; void league; void market;
  return bbWeightedWindow(clean, null, 1, 5);
}

function avg(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return NaN;
  const values = arr.filter(bbStrictFinite).map(Number);
  if (!values.length) return NaN;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function bbArithmeticMean(values) {
  const clean = Array.isArray(values) ? values.filter((v) => bbStrictFinite(v)).map(Number) : [];
  return clean.length ? clean.reduce((sum, v) => sum + v, 0) / clean.length : NaN;
}

function bbP3SameEventTime(a, b) {
  const ams=bbParseEventTimeMs(a), bms=bbParseEventTimeMs(b);
  return Number.isFinite(ams)&&Number.isFinite(bms)&&Math.abs(ams-bms)<=1000;
}

function bbP3SampleVariance(values) {
  if(!Array.isArray(values)||values.length<2)return NaN;
  const m=bbArithmeticMean(values); return values.reduce((s,v)=>s+Math.pow(Number(v)-m,2),0)/(values.length-1);
}

function bbP3Tcritical95(df) {
  if(!Number.isFinite(df)||df<=0)return NaN;
  if(df<1)return Infinity;
  const table=[[1,12.706],[2,4.303],[3,3.182],[4,2.776],[5,2.571],[6,2.447],[7,2.365],[8,2.306],[9,2.262],[10,2.228],[12,2.179],[15,2.131],[20,2.086],[25,2.060],[30,2.042]];
  let critical=table[0][1];
  for(const pair of table) { if(Math.floor(df)>=pair[0]) critical=pair[1]; else break; }
  return critical;
}

function bbP3DescribeTrend(recent, prior, metric) {
  const a=Array.isArray(recent)?recent.filter(bbStrictFinite).map(Number):[], b=Array.isArray(prior)?prior.filter(bbStrictFinite).map(Number):[];
  const base={status:"INSUFFICIENT_SAMPLE",direction:"UNDETERMINED",recentN:a.length,priorN:b.length,delta:NaN,ci95:[NaN,NaN],method:"Welch 95% CI on disjoint non-overlapping game blocks",usesForProjection:false};
  if(a.length<2||b.length<2)return base;
  const delta=bbArithmeticMean(a)-bbArithmeticMean(b), va=bbP3SampleVariance(a), vb=bbP3SampleVariance(b);
  const se2=va/a.length+vb/b.length;
  if (!Number.isFinite(se2) || se2 <= 0) {
    return Object.assign({}, base, { status:"DESCRIPTIVE_ONLY", direction:"NO_CLEAR_DIFFERENCE", delta:delta,
      ci95:[NaN,NaN], method:"Welch 95% CI unavailable because observed within-block variance is zero or invalid", df:NaN });
  }
  let df=(va/a.length+vb/b.length)**2/((va/a.length)**2/(a.length-1)+(vb/b.length)**2/(b.length-1));
  if (!Number.isFinite(df) || df <= 0) df=NaN;
  const critical=bbP3Tcritical95(df), margin=critical*Math.sqrt(se2);
  const lo=delta-margin, hi=delta+margin;
  const isAllowed=String(metric||"scored").toLowerCase()==="allowed";
  let direction="NO_CLEAR_DIFFERENCE";
  if(isAllowed ? hi<0 : lo>0) direction="IMPROVING";
  else if(isAllowed ? lo>0 : hi<0) direction="DECLINING";
  return Object.assign({},base,{status:"DESCRIPTIVE_ONLY",direction,delta,ci95:[lo,hi],df:df});
}

function bbP3EstimateEffectiveSampleSize(values) {
  const a = Array.isArray(values) ? values.map(Number).filter(Number.isFinite) : [];
  const n = a.length;
  if (n < 4) return { value:null, n:n, method:"lag1_ar1_approximation", status:"INSUFFICIENT_SAMPLE", usedForProjection:false };
  const mean = a.reduce((x,y)=>x+y,0)/n;
  let denom = 0, cross = 0;
  for (let i=0;i<n;i++) { const d=a[i]-mean; denom += d*d; if (i>0) cross += d*(a[i-1]-mean); }
  if (!(denom > 1e-12)) return { value:null, n:n, method:"lag1_ar1_approximation", status:"ZERO_VARIANCE", usedForProjection:false };
  const rho = Math.max(-0.99, Math.min(0.99, cross/denom));
  const effective = rho <= 0 ? n : Math.max(1, Math.min(n, n*(1-rho)/(1+rho)));
  return { value:Number(effective.toFixed(3)), n:n, lag1Autocorrelation:Number(rho.toFixed(5)),
    method:"lag1_ar1_approximation", status:"ESTIMATED_DESCRIPTIVE_ONLY", usedForProjection:false };
}

function stdDev(arr) {
  const clean = cleanSeries(arr).slice(0, 5).map(x => x.value);
  if (clean.length < 2) return NaN;
  const mean = clean.reduce((a, b) => a + b, 0) / clean.length;
  const variance = clean.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / (clean.length - 1);
  return Math.sqrt(variance);
}

function makeTrackedMatchupKey(pick) {
  const home = normalizeTeamName(pick?.homeTeam || "");
  const away = normalizeTeamName(pick?.awayTeam || "");
  if (!home && !away) return "";
  return [home, away].sort().join(" vs ");
}

function computeClv(side, lineAtPick, closingLine) {
  if (lineAtPick === null || lineAtPick === undefined || lineAtPick === "" || closingLine === null || closingLine === undefined || closingLine === "") return null;  
  const lp = Number(lineAtPick);
  const cl = Number(closingLine);
  if (!Number.isFinite(lp) || !Number.isFinite(cl)) return null;
  const s = String(side || "").toLowerCase();
  const d = lp - cl;
  if (s === "under" || s === "home") return Math.round(d * 100) / 100;
  if (s === "over" || s === "away") return Math.round(-d * 100) / 100;
  return null;
}

function ensureTrackedPickKeys(pick = {}) {
  const next = { ...pick };
  next.homeTeam = next.homeTeam || "—";
  next.awayTeam = next.awayTeam || "—";
  next.homeTeamKey = next.homeTeamKey || normalizeTeamName(next.homeTeam);
  next.awayTeamKey = next.awayTeamKey || normalizeTeamName(next.awayTeam);
  next.matchupKey = next.matchupKey || makeTrackedMatchupKey(next);
  next.marketKey = next.marketKey || "other";
  next.marketName = next.marketName || "—";
  next.side = next.side || "";
  const _edgeUnit = String(next.edgePctUnit || "percent").toLowerCase();
  next.edgePctUnit = ["fraction", "percent", "percentage_points"].includes(_edgeUnit) ? _edgeUnit : "percent";
  {
    const _mk = String(next.marketKey || "").toLowerCase();
  }
  next.inputSource = next.inputSource || "unknown";
  next.isLock = !!next.isLock;
  const _canonicalGrade = typeof bbCanonicalPredictionGrade === "function"
    ? bbCanonicalPredictionGrade(next)
    : bbNormalizeGradeLabel(next.confidence || next.confidenceGrade || next?.diagnostics?.confidenceGrade || "");
  next.confidence = _canonicalGrade;
  next.confidenceGrade = _canonicalGrade;
  next.originalConfidenceGrade = bbNormalizeGradeLabel(next.originalConfidenceGrade || _canonicalGrade);
  next.projection = bbStrictFinite(next.projection)
    ? Number(next.projection)
    : bbStrictFinite(next.proj)
      ? Number(next.proj)
      : null;
  next.lineAtPick = bbStrictFinite(next.lineAtPick)
    ? Number(next.lineAtPick)
    : bbStrictFinite(next.line)
      ? Number(next.line)
      : null;
  next.closingLine =
    next.closingLine !== undefined &&
    next.closingLine !== null &&
    bbStrictFinite(next.closingLine)
      ? Number(next.closingLine)
      : null;
  next.clv = (typeof computeClv === "function")
    ? computeClv(
        next.side,
        next.lineAtPick ?? next.line, next.closingLine)
    : null;
  next.edge = bbStrictFinite(next.edge) ? Number(next.edge) : null;
  next.edgePct =
    next.edgePct !== null && next.edgePct !== undefined && bbStrictFinite(next.edgePct)
      ? Math.abs(Number(next.edgePct))
      : bbStrictFinite(next.edge) && bbStrictFinite(next.lineAtPick) && Number(next.lineAtPick)
        ? Math.abs((Number(next.edge) / Number(next.lineAtPick)) * 100)
        : null;
  next.trackerSoftInfluence =
    next.trackerSoftInfluence || next?.diagnostics?.trackerSoftInfluence || null;
  next.trackerFeedback = next.trackerFeedback || next?.diagnostics?.trackerFeedback || null;
  next.lockRestricted = !!next.lockRestricted;
  next.trackerImpactKey =
    next.trackerImpactKey ||
    next?.diagnostics?.trackerImpactKey ||
    getTrackerImpactKeyFromPickLike(next);
  next.trackerImpactLabel =
    next.trackerImpactLabel ||
    next?.diagnostics?.trackerImpactLabel ||
    getTrackerImpactLabel(next.trackerImpactKey);
  next.resultStatus = String(next.resultStatus || "pending").toLowerCase();
  if (["win", "loss", "push"].includes(next.resultStatus) && !next.settledAt) {
    next.settledAt = next.manualSettledAt || next.eventDate || next.createdAt || "1970-01-01T00:00:00.000Z";
  }
  next.modelVersion = normalizeModelVersion(next.modelVersion);
  next.createdAt = next.createdAt || new Date().toISOString();
  next.signature = next.signature || makeTrackedSignature(next);
  next.pickId = next.pickId || next.signature;
  return next;
}

function getConfidenceRank(grade = "") {
  const raw = typeof bbNormalizeGradeLabel === "function" ? bbNormalizeGradeLabel(grade) : String(grade || "").trim().toUpperCase();
  if (raw === "A") return 4;
  if (raw === "B") return 3;
  if (raw === "C") return 2;
  return 0;
}

function getTrackedPickEdgeAbsPoints(pick = {}) {
  const edge = Number(pick?.edge);
  if (bbStrictFinite(edge)) return Math.abs(edge);
  const line = Number(pick?.lineAtPick ?? pick?.line);
  const pct = Number(pick?.edgePct);
  if (bbStrictFinite(pct) && bbStrictFinite(line) && line > 0) return Math.abs((pct / 100) * line);
  return NaN;
}

function labelFromKeyMap(key, map, fallback) {
  const clean = String(key || "").toLowerCase();
  return Object.prototype.hasOwnProperty.call(map, clean) ? map[clean] : fallback;
}

function getTrackerImpactKeyFromPickLike(pick = {}) {
  const action = String(pick?.trackerSoftInfluence?.action || "").toLowerCase();
  if (action === "no_play") return "blocked";
  if (action.includes("downgrade")) return "downgraded";
  if (action.includes("boost")) return "boosted";
  if (action.includes("lock_restrict") || pick?.lockRestricted) return "restricted";
  if (pick?.trackerFeedback || pick?.teamMemory) return "observed";
  return "none";
}

function getTrackerImpactLabel(key = "") {
  return labelFromKeyMap(
    key || "none",
    {
      blocked: "Blocked",
      downgraded: "Downgraded",
      boosted: "Boosted",
      restricted: "Lock restricted",
      observed: "Observed"},
    "No tracker change"
  );
}

function getLatestSeenLineForTrackedPick(pick = {}) {
  const cl = Number(pick?.closingLine);
  return bbStrictFinite(cl) && cl > 0 ? cl : null;
}

function getTrackedPickLineMoveProxy(pick = {}) {
  const lineAtPick = Number(pick?.lineAtPick ?? pick?.line);
  const latestLine = getLatestSeenLineForTrackedPick(pick);
  const side = String(pick?.side || getPickSideFromText(pick?.predictionText || "")).toLowerCase();
  if (
    !bbStrictFinite(lineAtPick) ||
    lineAtPick <= 0 ||
    !bbStrictFinite(latestLine) ||
    !["over", "under"].includes(side)
  ) {
    return {
      state: "unknown",
      delta: null,
      latestLine: bbStrictFinite(latestLine) ? latestLine : null,
      favorable: null};
  }
  const delta = Number((latestLine - lineAtPick).toFixed(2));
  if (Math.abs(delta) < 0.24) {
    return {
      state: "flat",
      delta,
      latestLine,
      favorable: null};
  }
  const favorable = side === "over" ? latestLine > lineAtPick : latestLine < lineAtPick;
  return {
    state: favorable ? "favorable" : "unfavorable",
    delta,
    latestLine,
    favorable};
}

function getBestPickShadowSortScore(pick = {}) {
  const lockScore = pick?.isLock ? 1000 : 0;
  const confidenceScore = getConfidenceRank(pick?.confidenceGrade || pick?.confidence) * 100;
  const edgeScore = bbStrictFinite(getTrackedPickEdgeAbsPoints(pick))
    ? getTrackedPickEdgeAbsPoints(pick)
    : 0;
  return lockScore + confidenceScore + edgeScore;
}

function getLeagueRegulationPeriods(league) {
  const rules = getLeagueFetchRulesForLeague(league);
  const periods = bbResolveVerifiedRegulationPeriods(league, rules);
  return periods === 2 || periods === 4 ? periods : null;
}

function parseClockToSeconds(clockStr) {
  if (!clockStr || clockStr === "HALF") return null;
  const parts = String(clockStr).split(":");
  if (parts.length === 2) {
    const m = parseInt(parts[0], 10);
    const s = parseInt(parts[1], 10);
    return bbStrictFinite(m) && bbStrictFinite(s) ? m * 60 + s : null;
  }
  const raw = parseFloat(clockStr);
  return bbStrictFinite(raw) ? raw : null;
}

function secondsToClock(secs) {
  const safe = Math.max(0, Math.floor(Number(secs) || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function bbLiveInterpolatedInfo(info) {
  try {
    if (!info || info.clockFrozen === true || info.clock === "HALF" || info._expiredAt || info.clockSource === "last-play") return info;
    const secs = parseClockToSeconds(info.clock);
    const cap = Number(info.capturedAt);
    if (secs == null || !Number.isFinite(cap) || secs <= 0) return info;
    const elapsed = Math.floor((Date.now() - cap) / 1000);
    if (elapsed <= 0 || elapsed > 90) return info;
    return Object.assign({}, info, { clock: secondsToClock(Math.max(1, secs - elapsed)) });
  } catch (_interpErr) { return info; }
}

function isEspnCompetitionLive(status) {
  const t = (status && status.type) || status || {};
  const state = String(t.state || "").toLowerCase();
  const name = String(t.name || "").toUpperCase();
  const desc = String(t.description || t.detail || t.shortDetail || "").toUpperCase();
  const blob = name + " " + desc;
  if (t.completed === true || state === "post" || name === "STATUS_FINAL" || blob.includes("FINAL"))
    return { live: false, half: false };
  if (state === "pre" || name === "STATUS_SCHEDULED") return { live: false, half: false };
  const half =
    blob.includes("HALFTIME") ||
    blob.includes("HALF TIME") ||
    blob.includes("HALF-TIME") ||
    /\bHT\b/.test(blob);
  const breakish =
    half ||
    blob.includes("END_PERIOD") ||
    blob.includes("END OF") ||
    blob.includes("END PERIOD") ||
    blob.includes("INTERMISSION") ||
    blob.includes("TIMEOUT") ||
    blob.includes("BREAK");
  const live =
    state === "in" ||
    blob.includes("PROGRESS") ||
    blob.includes("IN-PROGRESS") ||
    breakish;
  return { live: !!live, half: !!half };
}

function trackedLineSegment(pick) {
  const n = pick == null ? NaN : Number(pick.line);
  if (Number.isFinite(n)) return String(n);
  return "noline";
}

function makeTrackerActiveMergeKey(pick = {}) {
  const safe = ensureTrackedPickKeys(pick);
  return [
    (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(safe.league || "") : String(safe.league || "").toLowerCase().trim()),
    String(safe.eventId || (function () {
      const names = [safe.homeTeam || safe.teamAName || safe.teamA || "", safe.awayTeam || safe.teamBName || safe.teamB || ""]
        .map((v) => typeof bbNormTeam === "function" ? bbNormTeam(v).join(" ") : String(v).toLowerCase().trim()).filter(Boolean).sort();
      const when = safe.eventDate || safe.startTime || safe.kickoffTime || safe.scheduledAt || "";
      const whenText = String(when || "").trim();
      const hasKickoffPrecision = /^(?:19|20)\d{2}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(whenText) || /^\d{10,13}$/.test(whenText);
      const parsed = hasKickoffPrecision
        ? (typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(when) : Date.parse(whenText))
        : NaN;
      if (names.length === 2 && Number.isFinite(parsed)) return "nf:" + names.join("~") + ":" + parsed;
      const hasNamedFixture = names.length === 2;
      const hasFixtureDate = !!String(when || "").trim();
      const generatedSignature = makeTrackedSignature(safe);
      const suppliedIdentity = safe.id || (safe.pickId && safe.pickId !== generatedSignature ? safe.pickId : null) ||
        (safe.signature && safe.signature !== generatedSignature ? safe.signature : null);
      let fallbackIdentity = suppliedIdentity;
      if (!fallbackIdentity && hasNamedFixture) {
        fallbackIdentity = generatedSignature + ":created:" + String(safe.createdAt || safe.updatedAt || "unknown");
      }
      if (!fallbackIdentity) {
        fallbackIdentity = "unidentified-created:" + String(safe.createdAt || safe.updatedAt || "unknown") + ":" +
          String(safe.marketKey || "") + ":" + String(safe.side || "") + ":" + trackedLineSegment(safe);
      }
      return "nf-pick:" + String(fallbackIdentity);
    })()),
    String(safe.marketKey || ""),
    String(safe.side || "").toLowerCase(),
    trackedLineSegment(safe)].join("|");
}

function collectTrackedPickKeys(pick, extra) {
  const keys = [];
  const add = (s) => {
    if (s) keys.push(String(s));
  };
  add(extra);
  if (pick) {
    add(typeof makeTrackedSignature === "function" ? makeTrackedSignature(pick) : "");
    add(typeof makeTrackerActiveMergeKey === "function" ? makeTrackerActiveMergeKey(pick) : "");
    add(pick.signature);
    add(pick.pickId);
  }
  return [...new Set(keys)];
}

function safeParseDate(val) {
  if (!val) return 0;
  if (typeof val === "number" || /^\d{9,13}$/.test(String(val).trim())) { const n = Number(val); return n > 0 ? (n < 1e11 ? n * 1000 : n) : 0; }  
  let ms = Date.parse(String(val));
  if (Number.isFinite(ms) && ms > 0) return ms;
  ms = Date.parse(String(val).replace(/-/g, "/").replace("T", " "));
  if (Number.isFinite(ms) && ms > 0) return ms;
  return 0;
}

function makeTrackedSignature(pick) {
  const _lineSegment = trackedLineSegment(pick);
  return [
    pick.eventId || "",
    pick.eventDate || "",
    pick.league || "",
    normalizeTeamName(pick.homeTeam || ""),
    normalizeTeamName(pick.awayTeam || ""),
    pick.marketKey || "",
    _lineSegment,
    pick.side || ""].join("|");
}

function getTrackedPickTimeMs(pick) {
  if (!pick) return 0;
  const candidates = [pick.eventDate, pick.createdAt, pick.settledAt];
  for (const raw of candidates) {
    if (!raw) continue;
    const ms = safeParseDate(raw);
    if (ms > 0) return ms;
  }
  return 0;
}

function isTrackedPickVisibleOnPage(pick) {
  if (!pick) return false;
  const status = String(pick.resultStatus || "pending").toLowerCase();
  const now = Date.now();
  const gameTs =
    safeParseDate(pick.eventDate) || safeParseDate(pick.createdAt) || safeParseDate(pick.settledAt);
  if (!gameTs) return false;
  if ((now - gameTs) / (1000 * 60 * 60 * 24) > 7) return false;
  if (status === "pending") {
    return (now - gameTs) / (1000 * 60 * 60) < 48;
  }
  const settledTs =
    safeParseDate(pick.settledAt) ||
    safeParseDate(pick.manualSettledAt) ||
    gameTs;
  return now - settledTs < TRACKER_SETTLED_VISIBLE_MS;
}

function getEmpiricalPriorWinRate(side, broadPicks) {
  const relevant = broadPicks.filter(
    (p) =>
      String(p.side || "").toLowerCase() === side &&
      (p.resultStatus === "win" || p.resultStatus === "loss"),
  );
  if (relevant.length < 30) return 50;
  const wins = relevant.filter((p) => p.resultStatus === "win").length;
  return Math.min(60, Math.max(40, (wins / relevant.length) * 100));
}

function computeTrackerSignalBuckets(eligiblePicks, priorGames = 12) {
  const buckets = {};
  const bySideGlobal = { over: [], under: [] };
  eligiblePicks.forEach((p) => {
    const side = String(p.side || "").toLowerCase();
    if (side === "over" || side === "under") bySideGlobal[side].push(p);
  });
  const globalPrior = {
    over: getEmpiricalPriorWinRate("over", eligiblePicks) / 100,
    under: getEmpiricalPriorWinRate("under", eligiblePicks) / 100};
  const byLeagueSide = {};
  eligiblePicks.forEach((p) => {
    const side = String(p.side || "").toLowerCase();
    if (side !== "over" && side !== "under") return;
    const key = p.league + "|" + side;
    if (!byLeagueSide[key]) byLeagueSide[key] = [];
    byLeagueSide[key].push(p);
  });
  const byLeagueMarketSide = {};
  eligiblePicks.forEach((p) => {
    const side = String(p.side || "").toLowerCase();
    if (side !== "over" && side !== "under") return;
    const key = p.league + "|" + p.marketKey + "|" + side;
    if (!byLeagueMarketSide[key]) byLeagueMarketSide[key] = [];
    byLeagueMarketSide[key].push(p);
  });
  Object.keys(byLeagueMarketSide).forEach((key) => {
    const [league, marketKey, side] = key.split("|");
    const l3Picks = byLeagueMarketSide[key];
    const l2Picks = byLeagueSide[league + "|" + side] || [];
    const l2Wins = l2Picks.filter((p) => p.resultStatus === "win").length;
    const l2Total = l2Picks.length;
    const l2Posterior = (l2Wins + priorGames * globalPrior[side]) / (l2Total + priorGames);
    const l3Wins = l3Picks.filter((p) => p.resultStatus === "win").length;
    const l3Total = l3Picks.length;
    let posterior;
    if (l3Total < 15) {
      posterior = (l3Wins + priorGames * l2Posterior) / (l3Total + priorGames);
    }   else {
      const l3Weight = clampNumber((l3Total - 15) / 35, 0, 1);
      posterior = (1 - l3Weight) * l2Posterior + l3Weight * (l3Wins / l3Total);
    }
    buckets[key] = { posterior: Number(posterior.toFixed(4)), sampleSize: l3Total };
  });
  return buckets;
}

function getPickSideFromText(text) {
  const raw = String(text || "")
    .trim()
    .toUpperCase();
  const normalized = raw.startsWith("LEAN ") ? raw.slice(5).trim() : raw;
  if (normalized.startsWith("OVER")) return "over";
  if (normalized.startsWith("UNDER")) return "under";
  if (normalized.startsWith("HOME")) return "home";
  if (normalized.startsWith("AWAY") || normalized.startsWith("TEAM B")) return "away";
  if (normalized.startsWith("TEAM A")) return "home";
  return "";
}

function bbEspnNotPlayed(status) {
  try {
    var t = (status && typeof status === "object" && status.type) || status || {};
    var name = String(typeof t === "string" ? t : (t.name || t.state || "")).toUpperCase();
    var desc = String(typeof t === "object" ? (t.description || t.shortDetail || "") : "").toUpperCase();
    var invalid = /POSTPONED|CANCEL|SUSPEND|ABANDON|FORFEIT|DELAY|WALKOVER|VOID|NO[ _-]?CONTEST|NOT[ _-]?PLAYED/;
    return invalid.test(name) || invalid.test(desc);
  } catch (_e) { return true; }
}

function isPickPeriodComplete(marketKey, currentPeriod, isHalfTime, isGameFinal, regulationPeriods, periodClock, statusText) {
  const key = String(marketKey || "").toLowerCase();
  const isPeriodMarket = key === "h1" || key.startsWith("h1_") || key === "hq" || key === "lq" || /^q[1-4]$/.test(key) || /^q1_team_[ab]$/.test(key);
  const regP = Number(regulationPeriods);
  if (isPeriodMarket && regP !== 2 && regP !== 4) return false;
  if ((key === "hq" || key === "lq" || /^q[1-4]$/.test(key) || /^q1_team_[ab]$/.test(key)) && regP !== 4) return false;
  if (isGameFinal) return true;
  const p = Number(currentPeriod || 0);
  const clock = String(periodClock || "").trim();
  const clockAtZero = /^(?:0(?:\.0+)?|00?:00|0:00)$/.test(clock);
  const statusBlob = String(statusText || "").toUpperCase();
  const explicitBreak = /END[_ ]?PERIOD|END OF (?:THE )?(?:FIRST|1ST|Q1|SECOND|2ND|Q2|THIRD|3RD|Q3|QUARTER|PERIOD|HALF)|HALFTIME|HALF TIME|INTERMISSION/.test(statusBlob);
  const periodHasEnded = clockAtZero || explicitBreak;
  if (marketKey === "h1" || marketKey === "h1_team_a" || marketKey === "h1_team_b") {
    if (regP === 2) return p >= 2 || !!isHalfTime || (p === 1 && periodHasEnded);
    return p >= 3 || !!isHalfTime || (p === 2 && periodHasEnded);
  }
  const _qEarly = /^q([1-3])$/.exec(key);
  if (_qEarly) { const _n = Number(_qEarly[1]); return p > _n || (p === _n && periodHasEnded) || (_n <= 2 && !!isHalfTime && p >= 2); }  
  if (/^q1_team_[ab]$/.test(key)) return p > 1 || (p === 1 && periodHasEnded);
  if (key === "hq" || key === "lq" || key === "q4") return p > regP;  
  if (key === "h2") {
    if (regP !== 2 && regP !== 4) return false;
    return p > regP || (p === regP && periodHasEnded);
  }
  return false;
}

function bbSettleNum(v) {
  if (v === null || v === undefined || v === "") return NaN;
  const raw = typeof v === "object" ? (v.value ?? v.displayValue) : v;
  if (!bbStrictFinite(raw)) return NaN;
  const n = Number(raw);
  return Number.isInteger(n) ? n : NaN;
}

function bbSettleScoresFromCompetition(pick, competition, allowPartialSettlement = false) {
  const comps = (competition && competition.competitors) || [];
  const home = comps.find((c) => c.homeAway === "home") || comps[0];
  const away = comps.find((c) => c.homeAway === "away") || comps[1];
  if (!home || !away) return null;
  const ftH = bbSettleNum(home.score), ftA = bbSettleNum(away.score);
  const lsH = Array.isArray(home.linescores) ? home.linescores : [];
  const lsA = Array.isArray(away.linescores) ? away.linescores : [];
  let h1H = NaN, h1A = NaN;
  const regP = typeof getLeagueRegulationPeriods === "function"
    ? getLeagueRegulationPeriods(pick && pick.league)
    : getLeagueRegulationPeriods(pick && pick.league || "");
  const _eligibility = getLeagueMarketEligibility(pick && pick.league || "", pick && pick.marketKey || "");
  if (!_eligibility.playable) return null;
  const status = competition && competition.status;
  const period = Number(status && status.period || 0);
  const halfInfo = typeof isEspnCompetitionLive === "function"
    ? isEspnCompetitionLive(status)
    : { half: /HALFTIME|HALF TIME|\bHT\b/i.test(String(status && (status.type?.name || status.type?.description) || "")) };
  const statusText = [status?.type?.name, status?.type?.description, status?.type?.shortDetail, status?.displayClock].filter(Boolean).join(" ");
  const h1PeriodComplete = !!allowPartialSettlement && isPickPeriodComplete(
    pick && pick.marketKey, period, !!halfInfo.half, false, regP, status?.displayClock, statusText
  );
  if (lsH.length === lsA.length && lsH.length >= 1) {
    if (regP === 2) {
      h1H = bbSettleNum(lsH[0]);
      h1A = bbSettleNum(lsA[0]);
    }   else if (regP === 4 && (lsH.length >= 4 || (h1PeriodComplete && lsH.length >= 2))) {
      const q1H = bbSettleNum(lsH[0]), q2H = bbSettleNum(lsH[1]);
      const q1A = bbSettleNum(lsA[0]), q2A = bbSettleNum(lsA[1]);
      if ([q1H, q2H, q1A, q2A].every(Number.isFinite)) {
        h1H = q1H + q2H;
        h1A = q1A + q2A;
      }
    }   else if (regP === 4 && h1PeriodComplete && period === 2 && lsH.length === 1) {
      const q1H = bbSettleNum(lsH[0]), q1A = bbSettleNum(lsA[0]);
      if (Number.isFinite(ftH) && Number.isFinite(ftA) && Number.isFinite(q1H) && Number.isFinite(q1A) && ftH >= q1H && ftA >= q1A) {
        h1H = ftH;
        h1A = ftA;
      }
    }
  }
  if (!Number.isFinite(h1H) || !Number.isFinite(h1A)) { h1H = NaN; h1A = NaN; }
  const final = bbIsCompetitionFinalStatus(competition);
  let h2H = NaN, h2A = NaN;
  if (final && lsH.length === lsA.length) {
    if (regP === 4 && lsH.length >= 4) {
      const q3H = bbSettleNum(lsH[2]), q4H = bbSettleNum(lsH[3]);
      const q3A = bbSettleNum(lsA[2]), q4A = bbSettleNum(lsA[3]);
      if ([q3H, q4H, q3A, q4A].every(Number.isFinite)) { h2H = q3H + q4H; h2A = q3A + q4A; }
    } else if (regP === 2 && lsH.length >= 2) {
      h2H = bbSettleNum(lsH[1]); h2A = bbSettleNum(lsA[1]);
    }
  }
  return { ftH, ftA, h1H, h1A, h2H, h2A, final };
}

function bbScNorm(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

function bbScNameMatch(pickName, comp) {
  const p = bbScNorm(pickName);
  if (!p || !comp) return false;
  const t = comp.team || {};
  const names = [t.displayName, t.shortDisplayName, t.name, t.nickname, t.abbreviation, comp.name, comp.displayName]
    .map(bbScNorm).filter(Boolean);
  return names.some((n) => n === p);
}

function bbScPeriodOfMarket(mk) {
  const key = String(mk || "").toLowerCase();
  if (key === "h1" || key.startsWith("h1_")) return "h1";
  if (key === "h2") return "h2";
  return "ft";
}

function bbPeriodScorelineForPick(pick, competition, allowPartialSettlement = false) {
  if ((typeof bbQxIsKey === "function" && bbQxIsKey(pick && pick.marketKey)) || /^q1_team_[ab]$/.test(String(pick && pick.marketKey || "").toLowerCase())) return null;  
  const comps = (competition && competition.competitors) || [];
  const home = comps.find((c) => c.homeAway === "home") || comps[0];
  const away = comps.find((c) => c.homeAway === "away") || comps[1];
  if (!home || !away) return null;
  const val = (v) => {
    if (v === null || v === undefined || v === "") return NaN;
    const n = parseFloat(typeof v === "object" ? (v.value ?? v.displayValue) : v);
    return bbStrictFinite(n) ? n : NaN;
  };
  const lsH = Array.isArray(home.linescores) ? home.linescores : [];
  const lsA = Array.isArray(away.linescores) ? away.linescores : [];
  const per = bbScPeriodOfMarket(pick.marketKey);
  const sumIdx = (ls, idx) => idx.reduce((s, i) => s + val(ls[i]), 0);
  let h = NaN, a = NaN;
  if (per === "ft") { h = val(home.score); a = val(away.score); }
  else if (per === "h2") {
    const authoritative = typeof bbSettleScoresFromCompetition === "function" ? bbSettleScoresFromCompetition(pick, competition, false) : null;
    if (authoritative && authoritative.final && Number.isFinite(authoritative.h2H) && Number.isFinite(authoritative.h2A)) { h = authoritative.h2H; a = authoritative.h2A; }
  }
  else if (per === "h1" && lsH.length === lsA.length) {
    const authoritative = typeof bbSettleScoresFromCompetition === "function"
      ? bbSettleScoresFromCompetition(pick, competition, !!allowPartialSettlement)
      : null;
    if (authoritative && Number.isFinite(authoritative.h1H) && Number.isFinite(authoritative.h1A)) {
      h = authoritative.h1H;
      a = authoritative.h1A;
    }   else if (typeof bbSettleScoresFromCompetition !== "function") {
      const regP = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(pick && pick.league) : null;
      if (regP === 2) { h = val(lsH[0]); a = val(lsA[0]); }
      else if (regP === 4 && lsH.length >= 4) { h = sumIdx(lsH, [0, 1]); a = sumIdx(lsA, [0, 1]); }
    }
  }
  if (!Number.isFinite(h) || !Number.isFinite(a)) return null;
  let aIsHome = null, orientation = "unresolved";
  const hid = String(pick.homeId || pick.teamAId || "");
  if (hid && String(home.id ?? "") === hid) { aIsHome = true; orientation = "id"; }
  else if (hid && String(away.id ?? "") === hid) { aIsHome = false; orientation = "id"; }
  else if (!hid) {
    const teamAName = String(pick.homeTeam || pick.teamAName || pick.teamA || "").trim();
    const teamBName = String(pick.awayTeam || pick.teamBName || pick.teamB || "").trim();
    const aHome = !!teamAName && bbScNameMatch(teamAName, home), aAway = !!teamAName && bbScNameMatch(teamAName, away);
    const bHome = !!teamBName && bbScNameMatch(teamBName, home), bAway = !!teamBName && bbScNameMatch(teamBName, away);
    const direct = aHome && bAway && !aAway && !bHome;
    const reversed = aAway && bHome && !aHome && !bAway;
    if (direct !== reversed) { aIsHome = direct; orientation = "name"; }
    else if (!teamBName && !!teamAName && (aHome !== aAway)) { aIsHome = aHome; orientation = "name"; }
    else if (!teamAName && !!teamBName && (bHome !== bAway)) { aIsHome = bAway; orientation = "name"; }
  }
  if (aIsHome === null) return null;
  const ta = aIsHome ? h : a, tb = aIsHome ? a : h;
  return { a: ta, b: tb, period: per, orientation, text: Math.round(ta) + " - " + Math.round(tb) };
}

function bbIsCompetitionFinalStatus(competition) {
  if (!competition || typeof competition !== "object") return false;
  var status = competition.status || {}, isStatusObject = status && typeof status === "object";
  var type = isStatusObject && status.type && typeof status.type === "object" ? status.type : {};
  if (typeof bbEspnNotPlayed === "function" && bbEspnNotPlayed(status)) return false;
  if (competition.completed === true || (isStatusObject && status.completed === true) || type.completed === true) return true;
  var statusText = typeof status === "string" ? status : "";
  var state = String(type.state || (isStatusObject ? status.state : "") || statusText).trim().toLowerCase();
  var name = String(type.name || (isStatusObject ? status.name : "") || statusText).trim().toLowerCase();
  var other = [type.description, type.shortDetail, isStatusObject ? status.description : "", isStatusObject ? status.shortDetail : "", competition.statusDescription, statusText]
    .filter(Boolean).join(" ").toLowerCase();
  if (["post", "final", "finished", "complete", "completed", "ended", "status_final"].includes(state)) return true;
  if (["status_final", "final", "finished", "completed", "complete", "ended"].includes(name)) return true;
  return /\b(final|finished|completed|complete|ended)\b/.test(other);
}

function bbPreAdjustmentPair(baseA, baseB, h2hWeight, avgH2HA, avgH2HB) {
  const a = Number(baseA), b = Number(baseB);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return { a: NaN, b: NaN, total: NaN };
  const hw = Number(h2hWeight);
  const tilt = Number.isFinite(hw) && hw > 0;
  const pa = tilt && bbStrictFinite(avgH2HA) ? a * (1 - hw) + Number(avgH2HA) * hw : a;
  const pb = tilt && bbStrictFinite(avgH2HB) ? b * (1 - hw) + Number(avgH2HB) * hw : b;
  return { a: pa, b: pb, total: Number.isFinite(pa) && Number.isFinite(pb) ? pa + pb : NaN };
}

function bbH2HRampShare(n) {
  const m = Math.floor(Number(n));
  if (!Number.isFinite(m) || m < 2) return 0;
  if (m >= 5) return 1;
  return m === 4 ? 27 / 35 : (m === 3 ? 20 / 35 : 13 / 35);
}

function getCombinedOffDefVolatilityRatio(scoredSeries, allowedSeries, leagueVolLimit) {
  const cleanS = Array.isArray(scoredSeries) ? scoredSeries.filter(v => bbStrictFinite(v)).map(Number) : [];
  const cleanA = Array.isArray(allowedSeries) ? allowedSeries.filter(v => bbStrictFinite(v)).map(Number) : [];
  if (cleanS.length < 3 || cleanA.length < 3) return NaN;
  const limit = Number(leagueVolLimit);
  if (!Number.isFinite(limit) || limit <= 0) return NaN;
  const sdS = stdDev(cleanS);
  const sdA = stdDev(cleanA);
  if (!Number.isFinite(sdS) || !Number.isFinite(sdA)) return NaN;
  return Math.sqrt(0.50 * sdS * sdS + 0.50 * sdA * sdA) / limit;
}

function getSampleTier(...arrays) {
  if (!arrays.length) return "insufficient";
  const counts = arrays.map((a) => Array.isArray(a) ? a.slice(0, 5).reduce((n, v) => n + (bbStrictFinite(v) ? 1 : 0), 0) : 0);
  const minCount = Math.min(...counts);
  const minValid = Math.max(1, Math.min(5, Number(BB_PROTECTED_EDGE_POLICY?.recentForm?.minValid) || 5));
  const fullMinValid = 5;
  if (minCount < minValid) return "insufficient";
  return minCount >= fullMinValid ? "full" : "thin";
}

function bbPaceAuditValidateContextAdjustmentPolicy(policy, expected) {
  expected = expected || {};
  if (!policy || typeof policy !== "object") return { ok:false, reason:"No validated contextual pace-adjustment policy is configured." };
  const at = Date.parse(String(policy.validatedAt || ""));
  const expiresAt = Date.parse(String(policy.expiresAt || ""));
  const n = Number(policy.referenceGameCount), min = Number(policy.minimumReferenceGameCount);
  const hash = String(policy.evidenceSha256 || "").toLowerCase();
  const scope = String(policy.scope || "");
  const comp = String(policy.competitionId || ""), season = String(policy.seasonId || "");
  const valid = policy.validated === true && policy.validationMethod === "chronological_holdout_regression" &&
    !!String(policy.referenceDatasetId || "").trim() && !!String(policy.referenceSource || "").trim() &&
    /^[a-f0-9]{64}$/.test(hash) && Number.isFinite(at) && at <= Date.now() &&
    Number.isFinite(expiresAt) && expiresAt > Date.now() && expiresAt > at &&
    Number.isFinite(n) && n >= 1 && Number.isFinite(min) && min >= 1 && n >= min &&
    !!expected.competitionId && comp === String(expected.competitionId) &&
    ((scope === "competition" && !season) || (scope === "competition_season" && !!expected.seasonId && season === String(expected.seasonId))) &&
    policy.units === "possessions_per_game";
  if (!valid) return { ok:false, reason:"Contextual pace-adjustment policy is not fully validated, current and competition/season matched." };
  const coefficients = {};
  ["restDaysDifferentialCoefficient","scheduleStrengthDifferentialCoefficient"].forEach(k => {
    if (policy[k] != null && Number.isFinite(Number(policy[k]))) coefficients[k] = Number(policy[k]);
  });
  return { ok:true, competitionId:comp, seasonId:season || null, scope, units:"possessions_per_game", coefficients,
    referenceDatasetId:String(policy.referenceDatasetId), referenceSource:String(policy.referenceSource), evidenceSha256:hash,
    referenceGameCount:n, minimumReferenceGameCount:min, validatedAt:new Date(at).toISOString(), validationMethod:String(policy.validationMethod) };
}

function bbPaceAuditGetContextualPaceAdjustments(contextRoot, aSeries, bSeries) {
  const root = contextRoot || {};
  const fixture = root.fixtureMeta || {};
  const competitionId = String(fixture.competitionId || root.competitionId || "");
  const seasonId = String(fixture.seasonId || "");
  const table = root.paceAdjustmentPolicies && typeof root.paceAdjustmentPolicies === "object" ? root.paceAdjustmentPolicies : {};
  const policy = bbPaceAuditValidateContextAdjustmentPolicy(table[competitionId], { competitionId, seasonId });
  const result = { total:0, rest:0, schedule:0, policyValidated:policy.ok, applied:[], skipped:[], policy:policy.ok ? policy : null };
  if (!policy.ok) { result.skipped.push(policy.reason); return result; }
  const c = policy.coefficients;
  if (c.restDaysDifferentialCoefficient != null) {
    const restA = Number(root.A && root.A.restDays), restB = Number(root.B && root.B.restDays);
    const restVerified = root.A && root.B && root.A.restDaysVerified === true && root.B.restDaysVerified === true &&
      Number.isFinite(restA) && Number.isFinite(restB) && restA >= 0 && restB >= 0 && restA <= 14 && restB <= 14;
    if (restVerified) { result.rest = c.restDaysDifferentialCoefficient * (restA - restB); result.applied.push("validated_rest_differential"); }
    else result.skipped.push("rest_days_not_independently_verified_for_both_teams");
  }
  if (c.scheduleStrengthDifferentialCoefficient != null) {
    const indexA = Number(root.A && root.A.scheduleStrengthPaceIndex), indexB = Number(root.B && root.B.scheduleStrengthPaceIndex);
    const scheduleVerified = root.A && root.B && root.A.scheduleStrengthPaceIndexVerified === true && root.B.scheduleStrengthPaceIndexVerified === true && Number.isFinite(indexA) && Number.isFinite(indexB);
    if (scheduleVerified) { result.schedule = c.scheduleStrengthDifferentialCoefficient * (indexA - indexB); result.applied.push("validated_schedule_strength_pace_effect"); }
    else result.skipped.push("verified_schedule_strength_pace_indices_unavailable");
  }
  result.total = result.rest + result.schedule;
  return result;
}

function bbResolveQ1TeamTotalProjection(teamSide, fullTeamProjection, qxMeta, historicalQ1Share) {
  const side = String(teamSide || "").toUpperCase();
  if (side !== "A" && side !== "B") return { available:false, reason:"team_side_invalid", source:"unavailable" };
  const full = bbStrictFinite(fullTeamProjection) ? Number(fullTeamProjection) : NaN;
  if (!(Number.isFinite(full) && full > 0)) return { available:false, reason:"full_game_team_projection_invalid", source:"unavailable" };
  const meta = qxMeta || {};
  if (meta.p1QuarterProjectionUsed === true) {
    const bundle = meta.p1QuarterProjectionBundle;
    const rows = bundle && Array.isArray(bundle.projections) ? bundle.projections : [];
    const q1 = rows.find(row => String(row && row.marketKey || "").toLowerCase() === "q1") || null;
    const toleranceRaw = bundle && bundle.policy && bundle.policy.tolerancePoints;
    const tolerance = bbStrictFinite(toleranceRaw) ? Number(toleranceRaw) : NaN;
    const fullGameA = bundle && bundle.fullGame && bbStrictFinite(bundle.fullGame.teamA) ? Number(bundle.fullGame.teamA) : NaN;
    const fullGameB = bundle && bundle.fullGame && bbStrictFinite(bundle.fullGame.teamB) ? Number(bundle.fullGame.teamB) : NaN;
    const fullRef = side === "A" ? fullGameA : fullGameB;
    const q1Raw = q1 ? (side === "A" ? q1.projA : q1.projB) : null;
    const p1Projection = bbStrictFinite(q1Raw) ? Number(q1Raw) : NaN;
    const rowKeys = rows.map(row => String(row && row.marketKey || "").toLowerCase());
    const rowsValid = rows.length === 4 && new Set(rowKeys).size === 4 && ["q1","q2","q3","q4"].every(key => rowKeys.includes(key)) &&
      rows.every(row => row && bbStrictFinite(row.projA) && Number(row.projA) > 0 && bbStrictFinite(row.projB) && Number(row.projB) > 0);
    const sumA = rowsValid ? rows.reduce((sum,row)=>sum+Number(row.projA),0) : NaN;
    const sumB = rowsValid ? rows.reduce((sum,row)=>sum+Number(row.projB),0) : NaN;
    const fullMatches = Number.isFinite(tolerance) && tolerance >= 0 && Number.isFinite(fullRef) && Math.abs(fullRef-full) <= tolerance &&
      Number.isFinite(fullGameA) && Number.isFinite(fullGameB) && Number.isFinite(sumA) && Number.isFinite(sumB) &&
      Math.abs(sumA-fullGameA) <= tolerance && Math.abs(sumB-fullGameB) <= tolerance;
    if (bundle && bundle.eligible === true && rowsValid && fullMatches && Number.isFinite(p1Projection) && p1Projection > 0 && p1Projection <= full + tolerance) {
      return { available:true, projection:p1Projection, source:"p1_opponent_adjusted_period_possessions", usedP1:true,
        historicalShare:bbStrictFinite(historicalQ1Share) ? Number(historicalQ1Share) : null, reconciliationTolerance:tolerance };
    }
  }
  if (meta.p1QuarterProjectionPartial === true && Array.isArray(meta.p1QuarterProjectionMarketsUsed) && meta.p1QuarterProjectionMarketsUsed.indexOf("q1") >= 0) {
    const q1m = meta.p1QuarterProjectionBundle && meta.p1QuarterProjectionBundle.byMarket && meta.p1QuarterProjectionBundle.byMarket.q1;
    const q1RawPartial = q1m && q1m.eligible === true ? (side === "A" ? q1m.projA : q1m.projB) : null;
    const q1Partial = bbStrictFinite(q1RawPartial) ? Number(q1RawPartial) : NaN;
    if (Number.isFinite(q1Partial) && q1Partial > 0 && q1Partial <= full) {
      return { available:true, projection:q1Partial, source:"p1_opponent_adjusted_period_possessions_independent_quarter", usedP1:true, independentQuarter:true,
        historicalShare:bbStrictFinite(historicalQ1Share) ? Number(historicalQ1Share) : null };
    }
  }
  const share = bbStrictFinite(historicalQ1Share) ? Number(historicalQ1Share) : NaN;
  if (!(Number.isFinite(share) && share > 0 && share <= 1)) return { available:false, reason:"team_q1_projection_and_historical_share_unavailable", source:"unavailable" };
  return { available:true, projection:full*share, source:"historical_team_q1_share_fallback", usedP1:false,
    fallbackReason:meta.p1QuarterProjectionReason || (meta.p1QuarterProjectionUsed === true ? "p1_quarter_bundle_failed_team_side_reconciliation" : "validated_p1_quarter_bundle_unavailable"),
    historicalShare:share };
}

const BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION = 0.15;

function bbPaceAuditSelfDerivedPeriodReconciliation(projections, fullGameProjA, fullGameProjB, externalReason) {
  const fullA = bbStrictFinite(fullGameProjA) ? Number(fullGameProjA) : NaN, fullB = bbStrictFinite(fullGameProjB) ? Number(fullGameProjB) : NaN;
  const list = Array.isArray(projections) ? projections : [];
  const valid = list.length === 4 && list.every(function (x) { return x && bbStrictFinite(x.projA) && Number(x.projA) > 0 && bbStrictFinite(x.projB) && Number(x.projB) > 0; });
  if (!valid || !(Number.isFinite(fullA) && fullA > 0 && Number.isFinite(fullB) && fullB > 0)) {
    return { eligible:false, reason:"self_derived_period_reconciliation_inputs_invalid", projections:list, externalPolicyReason:externalReason || null };
  }
  const sumA = list.reduce(function (t, x) { return t + Number(x.projA); }, 0);
  const sumB = list.reduce(function (t, x) { return t + Number(x.projB); }, 0);
  const relA = Math.abs(sumA - fullA) / fullA, relB = Math.abs(sumB - fullB) / fullB;
  const maxRel = BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION;
  if (!(relA <= maxRel && relB <= maxRel)) {
    return { eligible:false, reason:"period_to_full_game_projection_reconciliation_failed", projections:list,
      sums:{ teamA:sumA, teamB:sumB }, fullGame:{ teamA:fullA, teamB:fullB },
      relativeDeviation:{ teamA:relA, teamB:relB, maximum:maxRel }, externalPolicyReason:externalReason || null };
  }
  const factorA = fullA / sumA, factorB = fullB / sumB;
  const scaled = list.map(function (x) {
    return Object.assign({}, x, { projA:Number(x.projA) * factorA, projB:Number(x.projB) * factorB,
      unscaledProjA:Number(x.projA), unscaledProjB:Number(x.projB) });
  });
  const scaledSumA = scaled.reduce(function (t, x) { return t + x.projA; }, 0);
  const scaledSumB = scaled.reduce(function (t, x) { return t + x.projB; }, 0);
  return { eligible:true,
    reason:"Period-native team projections scaled proportionally to the accepted full-game team projections (self-derived, not independently validated).",
    projections:scaled, unscaledProjections:list,
    sums:{ teamA:scaledSumA, teamB:scaledSumB }, unscaledSums:{ teamA:sumA, teamB:sumB },
    fullGame:{ teamA:fullA, teamB:fullB },
    differences:{ teamA:Math.abs(scaledSumA - fullA), teamB:Math.abs(scaledSumB - fullB) },
    scaling:{ factorA:factorA, factorB:factorB, relativeDeviation:{ teamA:relA, teamB:relB }, maxRelativeDeviation:maxRel },
    policy:{ ok:true, tier:"self_derived_proportional", selfDerived:true, validated:false,
      maxRelativeDeviation:maxRel, tolerancePoints:1e-6, simulationTolerancePoints:maxRel * (fullA + fullB),
      basis:"proportional_scaling_to_full_game_with_documented_15pct_fail_closed_bound", externalPolicyReason:externalReason || null } };
}

function bbPaceAuditReconcileHalfProjections(ftCalc, h1Calc, h2Calc) {
  const fullA = ftCalc && bbStrictFinite(ftCalc.projAFT) ? Number(ftCalc.projAFT) : NaN;
  const fullB = ftCalc && bbStrictFinite(ftCalc.projBFT) ? Number(ftCalc.projBFT) : NaN;
  const h1A = h1Calc && bbStrictFinite(h1Calc.projA1H) ? Number(h1Calc.projA1H) : NaN;
  const h1B = h1Calc && bbStrictFinite(h1Calc.projB1H) ? Number(h1Calc.projB1H) : NaN;
  const h2A = h2Calc && h2Calc.ok === true && bbStrictFinite(h2Calc.projA) ? Number(h2Calc.projA) : NaN;
  const h2B = h2Calc && h2Calc.ok === true && bbStrictFinite(h2Calc.projB) ? Number(h2Calc.projB) : NaN;
  if (![fullA,fullB,h1A,h1B,h2A,h2B].every(Number.isFinite) || [fullA,fullB,h1A,h1B,h2A,h2B].some(v=>v<=0)) {
    return { status:"UNAVAILABLE", eligible:false, applied:false, reason:"FT, H1 and H2 values are not all available for a consistency diagnostic; no market projection is changed.", validated:false, selfDerived:true, diagnosticOnly:true };
  }
  const sumA=h1A+h2A, sumB=h1B+h2B;
  const relA=Math.abs(sumA-fullA)/fullA, relB=Math.abs(sumB-fullB)/fullB;
  const maxRel=BB_PACE_SELF_DERIVED_PERIOD_MAX_REL_DEVIATION;
  return {
    status:"DIAGNOSTIC_ONLY", eligible:true, applied:false, diagnosticOnly:true,
    reason:"H1 and H2 remain independent market projections. FT is a consistency reference only; no unvalidated tolerance rescales or vetoes either half.",
    fullGame:{teamA:fullA,teamB:fullB},
    independent:{h1:{teamA:h1A,teamB:h1B},h2:{teamA:h2A,teamB:h2B},sum:{teamA:sumA,teamB:sumB}},
    relativeDeviation:{teamA:relA,teamB:relB,maximum:maxRel},
    reconciles:{teamA:Math.abs(sumA-fullA)<=1e-9,teamB:Math.abs(sumB-fullB)<=1e-9},
    validated:false,selfDerived:true
  };
}

const BB_P2_THIN_SAMPLE_MIN_GAMES = 5;

function bbP2ApplyThinSampleGate(projection) {
  if (!projection || projection.eligible !== true) return projection;
  const n = Math.min(Number(projection.sampleA), Number(projection.sampleB));
  if (Number.isFinite(n) && n >= BB_P2_THIN_SAMPLE_MIN_GAMES) return projection;
  return { eligible:false, reason:"advanced_thin_sample_below_" + BB_P2_THIN_SAMPLE_MIN_GAMES + "_games_anchored_raw_retained",
    sampleA:projection.sampleA, sampleB:projection.sampleB, thinSampleMinGames:BB_P2_THIN_SAMPLE_MIN_GAMES, advancedThinSampleDiagnostic:projection };
}

function getLineSanityBands(league) {
  const _lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
  const cfg = LEAGUE_CONFIG_MAP[_lk.toUpperCase()];
  if (cfg && bbStrictFinite(cfg.sanityMin) && bbStrictFinite(cfg.sanityMax)) {
    return {
      ft: [cfg.sanityMin, cfg.sanityMax],
      h1: [cfg.sanityMin * 0.46, cfg.sanityMax * 0.54],
      team: [cfg.sanityMin * 0.44, cfg.sanityMax * 0.56],
      h1Team: [cfg.sanityMin * 0.44 * 0.46, cfg.sanityMax * 0.56 * 0.54]};
  }
  const eb = LEAGUE_BASES[_lk] || LEAGUE_BASES.unknown;
  const sanityMin = eb * 0.72;
  const sanityMax = eb * 1.28;
  return {
    ft: [sanityMin, sanityMax],
    h1: [sanityMin * 0.46, sanityMax * 0.54],
    team: [sanityMin * 0.44, sanityMax * 0.56],
    h1Team: [sanityMin * 0.44 * 0.46, sanityMax * 0.56 * 0.54]};
}

function selectLock(markets) {
  const candidates = Array.isArray(markets) ? markets : [];
  const getProbability = (value) => bbStrictFinite(value) && Number(value) >= 0 && Number(value) <= 1 ? Number(value) : NaN;
  const valid = candidates.filter((m) => {
    if (!m || m.pick === "NO PLAY" || m.pick === "—" || !bbStrictFinite(m.edge) || m.lockRestricted || !Number.isFinite(getProbability(m.winProbability))) return false;
    const mk = String(m.marketKey || "").toLowerCase();
    const lineValid = mk === "handicap" ? bbStrictFinite(m.line) : (Number(m.line) > 0 || bbStrictFinite(m.marginEdgePoints));
    return lineValid;
  });
  if (!valid.length) return -1;
  const nonWinner = valid.filter((m) => String(m.marketKey || "").toLowerCase() !== "winner");
  const lockPool = valid.length >= 2 && nonWinner.length ? nonWinner : valid;
  if (lockPool.length === 1) return candidates.findIndex((m) => m === lockPool[0]);
  const getDecisiveProbability = (m) => {
    const w = getProbability(m.winProbability);
    const push = bbStrictFinite(m.pushProbability) && Number(m.pushProbability) >= 0 && Number(m.pushProbability) < 1 ? Number(m.pushProbability) : 0;
    return Number.isFinite(w) ? Math.min(1, w / (1 - push)) : NaN;
  };
  function playMatch(a, b) {
    const ap = getDecisiveProbability(a), bp = getDecisiveProbability(b);
    if (Math.abs(bp - ap) > 0.000001) return bp > ap ? b : a;
    const ag = getConfidenceRank(a.confidenceGrade || a.confidence || ""), bg = getConfidenceRank(b.confidenceGrade || b.confidence || "");
    if (bg !== ag) return bg > ag ? b : a;
    const ae = Number.isFinite(Number(a.line)) && Math.abs(Number(a.line)) > 0 ? Math.abs(Number(a.edge) / Math.abs(Number(a.line))) * 100 : 0;
    const be = Number.isFinite(Number(b.line)) && Math.abs(Number(b.line)) > 0 ? Math.abs(Number(b.edge) / Math.abs(Number(b.line))) * 100 : 0;
    if (Math.abs(be - ae) > 0.0001) return be > ae ? b : a;
    if (!!b.fullModel !== !!a.fullModel) return b.fullModel ? b : a;
    if (!!b.hasH2H !== !!a.hasH2H) return b.hasH2H ? b : a;
    const av = bbStrictFinite(a.volatility) && bbStrictFinite(a.volLimit) && Number(a.volLimit) > 0 ? Number(a.volatility) / Number(a.volLimit) : Infinity;
    const bv = bbStrictFinite(b.volatility) && bbStrictFinite(b.volLimit) && Number(b.volLimit) > 0 ? Number(b.volatility) / Number(b.volLimit) : Infinity;
    if (Math.abs(av - bv) > 0.0001) return bv < av ? b : a;
    return Math.abs(Number(b.edge)) > Math.abs(Number(a.edge)) ? b : a;
  }
  const champion = lockPool.reduce((a, b) => playMatch(a, b));
  return candidates.findIndex((m) => m === champion);
}

const CONFIDENCE_EDGE_PIVOT = 0.06;

function buildConfidenceFeatures(pickOrArgs) {
  const p = pickOrArgs || {};
  const edgePctRaw =
    p.edgePct != null && p.edgePct !== ""
      ? Number(p.edgePct)
      : p.godsEyeMemory && p.godsEyeMemory.edgePct != null
        ? Number(p.godsEyeMemory.edgePct)
        : NaN;
  let edgeFrac = edgePctRaw;
  const edgeUnit = String(p.edgePctUnit || p.godsEyeMemory?.edgePctUnit || "").toLowerCase();
  if (Number.isFinite(edgeFrac)) {
    if (edgeUnit === "percent" || edgeUnit === "percentage_points") edgeFrac /= 100;
    else if (edgeUnit !== "fraction") edgeFrac = NaN;
  }
  const ratioCandidates = [
    p.volatilityRatio,
    p.volatilityDiagnostic?.ratio,
    p.godsEyeMemory?.marketVolatilityRatio,
    p.godsEyeMemory?.volatilityRatio];
  const rawVolRatio = ratioCandidates.find((value) => bbStrictFinite(value));
  const volRatioFeat = bbStrictFinite(rawVolRatio) ? Number(rawVolRatio) - 1.0 : NaN;
  const sampleTier = String(p.sampleTier || p.godsEyeMemory?.sampleTier || "").toLowerCase();
  const hasH2H = !!(p.hasH2H ?? p.godsEyeMemory?.hasH2H);
  const trap = !!(p.trap ?? p.godsEyeMemory?.trap);
  return {
    edgePct: clampNumber(edgeFrac - CONFIDENCE_EDGE_PIVOT, -0.06, 0.15),
    volRatio: clampNumber(volRatioFeat, -1, 2.5),
    sampleFull: sampleTier === "full" ? 1 : 0,
    h2h: hasH2H ? 1 : 0,
    trap: trap ? 1 : 0};
}

function anchorProjection(proj, sampleSize, leagueBase, league = "") {
  if (!bbStrictFinite(proj)) return proj;
  const n = Math.max(0, Number(sampleSize) || 0);
  const base = Number(leagueBase) || proj;
  if (n >= 5) return proj;
  const blendFactor = Math.max(0, Math.min(1, n / 5));
  return proj * blendFactor + base * (1 - blendFactor);
}

function bbParseEventTimeMs(value) {
  if (value == null || value === "") return NaN;
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : NaN;
  if (/^(19|20)\d{6}$/.test(String(value).trim())) return NaN;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return NaN;
    return Math.abs(value) < 1e12 ? value * 1000 : value;
  }
  const raw = String(value).trim();
  if (!raw) return NaN;
  if (/^-?\d+(?:\.\d+)?$/.test(raw)) {
    const n = Number(raw);
    if (!Number.isFinite(n)) return NaN;
    return Math.abs(n) < 1e12 ? n * 1000 : n;
  }
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function bbEventStrictlyBeforeCutoff(value, cutoffMs) {
  const ms = bbParseEventTimeMs(value);
  return Number.isFinite(ms) && Number.isFinite(cutoffMs) && ms < cutoffMs;
}

var BB_MARKET_KEYS = ["ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "hq", "lq", "q1", "q1_team_a", "q1_team_b", "q2", "q3", "q4", "w_ou", "handicap"];

var BB_MARKET_KEY_ALIASES = { "1h": "h1", "2h": "h2", "first_half": "h1", "second_half": "h2", "fulltime": "ft", "full_time": "ft", "full": "ft",
  "hcp": "handicap", "spread": "handicap", "q1_total": "q1", "q2_total": "q2", "q3_total": "q3", "q4_total": "q4",
  "highest_quarter": "hq", "lowest_quarter": "lq" };

var BB_MARKET_LABEL_RULES = [
  [/^winner\s*&\s*total\b/i, "w_ou"],
  [/^(?:ft\s+)?handicap\b/i, "handicap"],
  [/^team a\s+(?:1h|1st half|first half)\b/i, "h1_team_a"],
  [/^team b\s+(?:1h|1st half|first half)\b/i, "h1_team_b"],
  [/^team a\s+q1\b/i, "q1_team_a"],
  [/^team b\s+q1\b/i, "q1_team_b"],
  [/^team a\s+total\b/i, "team_a"],
  [/^team b\s+total\b/i, "team_b"],
  [/^(?:ft|full[\s-]?time|full game)\s+(?:total|o\/u|over\/under)\b/i, "ft"],
  [/^(?:1h|1st half|first half|h1)\s+(?:total|o\/u|over\/under)\b/i, "h1"],
  [/^(?:2h|2nd half|second half|h2)\s+(?:total|o\/u|over\/under)\b/i, "h2"],
  [/^highest (?:scoring )?quarter\b/i, "hq"],
  [/^lowest (?:scoring )?quarter\b/i, "lq"],
  [/^q([1-4])\s+(?:total|o\/u|over\/under)\b/i, null]
];

function bbMarketKeyFromLabel(label) {
  var n = String(label == null ? "" : label).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (!n) return "";
  for (var i = 0; i < BB_MARKET_LABEL_RULES.length; i++) {
    var m = BB_MARKET_LABEL_RULES[i][0].exec(n);
    if (m) return BB_MARKET_LABEL_RULES[i][1] === null ? "q" + m[1] : BB_MARKET_LABEL_RULES[i][1];
  }
  return "";
}

function bbResolveMarketIdentity(label, storedKey) {
  var labelKey = bbMarketKeyFromLabel(label);
  var raw = String(storedKey == null ? "" : storedKey).trim().toLowerCase();
  var storedCanon = "";
  if (raw) storedCanon = BB_MARKET_KEYS.indexOf(raw) >= 0 ? raw : (Object.prototype.hasOwnProperty.call(BB_MARKET_KEY_ALIASES, raw) ? BB_MARKET_KEY_ALIASES[raw] : null);
  var res = { ok: false, key: "other", labelKey: labelKey, storedKey: storedCanon === null ? raw : storedCanon, conflict: false, reason: "" };
  if (storedCanon === null) {
    if (labelKey) { res.conflict = true; res.reason = "stored market key '" + raw + "' is not a recognised market and conflicts with label '" + labelKey + "'"; }
    else res.reason = "unrecognised market";
    return res;
  }
  if (labelKey && storedCanon && labelKey !== storedCanon) { res.conflict = true; res.reason = "market label resolves to '" + labelKey + "' but stored market key is '" + storedCanon + "'"; return res; }
  var key = storedCanon || labelKey;
  if (!key) { res.reason = "unrecognised market"; return res; }
  res.ok = true; res.key = key; return res;
}

function isPlausibleBasketballPace(value, fraction = 1) {
  const n = Number(value);
  const f = bbStrictFinite(fraction) && Number(fraction) > 0 ? Number(fraction) : 1;
  return Number.isFinite(n) && n >= 40 * f && n <= 120 * f;
}

function bbPaceAuditPeriodDurationMinutes(league, marketKey) {
  const mk = String(marketKey || "ft").toLowerCase();
  const regulationMinutes = typeof getLeagueRegulationMinutes === "function" ? getLeagueRegulationMinutes(league) : NaN;
  if (!Number.isFinite(regulationMinutes) || regulationMinutes <= 0) return NaN;
  if (mk === "ft") return regulationMinutes;
  const periods = typeof getLeagueRegulationPeriods === "function" ? Number(getLeagueRegulationPeriods(league)) : NaN;
  if (mk === "h1" || mk === "h2") return periods === 2 || periods === 4 ? regulationMinutes / 2 : NaN;
  if (/^q[1-4]$/.test(mk)) return periods === 4 ? regulationMinutes / 4 : NaN;
  return NaN;
}

const BB_TM_CFG = {
  halfLifeDays: 45,
  kTeam: 6,
  kMatch: 4,
  minTeamN: 3,
  minMatchGames: 2,
  capTeam: 3,
  capMatchMargin: 4,
  capMatchTotal: 4,
  capTotal: 6,
  capMargin: 5,
  againstFormCap: 1.5,
  formNeutral: 1.0,
  refTotal: 165};

function bbTmPairKey(k1, k2) {
  return k1 < k2 ? k1 + "||" + k2 : k2 + "||" + k1;
}

function bbTmShrunk(sumWR, sumW, k) {
  return sumWR / (sumW + k);
}

function bbTmClamp(v, cap) {
  return Math.max(-cap, Math.min(cap, v));
}

function bbTmBuildStats(games, league, asOf, excludeEventId, cfg) {
  const C = cfg || BB_TM_CFG;
  const lg = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "unknown") : String(league || "unknown").toLowerCase().trim());
  const teams = {};
  const matchups = {};
  const team = (k) => teams[k] || (teams[k] = { key: k, wS: 0, wrS: 0, wA: 0, wrA: 0, games: 0, name: "" });
  (games || []).forEach((g) => {
    if (g.league !== lg) return;
    if (excludeEventId && String(g.eventId) === String(excludeEventId)) return;  
    if (!bbEventStrictlyBeforeCutoff(g.ts, asOf)) return;  
    const ageDays = Math.max(0, (asOf - g.ts) / 86400000);
    const w = Math.pow(0.5, ageDays / C.halfLifeDays);
    const tA = team(g.keyA), tB = team(g.keyB);
    tA.name = tA.name || g.nameA; tB.name = tB.name || g.nameB;
    tA.games++; tB.games++;
    if (Number.isFinite(g.resA) && Number.isFinite(g.resB)) {
      tA.wS += w; tA.wrS += w * g.resA; tA.wA += w; tA.wrA += w * g.resB;
      tB.wS += w; tB.wrS += w * g.resB; tB.wA += w; tB.wrA += w * g.resA;
    }   else if (Number.isFinite(g.resA) || Number.isFinite(g.resB)) {
      if (Number.isFinite(g.resA)) { tA.wS += w; tA.wrS += w * g.resA; tB.wA += w; tB.wrA += w * g.resA; }
      if (Number.isFinite(g.resB)) { tB.wS += w; tB.wrS += w * g.resB; tA.wA += w; tA.wrA += w * g.resB; }
    }   else if (Number.isFinite(g.resTotal)) {
      const hw = 0.5 * w, half = g.resTotal / 2;
      [tA, tB].forEach((t) => { t.wS += hw; t.wrS += hw * half; t.wA += hw; t.wrA += hw * half; });
    }
    const pk = bbTmPairKey(g.keyA, g.keyB);
    const m = matchups[pk] || (matchups[pk] = { key: pk, first: pk.split("||")[0], second: pk.split("||")[1], names: {},
      games: 0, wM: 0, wrM: 0, wT: 0, wrT: 0, sumActMargin: 0, nActMargin: 0, sumActTotal: 0, nActTotal: 0, sumH1Total: 0, nH1: 0 });
    m.names[g.keyA] = m.names[g.keyA] || g.nameA;
    m.names[g.keyB] = m.names[g.keyB] || g.nameB;
    const sign = g.keyA === m.first ? 1 : -1;  
    m.games++;
    if (Number.isFinite(g.resMargin)) { m.wM += w; m.wrM += w * sign * g.resMargin; }
    if (Number.isFinite(g.resTotal)) { m.wT += w; m.wrT += w * g.resTotal; }
    if (Number.isFinite(g.actMargin)) { m.sumActMargin += sign * g.actMargin; m.nActMargin++; }
    if (Number.isFinite(g.actTotal)) { m.sumActTotal += g.actTotal; m.nActTotal++; }
    if (Number.isFinite(g.actH1Total)) { m.sumH1Total += g.actH1Total; m.nH1++; }
  });
  Object.values(teams).forEach((t) => {
    t.scoredBias = t.wS >= C.minTeamN ? bbTmShrunk(t.wrS, t.wS, C.kTeam) : 0;
    t.allowedBias = t.wA >= C.minTeamN ? bbTmShrunk(t.wrA, t.wA, C.kTeam) : 0;
    t.nEff = Math.max(t.wS, t.wA);
  });
  Object.values(matchups).forEach((m) => {
    const ok = m.games >= C.minMatchGames;
    m.marginBias = ok && m.wM > 0 ? bbTmShrunk(m.wrM, m.wM, C.kMatch) : 0;  
    m.totalBias = ok && m.wT > 0 ? bbTmShrunk(m.wrT, m.wT, C.kMatch) : 0;
    m.avgActMargin = m.nActMargin ? m.sumActMargin / m.nActMargin : NaN;
    m.avgActTotal = m.nActTotal ? m.sumActTotal / m.nActTotal : NaN;
    m.avgH1Total = m.nH1 ? m.sumH1Total / m.nH1 : NaN;
  });
  return { teams, matchups };
}

function bbTmFormDirection(series, cfg) {
  const C = cfg || BB_TM_CFG;
  const s = (Array.isArray(series) ? series : []).filter(bbStrictFinite).map(Number);
  if (s.length < 5) return 0;
  const recent = (s[0] + s[1] + s[2]) / 3;
  const all = s.reduce((a, b) => a + b, 0) / s.length;
  const d = recent - all;
  return Math.abs(d) >= C.formNeutral ? Math.sign(d) : 0;
}

function bbTmFormGuard(d, series, scale, cfg) {
  const C = cfg || BB_TM_CFG;
  const dir = bbTmFormDirection(series, C);
  const cap = C.againstFormCap * (Number.isFinite(scale) ? scale : 1);
  if (dir !== 0 && Math.sign(d) === -dir && Math.abs(d) > cap) return { d: Math.sign(d) * cap, guarded: true, dir };
  return { d, guarded: false, dir };
}

function bbTmLevenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m || !n) return m || n;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

const BB_H2H_TIME_DECAY_HALF_LIFE_DAYS = 730;

function bbH2HTemporalDecayProfile(rows, referenceMs) {
  var ref=Number(referenceMs),halfLife=BB_H2H_TIME_DECAY_HALF_LIFE_DAYS;
  var weights=(Array.isArray(rows)?rows:[]).map(function(row){
    var ms=bbStrictFinite(row)?Number(row):(row&&bbStrictFinite(row.ms)?Number(row.ms):NaN);
    if(!(Number.isFinite(ms)&&ms>0&&Number.isFinite(ref)&&ms<ref))return NaN;
    return Math.pow(0.5,Math.max(0,(ref-ms)/86400000)/halfLife);
  });
  var valid=weights.filter(function(w){return Number.isFinite(w)&&w>0;});
  return {weights:weights,temporalFactor:valid.length?valid.reduce(function(a,b){return a+b;},0)/valid.length:0,
    halfLifeDays:halfLife,datedCount:valid.length,contextContinuityFactor:1,
    contextContinuityStatus:"NOT_SUPPLIED_BY_CURRENT_HISTORY_FEEDS"};
}

function bbCombineCorrelatedTotalVolatilityRatio(aRatio, bRatio, rho = BB_TEAM_SCORING_CORRELATION) {
  const a = Number(aRatio), b = Number(bRatio), r = Number(rho);
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(r) || a < 0 || b < 0 || r < -1 || r > 1) return NaN;
  return Math.sqrt(Math.max(0, a * a + b * b + 2 * r * a * b));
}

function bbCollapsePicksToEventObservations(picks) {
  const groups = new Map();
  (Array.isArray(picks) ? picks : []).forEach((pick, index) => {
    const outcome = bbTrackerPickOutcome(pick);
    if (outcome !== "win" && outcome !== "loss") return;
    const directEventId = [
      pick?.eventId,
      pick?.snapshot?.fixtureMeta?.eventId,
      pick?.fixtureMeta?.eventId,
      pick?.fixtureId,
      pick?.gameId,
      pick?.sportyEventId].map((value) => value == null ? "" : String(value).trim()).find(Boolean);
    const eventKey = directEventId || "__independent_pick__" + String(pick?.pickId || pick?.id || index);
    const ts = Date.parse(pick?.createdAt || "");
    if (!groups.has(eventKey)) {
      groups.set(eventKey, { eventKey, wins: 0, pickCount: 0, firstTs: Number.isFinite(ts) ? ts : 0, lastTs: Number.isFinite(ts) ? ts : 0, firstIndex: index });
    }
    const event = groups.get(eventKey);
    event.wins += outcome === "win" ? 1 : 0;
    event.pickCount++;
    if (Number.isFinite(ts)) {
      event.firstTs = event.firstTs ? Math.min(event.firstTs, ts) : ts;
      event.lastTs = Math.max(event.lastTs, ts);
    }
  });
  return Array.from(groups.values())
    .filter((event) => event.pickCount > 0)
    .map((event) => ({ ...event, winFraction: event.wins / event.pickCount, ts: event.lastTs || event.firstTs || 0 }))
    .sort((a, b) => a.ts - b.ts || a.firstIndex - b.firstIndex);
}

function bbMeanEventWinFraction(events) {
  if (!Array.isArray(events) || !events.length) return NaN;
  return events.reduce((sum, event) => sum + Number(event.winFraction), 0) / events.length;
}

function bbEventMeanStandardError(events) {
  if (!Array.isArray(events) || events.length < 2) return NaN;
  const mean = bbMeanEventWinFraction(events);
  const variance = events.reduce((sum, event) => sum + Math.pow(Number(event.winFraction) - mean, 2), 0) / (events.length - 1);
  return Math.sqrt(Math.max(0, variance) / events.length);
}

function bbComputeModelHealthFromPicks(eligiblePicks) {
  const allEvents = bbCollapsePicksToEventObservations(eligiblePicks).sort((a, b) => b.ts - a.ts || b.firstIndex - a.firstIndex);
  if (allEvents.length < 20) return null;
  const recentWindow = 5;
  const recentEvents = allEvents.slice(0, recentWindow);
  const baselineEvents = allEvents.slice(recentWindow);
  if (baselineEvents.length < 15 || recentEvents.length !== 5) return null;
  const allWR = bbMeanEventWinFraction(allEvents);
  const recentWR = bbMeanEventWinFraction(recentEvents);
  const baselineWR = bbMeanEventWinFraction(baselineEvents);
  const drift = recentWR - baselineWR;
  const recentSE = bbEventMeanStandardError(recentEvents);
  const baselineSE = bbEventMeanStandardError(baselineEvents);
  const se = Number.isFinite(recentSE) && Number.isFinite(baselineSE) ? Math.sqrt(recentSE * recentSE + baselineSE * baselineSE) : NaN;
  const driftThreshold = Math.max(0.15, Number.isFinite(se) ? se * 2.0 : 0.15);
  const status = Math.abs(drift) > driftThreshold ? (drift < 0 ? "degrading" : "improving") : "stable";
  return {
    allWinRate: allWR,
    baselineWinRate: baselineWR,
    recentWinRate: recentWR,
    drift,
    status,
    n: allEvents.length,
    pickCount: eligiblePicks.length,
    recentWindow,
    recentPickCount: recentEvents.reduce((sum, event) => sum + event.pickCount, 0),
    baselineWindow: baselineEvents.length,
    baselinePickCount: baselineEvents.reduce((sum, event) => sum + event.pickCount, 0),
    driftThreshold: Number(driftThreshold.toFixed(3))};
}

function getLeagueMarketEligibility(league, marketKey) {
  const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").trim().toLowerCase();
  const mk = String(marketKey || "").trim().toLowerCase();
  const periods = getLeagueRegulationPeriods(key);
  if ((mk === "h1" || mk === "h2" || mk.startsWith("h1_") || mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk) || /^q1_team_[ab]$/.test(mk)) && periods !== 2 && periods !== 4) {
    return { playable: false, reason: "Unknown league regulation-period format; period-dependent market is NO PLAY." };
  }
  if ((mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk) || /^q1_team_[ab]$/.test(mk)) && periods !== 4) {
    return { playable: false, reason: "Quarter market requires four verified regulation periods." };
  }
  if (!getAllowedMarketsForLeague(key).has(mk)) return { playable: false, reason: "Market is not allowed for this league's verified format." };
  return { playable: true, reason: "" };
}

function getAllowedMarketsForLeague(league) {
  const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
  if (key === "ncaa") return new Set(["ft", "h1", "h2", "team_a", "team_b", "handicap", "w_ou"]);
  const periods = getLeagueRegulationPeriods(key);
  const isWnba = BB_WNBA_FAMILY.has(key);
  const _set = new Set(["ft", "team_a", "team_b", "handicap", "w_ou"]);
  if (periods === 2 || periods === 4) {
    _set.add("h1");
    _set.add("h2");
    if (!isWnba) { _set.add("h1_team_a"); _set.add("h1_team_b"); }
  }
  if (periods === 4) {
    _set.add("hq"); _set.add("lq");
    ["q1","q2","q3","q4"].forEach(function(q){ _set.add(q); });
    _set.add("q1_team_a"); _set.add("q1_team_b");
  }
  return _set;
}

function bbMmHandicapMain(view) {
  var lad = bbSportyHandicapLadder(view.markets, view.home, view.away).filter(function (c) {
    return Number.isFinite(c.homePrice) && c.homePrice > 1 && Number.isFinite(c.awayPrice) && c.awayPrice > 1;
  });
  if (!lad.length) return null;
  lad.sort(function (a, b) { return a.score - b.score || Math.abs(a.line) - Math.abs(b.line) || a.line - b.line; });
  var c = lad[0];
  return { line: view.flip ? -c.line : c.line, providerLine: c.line, spec: c.specifier, mid: c.mid };
}

function bbMmWouCells(m, home, away) {
  var c = { ho: null, hu: null, ao: null, au: null, ids: {} }, n = 0, dup = false;
  (Array.isArray(m.outcomes) ? m.outcomes : []).forEach(function (o) {
    if (!o || typeof o !== "object" || o.isActive === 0 || o.isActive === false || o.active === 0 || o.active === false) return;
    if (!(o.isActive === true || o.isActive === 1 || o.active === true || o.active === 1)) return;
    var lab = String(o.desc || o.description || o.name || o.label || "").toLowerCase();
    var ou = /\bover\b/.test(lab) ? "o" : /\bunder\b/.test(lab) ? "u" : "";
    var side = bbSportyOutcomeSide(o, home, away);
    if (!side) { if (/^\s*(1|home)\b/.test(lab)) side = "home"; else if (/^\s*(2|away)\b/.test(lab)) side = "away"; }
    var raw = o.odds != null ? o.odds : (o.odd != null ? o.odd : (o.price != null ? o.price : o.decimalOdds));
    var v = Number(raw);
    if (!ou || !side || !(v > 1 && v < 100)) return;
    var k = (side === "home" ? "h" : "a") + ou;
    if (c[k] != null) { dup = true; return; }
    c[k] = v; c.ids[k] = o.id == null ? "" : String(o.id); n++;
  });
  return n === 4 && !dup ? c : null;
}

function bbMmWouMain(view) {
  var best = null;
  view.markets.forEach(function (m) {
    if (!m || m.status == null || Number(m.status) !== 0) return;
    var d = String(m.desc || m.name || "").toLowerCase();
    if (!/winner|moneyline/.test(d) || !/(over\/under|total|o\/u)/.test(d)) return;
    if (/half|quarter|1st|2nd|period|handicap|odd|even/.test(d)) return;
    var mt = /total=(-?[\d.]+)/.exec(String(m.specifier || ""));
    var cells = mt ? bbMmWouCells(m, view.home, view.away) : null;
    if (!cells) return;
    var po = 1 / cells.ho + 1 / cells.ao, pu = 1 / cells.hu + 1 / cells.au, bal = Math.abs(Math.log(po / pu));
    if (!best || bal < best.bal - 1e-12) best = { line: Number(mt[1]), cells: cells, bal: bal, mid: String(m.id), spec: String(m.specifier || "") };
  });
  if (!best) return null;
  var k = view.flip ? { ho: "ao", hu: "au", ao: "ho", au: "hu" } : { ho: "ho", hu: "hu", ao: "ao", au: "au" }, c = best.cells;
  return { line: best.line, mid: best.mid, spec: best.spec,
    a: { over: c[k.ho], under: c[k.hu], ids: { over: c.ids[k.ho], under: c.ids[k.hu] } },
    b: { over: c[k.ao], under: c[k.au], ids: { over: c.ids[k.ao], under: c.ids[k.au] } } };
}

BBCALC.m12 = (function () { "use strict";
function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function mean(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : null; }

function bootCI(vals, B, seed) {
    var n = vals.length; if (n < 2) return { mean: mean(vals), lo: null, hi: null, n: n };
    var r = rng(seed || 12345), ms = [];
    for (var b = 0; b < (B || 1000); b++) { var s = 0; for (var i = 0; i < n; i++) s += vals[(r() * n) | 0]; ms.push(s / n); }
    ms.sort(function (x, y) { return x - y; });
    return { mean: mean(vals), lo: ms[Math.floor(0.025 * ms.length)], hi: ms[Math.min(ms.length - 1, Math.floor(0.975 * ms.length))], n: n };
  }

function timestampMs(value) {
    if (value == null || value === "") return NaN;
    if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : NaN;
    if (typeof value === "number") return Number.isFinite(value) ? (Math.abs(value) < 1e12 ? value * 1000 : value) : NaN;
    var s = String(value).trim(); if (!s) return NaN;
    if (/^-?\d+(?:\.\d+)?$/.test(s)) { var n = Number(s); return Number.isFinite(n) ? (Math.abs(n) < 1e12 ? n * 1000 : n) : NaN; }
    var parsed = Date.parse(s); return Number.isFinite(parsed) ? parsed : NaN;
  }

function brier(rs, key) { return mean(rs.map(function (r) { var q = key ? r[key] : r.p; return (q - r.y) * (q - r.y); })); }

function logLoss(rs) { return mean(rs.map(function (r) { var q = Math.min(1 - 1e-6, Math.max(1e-6, r.p)); return -(r.y * Math.log(q) + (1 - r.y) * Math.log(1 - q)); })); }

function calibration(rs) {
    var n = rs.length, nb = n >= 200 ? 10 : n >= 60 ? 5 : n >= 20 ? 2 : 1, s = rs.slice().sort(function (a, b) { return a.p - b.p; }), bins = [], ece = 0;
    for (var i = 0; i < nb; i++) { var seg = s.slice(Math.floor(i * n / nb), Math.floor((i + 1) * n / nb)); if (!seg.length) continue; var mp = mean(seg.map(function (r) { return r.p; })), my = mean(seg.map(function (r) { return r.y; })); bins.push({ n: seg.length, meanP: mp, winRate: my }); ece += seg.length / n * Math.abs(mp - my); }
    return { bins: bins, ece: n ? ece : null };
  }

function fitPlatt(rs) {  
    var a = 1, b = 0;
    for (var it = 0; it < 50; it++) {
      var g0 = 0, g1 = 0, h00 = 0, h01 = 0, h11 = 0;
      rs.forEach(function (r) { var x = Math.log(r.p / (1 - r.p)), q = 1 / (1 + Math.exp(-(a * x + b))), w = q * (1 - q) + 1e-9; g0 += (q - r.y) * x; g1 += (q - r.y); h00 += w * x * x; h01 += w * x; h11 += w; });
      var det = h00 * h11 - h01 * h01; if (!(Math.abs(det) > 1e-12)) break;
      var da = (h11 * g0 - h01 * g1) / det, db = (-h01 * g0 + h00 * g1) / det; a -= da; b -= db;
      if (Math.abs(da) + Math.abs(db) < 1e-8) break;
    }
    return { a: a, b: b };
  }

function applyPlatt(m, p) { var x = Math.log(p / (1 - p)); return 1 / (1 + Math.exp(-(m.a * x + m.b))); }

function walkForward(rs, K) {
    K = K || 5;
    var ordered = (Array.isArray(rs) ? rs : []).filter(function (r) { return r && Number.isFinite(r.ts); }).slice();
    ordered.sort(function (a, b) { return a.ts !== b.ts ? a.ts - b.ts : a.idx - b.idx; });
    var out = [], sz = Math.floor(ordered.length / K); if (sz < 10) return out;
    for (var i = 1; i < K; i++) {
      var train = ordered.slice(0, i * sz), test = ordered.slice(i * sz, i === K - 1 ? ordered.length : (i + 1) * sz), m = fitPlatt(train);
      var tc = test.map(function (r) { return { p: Math.min(0.999, Math.max(0.001, applyPlatt(m, r.p))), y: r.y }; });
      out.push({ fold: i, nTrain: train.length, nTest: test.length, brierRaw: brier(test), brierRecalibrated: brier(tc), calib: m });
    }
    return out;
  }
return { rng: rng, mean: mean, bootCI: bootCI, timestampMs: timestampMs, brier: brier, logLoss: logLoss, calibration: calibration, fitPlatt: fitPlatt, applyPlatt: applyPlatt, walkForward: walkForward };
})();

BBCALC.m15 = (function () { "use strict";
var ODDS_SEP = "@@";

function fin(x) { return x !== null && x !== undefined && x !== "" && typeof x !== "boolean" && isFinite(Number(x)); }

function clampInt(v, lo, hi, d) { var n = parseInt(v, 10); if (!isFinite(n)) return d; return Math.max(lo, Math.min(hi, n)); }

function startMs(g) {
    var vals = g ? [g.eventDate, g.startTime, g.kickoffTime, g.scheduledAt] : [];
    for (var i = 0; i < vals.length; i++) {
      var v = vals[i]; if (v == null || v === "") continue;
      var text = String(v).trim();
      if (/^(?:19|20)\d{6}$/.test(text) || /^\d{4}-\d{2}-\d{2}$/.test(text)) continue;
      var hasClock = /^\d{10,13}$/.test(text) || /(?:T|\s)\d{1,2}:\d{2}/.test(text);
      if (!hasClock) continue;
      var t = (typeof bbParseEventTimeMs === "function") ? bbParseEventTimeMs(v) : Date.parse(text);
      if (!isFinite(t)) t = Date.parse(text.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/, "$1T$2"));
      if (isFinite(t) && t > 0) return t;
    }
    return NaN;
  }

var AP_KICKOFF_SAFETY_MS = 60 * 1000;

function kickoffGate(g, providerData, nowValue) {
    var now = nowValue != null && Number.isFinite(Number(nowValue)) ? Number(nowValue) : Date.now();
    var stored = startMs(g);
    if (!Number.isFinite(stored)) return { ok: false, reason: "kickoff time is missing or has no verified clock time" };
    if (stored <= now + AP_KICKOFF_SAFETY_MS) return { ok: false, reason: stored <= now ? "fixture has started" : "fixture is within the 60-second pre-match safety window" };
    var providerFields = providerData ? [providerData.estimateStartTime, providerData.startTimestamp, providerData.startTime, providerData.eventDate, providerData.kickoffTime, providerData.commence_time] : [];
    var hasProviderTime = providerFields.some(function (v) { return v != null && v !== "" && Number(v) !== 0; });
    var providerMs = NaN;
    for (var pi = 0; pi < providerFields.length; pi++) {
      var providerRaw = providerFields[pi];
      if (providerRaw == null || providerRaw === "" || Number(providerRaw) === 0) continue;
      var providerText = String(providerRaw).trim();
      var providerHasClock = /^\d{10,13}$/.test(providerText) || /(?:T|\s)\d{1,2}:\d{2}/.test(providerText);
      if (!providerHasClock) continue;
      var parsedProviderTime = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(providerRaw) : Date.parse(providerText);
      if (Number.isFinite(Number(parsedProviderTime)) && Number(parsedProviderTime) > 0) { providerMs = Number(parsedProviderTime); break; }
    }
    if (hasProviderTime && !Number.isFinite(providerMs)) return { ok: false, reason: "provider kickoff is present but has no verified clock time" };
    if (Number.isFinite(providerMs)) {
      if (providerMs <= now + AP_KICKOFF_SAFETY_MS) return { ok: false, reason: "provider kickoff is started or within the safety window" };
      if (Math.abs(providerMs - stored) > 6 * 60 * 60 * 1000) return { ok: false, reason: "provider kickoff differs from the selected fixture by more than six hours" };
      return { ok: true, storedKickoff: stored, providerKickoff: providerMs };
    }
    return { ok: true, storedKickoff: stored, providerKickoff: null };
  }

function ago(ts) {
    var s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (s < 90) return "just now"; if (s < 5400) return Math.round(s / 60) + "m ago";
    return Math.round(s / 3600) + "h ago";
  }

var GRADE_RANK = { "A": 8, "B": 5, "C": 1 };

function gradeRank(g) { var k = typeof bbNormalizeGradeLabel === "function" ? bbNormalizeGradeLabel(g) : String(g || "").trim().toUpperCase(); return GRADE_RANK[k] != null ? GRADE_RANK[k] : (/^A/.test(k) ? 8 : /^B/.test(k) ? 5 : 0); }

function expectedLegEv(decisiveWinProbability, pushProbability, decimalOdds) {
    var p = Number(decisiveWinProbability), q = (pushProbability == null || pushProbability === "") ? NaN : Number(pushProbability), o = Number(decimalOdds);
    if (!Number.isFinite(p) || p < 0 || p > 1 || !Number.isFinite(q) || q < 0 || q >= 1 || !Number.isFinite(o) || o <= 1) return NaN;
    return (1 - q) * (p * (o - 1) - (1 - p));
  }

function edgeMult(p) { var e = Math.abs(Number(p.highEdgeMultiple)); return isFinite(e) ? e : 0; }

function resolveMarketIdentity(candidate) {
    var rawKey = String(candidate && candidate.marketKey || "").trim().toLowerCase();
    var label = String(candidate && (candidate.market || candidate.name || candidate.marketName) || "").trim();
    return bbResolveMarketIdentity(label, rawKey);
  }

var BAD_STATUS_RE = /^(?:noplay|no[\s_-]play|invalid|error|stale|suspended|closed|inactive|expired|unavailable|removed)$/;

function candidateRejectReason(c, g, o, nowMs) {
    o = o || {};
    if (!c || typeof c !== "object") return "invalid";
    var BADTXT = /^(?:NO PLAY|NAN|NULL|UNDEFINED)$/;
    var pk = String(c.pick == null ? "" : c.pick).trim().toUpperCase();
    if (!pk || BADTXT.test(pk) || /^LEAN\b/.test(pk)) return "noplay";
    var dp = [c.displayPick, c.bufferedPickText];
    for (var i = 0; i < dp.length; i++) { if (dp[i] != null && String(dp[i]).trim() !== "") { var d = String(dp[i]).trim().toUpperCase(); if (BADTXT.test(d) || /^LEAN\b/.test(d)) return "noplay"; } }
    if (c.noPlay === true || c.isNoPlay === true) return "noplay";
    if (typeof bbCanonicalPredictionGrade === "function" && bbCanonicalPredictionGrade(c) === "UNRATED") return "unrated";
    if (String(c.recommendationTier || "").toLowerCase() === "lean") return "noplay";
    if (c.fullModel === false || c.projectionOnly === true || c.isShadow === true) return "invalid";
    if (c.invalid === true || c.valid === false || c.playable === false) return "invalid";
    if (c.stale === true) return "stale";
    if (c.suspended === true || c.isSuspended === true || c.marketSuspended === true) return "suspended";
    var st = String(c.status != null ? c.status : (c.validationStatus != null ? c.validationStatus : (c.state != null ? c.state : ""))).trim().toLowerCase();
    if (st && BAD_STATUS_RE.test(st)) return /susp/.test(st) ? "suspended" : /stale|expired/.test(st) ? "stale" : /no/.test(st) && /play/.test(st) ? "noplay" : "invalid";
    var w = Number(c.win);
    if (!(fin(c.win) && w > 0 && w <= 1)) return "invalid";
    var _candLine = c.displayLineUsed != null ? c.displayLineUsed : (c.lineAtPick != null ? c.lineAtPick : c.line);
    if (bbUnsupportedSplitSettlementLine(_candLine)) return "unsupported_split_settlement_line";
    if (!Number.isFinite(bbResolveKnownPushProbability(c))) return "push_probability_unavailable";
    if (c.odds != null && String(c.odds).trim() !== "" && !(fin(c.odds) && Number(c.odds) > 1 && Number(c.odds) < 100)) return "invalid";
    if (Number(o.maxPriceAgeMs) > 0 && fin(c.priceAt) && (Number(nowMs) || Date.now()) - Number(c.priceAt) > Number(o.maxPriceAgeMs)) return "stale";
    if (o.requireBookIdentity) {
      var bk = c.book || {};
      if (!bk.eventId || !bk.marketId || !bk.specifier || !bk.outcomeId) return "incomplete_book";
      var mk = String(c.marketKey || "").toLowerCase();
      if (mk !== "handicap" && fin(c.line)) {
        var sm = /(?:^|[|,;&\s])total=(-?\d+(?:\.\d+)?)(?=$|[|,;&\s])/i.exec(String(bk.specifier));
        if (sm && Math.abs(Number(sm[1]) - Number(c.line)) > 1e-9) return "line_mismatch";
      }
    }
    return "";
  }

function dirOfCand(c) {
    var mk = String(c && c.marketKey || "").toLowerCase();
    if (mk === "handicap" || mk === "winner") {
      var side = String(c && c.side || "").toLowerCase();
      if (side === "home" || side === "team_a" || side === "a") return "HOME";
      if (side === "away" || side === "team_b" || side === "b") return "AWAY";
      return "";
    }
    var m = /^(OVER|UNDER)\b/i.exec(String(c && c.pick || "").trim());
    return m ? m[1].toUpperCase() : "";
  }

var TIER_EXPLICIT = {
    nba: 3, usa_nba_cup_2026: 3, euroleague: 3, acb: 3, bbl: 3, lba: 3, proa: 3, turkey_bsl: 3, bcl: 3,
    wnba: 2, ncaa: 2, eurocup: 2, champions_league: 2, aba: 2, bnxt: 2, netherlands_bnxt_dutch_league: 2, belgium_top: 2,
    korea_kbl: 2, cba: 2, ausnbl: 2, nznbl: 2, bleague: 2, japan_b_league_one: 2, taipei_tpbl: 2, pba: 2, isl: 2, lkl: 2, plk: 2,
    russia_super: 2, brazil_nbb: 2, argentina_lnb: 2, mexico_lnbp: 2, prob: 2, germany_proa: 2, spain_primera: 2, italy_a2: 2,
    swiss_sbl: 2, sweden_sbl: 2, finland_koris: 2, portugal_lpb: 2, nbl_cz: 2, hungary_nb1: 2, serbia_kls: 2, cebl: 2, united_league: 2, bal: 2,
    fiba_eb: 2, fiba_wc: 2, fiba_eb_w: 2, fiba_wc_w: 2, international_olympic_tournament: 2, international_euroleague_women: 2,
    spain_copa_del_rey_2026: 2, italy_final_eight: 2, international_fiba_europe_cup: 2, international_fiba_asia_cup: 2, fiba_ac: 2, fiba_intercontinental_cup: 2,
    nba_gl: 1, ncaaw: 1, turkey_tbl: 1, greece_elite_league: 1, england_slb: 1,
    nba_summer: 0, usa_nba_preseason: 0, wnba_pre: 0, aba_pre: 0, china_cba_preseason: 0, club_friendly: 0, intl_friendly: 0
  };

var TIER0_RE = /preseason|(^|_)pre($|_)|summer|friendl|(^|_)u1[5-9]($|_)|(^|_)u2[0-2]($|_)|youth|espoirs|all_indonesian|wildcard|next_generation|torneo_interligas/;

function leagueTier(lk) {
    var s = String(lk || "").toLowerCase().trim();
    if (Object.prototype.hasOwnProperty.call(TIER_EXPLICIT, s)) return TIER_EXPLICIT[s];
    if (TIER0_RE.test(s)) return 0;
    return 1;
  }

function marketFamily(mk) {
    mk = String(mk || "").toLowerCase();
    if (mk === "hq" || mk === "lq") return "other";
    if (mk === "h2" || /^2h\b|second half/.test(mk)) return "h2";  
    if (/^h1|1h|half|period_1|q1|q2/.test(mk) || mk.indexOf("h1_") === 0 || /^q1_team_[ab]$/.test(mk)) return "h1";
    if (mk === "handicap" || /team|margin|spread|winner|moneyline|ml/.test(mk)) return "team";
    if (/ft|full|total|^q[34]|game/.test(mk) || mk === "total" || mk === "ou") return "ft";
    return "other";
  }

var CAL = { K: 30, MIN_LEVEL_N: 5, MAX_ADJ: 0.06, TIE: 0.005, TRUST_N: 40 };

var TIER_PEN = { 3: 0, 2: 0.005, 1: 0.015, 0: 0.03 };

function normLg(v) { try { if (typeof normalizeLeagueKey === "function") return normalizeLeagueKey(v); } catch (e) {} return String(v || "").toLowerCase().trim(); }

function shrinkRes(st, prior) {
    if (!st || st.n < CAL.MIN_LEVEL_N) return prior;
    var r = st.w / st.n - st.mp / st.n;
    return prior + (st.n / (st.n + CAL.K)) * (r - prior);
  }

function calibrate(T, lg, mk, dir, pRaw, tier) {
    var l = normLg(lg), m = String(mk || "").toLowerCase(), d = String(dir || "").toLowerCase(), est = 0, nLM = 0, nLMD = 0;
    if (T) {
      est = shrinkRes(T.M[m], 0);
      var lm = T.LM[l + "|" + m]; est = shrinkRes(lm, est); nLM = lm ? lm.n : 0;
      var lmd = T.LMD[l + "|" + m + "|" + d]; est = shrinkRes(lmd, est); nLMD = lmd ? lmd.n : 0;
    }
    est = Math.max(-CAL.MAX_ADJ, Math.min(CAL.MAX_ADJ, est));
    var pen = (TIER_PEN[tier] != null ? TIER_PEN[tier] : TIER_PEN[1]) * CAL.K / (CAL.K + nLM);  
    return { p: Math.max(0.01, Math.min(0.99, Number(pRaw) + est - pen)), adj: est, pen: pen, n: nLM, nDir: nLMD };
  }

function candKey(c) {
    var b = c && c.book || {};
    return String(c && c.marketKey || "") + "|" + String(c && c.pick || "") + "|" + String(c && c.line) + "|" +
      [b.eventId, b.marketId, b.specifier, b.outcomeId].map(function (x) { return String(x == null ? "" : x).trim(); }).join("|");
  }

function oddsKey(g, c) { return String(g && g.key || "") + ODDS_SEP + candKey(c || (g && g.best)); }

function selectParlayEx(games, legs, opts) {
    opts = opts || {};
    var n = Math.max(1, parseInt(legs, 10) || 1);
    var now = isFinite(Number(opts.now)) && opts.now != null ? Number(opts.now) : Date.now();
    var out = { sel: [], dropGrade: 0, dropEv: 0, dropCap: 0, dropNoPrice: 0, dropIncompleteBook: 0, dropStarted: 0, dropStale: 0, dropWeak: 0, dropIneligibleMarket: 0, dropMarketConflict: 0, dropNoPlay: 0, dropInvalid: 0, dropNotBookable: 0, dropLineMismatch: 0, unbookable: [], usedAlts: 0, pool: 0, eligibleGames: 0, relaxed: 0, relaxedWhat: [] };
    var need = (opts.minGrade && opts.minGrade !== "ANY") ? gradeRank(opts.minGrade) : gradeRank("C");  
    var ttl = Number(opts.ttlH) > 0 ? Number(opts.ttlH) * 3600000 : 0;
    var T = opts.track || null;
    function priceOf(g, c) {
      if (typeof opts.oddsOf === "function") { var o = Number(opts.oddsOf(g, c)); if (isFinite(o) && o > 1) return o; }
      if (opts.odds && isFinite(Number(opts.odds[oddsKey(g, c)])) && Number(opts.odds[oddsKey(g, c)]) > 1) return Number(opts.odds[oddsKey(g, c)]);
      var ao = Number(c && c.odds);
      return isFinite(ao) && ao > 1 ? ao : NaN;
    }
    var pool = [], admittedByGame = {};
    (games || []).forEach(function (g) {
      if (!g || g.status !== "play") return;
      var kickoffCheck = kickoffGate(g, null, now);
      var st = startMs(g);
      if (!kickoffCheck.ok) { out.dropStarted++; return; }
      if (ttl && !(g.at > 0 && (now - g.at) <= ttl)) { out.dropStale++; return; }
      var alts = (Array.isArray(g.alts) && g.alts.length) ? g.alts : (g.best ? [g.best] : []);
      var tier = leagueTier(g.league);
      alts.forEach(function (rawCandidate, idx) {
        if (!rawCandidate || typeof rawCandidate !== "object") return;
        var _rej0 = candidateRejectReason(rawCandidate, g, { maxPriceAgeMs: opts.maxPriceAgeMs }, now);
        if (_rej0 && _rej0 !== "incomplete_book" && _rej0 !== "line_mismatch") { out.dropWeak++; if (_rej0 === "noplay") out.dropNoPlay++; else out.dropInvalid++; return; }
        var _ident = resolveMarketIdentity(rawCandidate);
        if (!_ident.ok) { out.dropWeak++; out.dropIneligibleMarket++; if (_ident.conflict) out.dropMarketConflict++; return; }
        var c = Object.assign({}, rawCandidate, { marketKey: _ident.key, marketIdentity: { key: _ident.key, labelKey: _ident.labelKey, storedKey: _ident.storedKey, verified: true } });
        var mkCandidate = c.marketKey;
        if (mkCandidate === "other") { out.dropWeak++; out.dropIneligibleMarket++; return; }
        var allowed = typeof getAllowedMarketsForLeague === "function" ? getAllowedMarketsForLeague(g.league) : null;
        if (allowed && !allowed.has(mkCandidate)) { out.dropWeak++; out.dropIneligibleMarket++; return; }
        if (typeof getLeagueMarketEligibility === "function") {
          var eligibility = getLeagueMarketEligibility(g.league, mkCandidate);
          if (!eligibility || !eligibility.playable) { out.dropWeak++; return; }
        }
        if (opts.requireBookIdentity) {
          var _rejB = candidateRejectReason(c, g, { requireBookIdentity: true, maxPriceAgeMs: opts.maxPriceAgeMs }, now);
          if (_rejB === "incomplete_book") {
            out.dropIncompleteBook++;
            if (!apBookableMarketKey(c.marketKey)) out.dropNotBookable++;
            out.unbookable.push({ key: String(g.key || ""), market: String(c.marketKey || ""), why: apWhyNoBook(c) });
            return;
          }
          if (_rejB) { out.dropInvalid++; out.dropWeak++; if (_rejB === "line_mismatch") { out.dropLineMismatch++; out.unbookable.push({ key: String(g.key || ""), market: String(c.marketKey || ""), why: "line" }); } return; }
        }
        if (gradeRank(c.grade) < need) { out.dropGrade++; return; }
        var o = priceOf(g, c);
        var dir = dirOfCand(c), cal = calibrate(T, g.league, c.marketKey, dir, Number(c.win), tier);
        var pushProb = bbResolveKnownPushProbability(c);
        if (!Number.isFinite(pushProb)) { out.dropInvalid++; out.dropWeak++; return; }
        var candidateEv = (isFinite(o) && o > 1) ? expectedLegEv(cal.p, pushProb, o) : NaN;
        var rankMode = String(opts.rankBy || "WIN").toUpperCase();
        if (opts.onlyPriced && !(isFinite(o) && o > 1)) { out.dropNoPrice++; return; }
        (admittedByGame[String(g.key)] = admittedByGame[String(g.key)] || []).push(c);
        pool.push({
          g: g, c: c, idx: idx, ck: candKey(c), p: cal.p, raw: Number(c.win), cal: cal,
          fam: marketFamily(c.marketKey || c.market), mk: String(c.marketKey || c.market || "").toLowerCase(),
          dir: dir, tier: tier, lg: String(g.league || ""),
          push: pushProb, ev: candidateEv, kickoff: st
        });
      });
    });
    out.pool = pool.length;
    var eligibleGameKeys = {};
    pool.forEach(function (item) { eligibleGameKeys[item.g.key] = 1; });
    out.eligibleGames = Object.keys(eligibleGameKeys).length;
    if (!pool.length) return out;
    function rank(x) {
      if (String(opts.rankBy || "WIN").toUpperCase() === "TIME") return -x.kickoff;
      if (String(opts.rankBy || "WIN").toUpperCase() === "EV") return isFinite(x.ev) ? x.ev * 100 : -Infinity;
      return x.p * 100;
    }
    function better(a, b) {
      var d = rank(a) - rank(b);
      if (Math.abs(d) > CAL.TIE * 100) return d > 0;
      if (a.tier !== b.tier) return a.tier > b.tier;
      if (a.cal.n !== b.cal.n) return a.cal.n > b.cal.n;
      if (d !== 0) return d > 0;
      return (startMs(a.g) || 9e15) <= (startMs(b.g) || 9e15);
    }
    pool.sort(function (a, b) { return (rank(b) - rank(a)) || ((startMs(a.g) || 9e15) - (startMs(b.g) || 9e15)); });
    function backupFor(x) {
      var bk = null;
      pool.forEach(function (y) {
        if (y.g.key !== x.g.key || y.ck === x.ck) return;
        var diffMk = y.mk !== x.mk;
        if (!bk || (diffMk && !bk.diffMk) || (diffMk === bk.diffMk && better(y, bk.y))) bk = { y: y, diffMk: diffMk };
      });
      return bk ? { c: bk.y.c, p: bk.y.p } : null;
    }
    function legOf(x, stage) {
      var cal = { relaxed: stage || 0, p: x.p, raw: x.raw, adj: x.cal.adj, pen: x.cal.pen, n: x.cal.n, nDir: x.cal.nDir, tier: x.tier, lg: x.lg, dir: x.dir, ck: x.ck, backup: backupFor(x) };
      var leg = Object.assign({}, x.g, { best: x.c, alts: (admittedByGame[String(x.g.key)] || []).slice(), cal: cal });
      if (x.idx > 0) out.usedAlts++;
      return leg;
    }
    if (!opts.diversify) {
      var usedG = {};
      for (var i = 0; i < pool.length && out.sel.length < n; i++) {
        var x = pool[i];
        if (usedG[x.g.key]) continue;
        usedG[x.g.key] = 1;
        out.sel.push(legOf(x));
      }
      return out;
    }
    var inPool = {}; pool.forEach(function (z) { inPool[z.lg] = 1; });
    var nLg = Math.max(1, Object.keys(inPool).length);
    var capFam = Math.max(2, Math.ceil(n * 0.5));
    var capMk = Math.max(2, Math.ceil(n * 0.375));
    var capDir = Math.max(2, Math.ceil(n * 0.625));
    var capLg = Math.max(2, Math.ceil(n * 0.375), Math.ceil(n / nLg));
    var capLgDir = Math.max(1, Math.ceil(n * 0.25), Math.ceil(n / nLg));
    var byFam = {}, byMk = {}, byDir = {}, byLg = {}, byLgDir = {}, usedGame = {};
    var STAGE_WHAT = ["", "league", "direction", "market type"];
    function open(y, stage) {
      if (usedGame[y.g.key]) return false;
      if (stage < 3 && ((byFam[y.fam] || 0) >= capFam || (byMk[y.mk] || 0) >= capMk)) return false;
      if (stage < 2 && y.dir && (byDir[y.dir] || 0) >= capDir) return false;
      if (stage < 1 && ((byLg[y.lg] || 0) >= capLg || (y.dir && (byLgDir[y.lg + "|" + y.dir] || 0) >= capLgDir))) return false;
      return true;
    }
    for (var stage = 0; stage < 4 && out.sel.length < n; stage++) {
      var guard = 0;
      while (out.sel.length < n && guard++ < 500) {
        var best = null;
        for (var j = 0; j < pool.length; j++) {
          var y = pool[j];
          if (!open(y, stage)) continue;
          if (!best || better(y, best)) best = y;
        }
        if (!best) break;
        usedGame[best.g.key] = 1;
        byFam[best.fam] = (byFam[best.fam] || 0) + 1;
        byMk[best.mk] = (byMk[best.mk] || 0) + 1;
        byLg[best.lg] = (byLg[best.lg] || 0) + 1;
        if (best.dir) { byDir[best.dir] = (byDir[best.dir] || 0) + 1; byLgDir[best.lg + "|" + best.dir] = (byLgDir[best.lg + "|" + best.dir] || 0) + 1; }
        out.sel.push(legOf(best, stage));
        if (stage > 0) { out.relaxed++; if (out.relaxedWhat.indexOf(STAGE_WHAT[stage]) < 0) out.relaxedWhat.push(STAGE_WHAT[stage]); }
      }
    }
    out.dropCap = 0;  
    return out;
  }

function fmtPct(x) { return (x * 100 < 10 ? (x * 100).toFixed(1) : String(Math.round(x * 100))) + "%"; }

function apBookableMarketKey(mk) { mk = String(mk || "").toLowerCase(); return !!mk && mk !== "winner" && mk !== "w_ou" && mk !== "other"; }

function apWhyNoBook(c) {
    if (!apBookableMarketKey(c && c.marketKey)) return "type";
    if (!(Number(c && c.odds) > 1)) return "noprice";
    return "noid";
  }

function slipStats(sel) {
    var combined = 1, raw = 1;
    sel.forEach(function (g) {
      var c = g.cal || { p: g.best.win, raw: g.best.win };
      combined *= c.p; raw *= c.raw;
    });
    return { combined: combined, raw: raw };
  }

var LV = { lines: {}, timer: null, feed: null, inflight: false, cfg: { minElapsed: 0.30, minRemainMin: 3, sdPerSqrtMin: 2.4, leanOver: 0.65, leanUnder: 0.35, pollMs: 15000 } };

function lvNum(x) { return x == null || x === "" ? NaN : Number(x); }

function lvCdf(z) {
    var t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }

function lvFormat(league) {
    var key = String(league || "").trim(), regP = null, rm = NaN;
    try { if (typeof normalizeLeagueKey === "function") key = normalizeLeagueKey(key) || key; } catch (e) {}
    try { regP = getLeagueRegulationPeriods(key); rm = getLeagueRegulationMinutes(key); } catch (e) { regP = null; }
    if (!(regP === 2 || regP === 4) || !Number.isFinite(rm) || rm <= 0) return null;
    return { regP: regP, regMin: rm, pl: rm / regP };
  }

function lvTime(info) {
    var st = String(info.status || "").toLowerCase(), f = lvFormat(info.league);
    if (!f) return { unverified: true };
    var regP = f.regP, pl = f.pl, regMin = f.regMin, per = Number(info.period) || 0;
    if (st === "overtime" || per > regP) return { overtime: true };
    if (!info.feed && Number.isFinite(info.elapsedSeconds) && info.elapsedSeconds >= 0) {
      if (info.elapsedSeconds / 60 > regMin + 0.01) return { overtime: true };
      return { elapsed: info.elapsedSeconds / 60, regMin: regMin, regP: regP, pl: pl, per: per };
    }
    if (per <= 0) return null;
    if (st === "halftime" || info.clock === "HALF") return { elapsed: (regP / 2) * pl, regMin: regMin, regP: regP, pl: pl, per: per };
    var secs = Number.isFinite(info.clockSeconds) ? info.clockSeconds : parseClockToSeconds(info.clock);
    if (secs == null || !Number.isFinite(secs) || secs < 0 || secs > pl * 60 + 1) return null;
    var dir = info.clockDirection === "elapsed" ? "elapsed" : "remaining", known = info.clockDirection === "elapsed" || info.clockDirection === "remaining";
    var inPer = dir === "elapsed" ? secs / 60 : Math.max(0, pl - secs / 60);
    return { elapsed: (per - 1) * pl + inPer, regMin: regMin, regP: regP, pl: pl, per: per, assumed: !known };
  }

function lvProject(g, line) {
    var info = g.info, t = lvTime(info), hs = Number(info.homeScore), as = Number(info.awayScore);
    if (!Number.isFinite(hs) || !Number.isFinite(as)) return { note: "Live score not available yet." };
    if (!t) return { note: "Game clock / format not available." };
    if (t.unverified) return { note: "League format not verified in the app (" + (info.league || "unknown") + ") - no pace model, NO BET." };
    if (t.overtime) return { note: "Overtime - regulation pace model does not apply." };
    var cur = hs + as, el = t.elapsed, rem = t.regMin - el;
    if (el < LV.cfg.minElapsed * t.regMin) return { cur: cur, note: "Too early - under " + Math.round(LV.cfg.minElapsed * 100) + "% played, pace not reliable yet." };
    if (rem < LV.cfg.minRemainMin) return { cur: cur, note: "Too late - under " + LV.cfg.minRemainMin + " min left." };
    var prior = NaN;
    (g.picks || []).forEach(function (p) { if (p.marketKey === "ft" && Number(p.line) > 0) prior = Number(p.line); });
    var pace = cur / el, mkt = line > cur ? (line - cur) / rem : NaN, rate, basis = "";
    if (Number.isFinite(mkt)) { var wm = Math.min(0.5, el / t.regMin); rate = wm * pace + (1 - wm) * mkt; basis = "blended with the book's live line"; }
    else if (Number.isFinite(prior)) { var w = Math.min(1, el / t.regMin); rate = w * pace + (1 - w) * (prior / t.regMin); basis = "blended with pre-game line " + prior; }
    else rate = pace;
    return { cur: cur, el: el, rem: rem, proj: cur + rate * rem, sd: LV.cfg.sdPerSqrtMin * Math.sqrt(rem), prior: prior, basis: basis, regMin: t.regMin, assumed: t.assumed === true };
  }

var LA = { cfg: { legs: 8, minGrade: "C", rankBy: "WIN", minOdds: 1.3, off: {}, sortTime: false, strict: false }, plays: {}, running: false, paused: false, scanning: false, scans: 0, lastScanAt: 0, tableSel: [], fullView: false, bookBusy: false, forgetArm: 0 };

function laGrade(p) { return p >= 0.75 ? "A" : p >= 0.70 ? "B" : p >= 0.65 ? "C" : ""; }

var LA_ID_SIDE = { "1714": "home", "1715": "away" };

function laMktName(m) { return String(m && (m.name || m.desc || m.description) || ""); }

function laOpen(m) { return !!m && Number(m.status) === 0 && Array.isArray(m.outcomes) && m.outcomes.length > 0; }

function laOutActive(o) { return !!o && (Number(o.status) === 0 || o.isActive === true || o.isActive === 1); }

function laScope(m) {
    var grp = String(m.group || ""), nm = laMktName(m).toLowerCase(), sp = String(m.specifier || "").toLowerCase(), win = "full", mm;
    if ((mm = /\b([1-4])(?:st|nd|rd|th)?\s*(?:quarter|qtr)\b/.exec(nm) || /\bq([1-4])\b/.exec(nm) || /quarter\s*([1-4])\b/.exec(nm) || /quarternr=([1-4])/.exec(sp))) win = "q" + mm[1];
    else if (/\b(?:1st|first|1h)\s*half\b|\b1h\b|halfnr=1/.test(nm + " " + sp)) win = "h1";
    else if (/\b(?:2nd|second|2h)\s*half\b|\b2h\b|halfnr=2/.test(nm + " " + sp)) win = "h2";
    else if (grp === "half_total" || grp === "quarter_total") return { ok: false };
    var team = grp === "team_total_home" ? "home" : grp === "team_total_away" ? "away" : (/\bhome\b/.test(nm) ? "home" : /\baway\b/.test(nm) ? "away" : null);
    return { ok: true, win: win, team: team };
  }

function laWindow(win, t) {
    var ppH = t.regP / 2, per = [], i;
    if (win === "full") return { a: 0, b: t.regMin, len: t.regMin, periods: null };
    if (win === "h1") { for (i = 1; i <= ppH; i++) per.push(i); return { a: 0, b: t.regMin / 2, len: t.regMin / 2, periods: per }; }
    if (win === "h2") { for (i = ppH + 1; i <= t.regP; i++) per.push(i); return { a: t.regMin / 2, b: t.regMin, len: t.regMin / 2, periods: per }; }
    var k = Number(String(win).slice(1)); if (t.regP !== 4 || !(k >= 1 && k <= 4)) return null;
    return { a: (k - 1) * t.pl, b: k * t.pl, len: t.pl, periods: [k] };
  }

function laPts(g, W, team, t, hs, as) {
    var full = team === "home" ? hs : team === "away" ? as : hs + as;
    if (!W.periods) return { ok: true, pts: full };
    if (t.elapsed <= W.a + 1e-6) return { ok: true, pts: 0 };
    var rows = Array.isArray(g.periodScores) ? g.periodScores : [];
    if (!rows.length) return W.periods[0] === 1 && t.per <= W.periods[W.periods.length - 1] ? { ok: true, pts: full } : { ok: false, why: "no per-period scores" };
    var sh = 0, sa = 0, ph = 0, pa = 0;
    rows.forEach(function (r) {
      var h = Number(r && r.home), a = Number(r && r.away), p = Number(r && r.period); if (!Number.isFinite(h) || !Number.isFinite(a)) return;
      sh += h; sa += a; if (W.periods.indexOf(p) >= 0) { ph += h; pa += a; }
    });
    if (sh !== hs || sa !== as) return { ok: false, why: "period scores do not add up" };
    return { ok: true, pts: team === "home" ? ph : team === "away" ? pa : ph + pa };
  }

function laNormCdf(x) { return lvCdf(x); }

function laLineOf(m, key) {
    var L = lvNum(m.line);
    if (!(L > 0) || key === "hcp") {
      var mm = key === "hcp" ? /(?:hcp|handicap|spread)=(-?\d+(?:\.\d+)?)/i.exec(String(m.specifier || "")) : /(?:^|[|,;&\s])total=(-?\d+(?:\.\d+)?)/i.exec(String(m.specifier || ""));
      L = mm ? Number(mm[1]) : NaN;
    }
    return L;
  }

function laSide(o) {
    var s = o && (o.side === "home" || o.side === "away" || o.side === "over" || o.side === "under") ? o.side : "", id = String(o && o.outcomeId != null ? o.outcomeId : ""), ids = LA_ID_SIDE[id] || "";
    if (ids && s && s !== ids && (s === "home" || s === "away")) return "!";
    return s || ids;
  }

function laCandidates(g) {
    var res = { cands: [], why: "", remMin: null, diag: { seen: 0, used: 0, skip: {} } };
    function skip(r) { res.diag.skip[r] = (res.diag.skip[r] || 0) + 1; }
    var info = g.info || {}, t = lvTime(info);
    if (!t) { res.why = "Game clock / format not available."; return res; }
    if (t.unverified) { res.why = "League format not verified in the app (" + (info.league || "unknown") + ") - no pace model, NO BET."; return res; }
    if (t.overtime) { res.why = "Overtime - regulation pace model does not apply."; return res; }
    var hs = Number(info.homeScore), as = Number(info.awayScore);
    if (!Number.isFinite(hs) || !Number.isFinite(as)) { res.why = "Live score not available yet."; return res; }
    var el = t.elapsed, rem = t.regMin - el, assumed = t.assumed === true, wP = Math.min(0.5, el / t.regMin);
    res.remMin = rem;
    if (el < LV.cfg.minElapsedAny) { res.why = "Too early - under " + LV.cfg.minElapsedAny + " min played."; return res; }
    if (rem < LV.cfg.minWindowRemain) { res.why = "Too late - under " + LV.cfg.minWindowRemain + " min left."; return res; }
    var fullOk = el >= LV.cfg.minElapsed * t.regMin && rem >= LV.cfg.minRemainMin;
    var open = (g.markets || []).filter(laOpen); res.diag.seen = open.length;
    var items = open.map(function (m) {
      var grp = String(m.group || ""), sc = laScope(m), type = grp === "moneyline" ? "ml" : grp === "handicap" ? "hcp" : (grp === "total" || grp === "half_total" || grp === "quarter_total" || grp === "team_total_home" || grp === "team_total_away") ? "tot" : "";
      if (!type) { skip("not modelled (" + (grp || "other") + ")"); return null; }
      if (!sc.ok) { skip("window not recognised"); return null; }
      if ((type === "hcp" || type === "ml") && sc.win !== "full") { skip("period " + type + " not modelled"); return null; }
      return { m: m, type: type, win: sc.win, team: type === "tot" ? sc.team : null, fam: type + "|" + sc.win + "|" + (sc.team || "") };
    }).filter(Boolean);
    var ref = {};
    items.forEach(function (it) {
      var m = it.m, a, b;
      if (it.type === "tot") { a = m.outcomes.filter(function (o) { return o.side === "over" && laOutActive(o); })[0]; b = m.outcomes.filter(function (o) { return o.side === "under" && laOutActive(o); })[0]; }
      else if (it.type === "hcp") { a = m.outcomes.filter(function (o) { return laSide(o) === "home" && laOutActive(o); })[0]; b = m.outcomes.filter(function (o) { return laSide(o) === "away" && laOutActive(o); })[0]; }
      else return;
      if (!a || !b) return;
      var gap = Math.abs(lvNum(a.odds) - lvNum(b.odds)), L = laLineOf(m, it.type);
      if (!Number.isFinite(gap) || !Number.isFinite(L)) return;
      if (!ref[it.fam] || gap < ref[it.fam].gap) ref[it.fam] = { gap: gap, line: L };
    });
    function refLine(fam) { return ref[fam] ? ref[fam].line : NaN; }
    function project(pts, elW, lenW, remW, paceAll, mktFinal, factor) {
      var wp = elW >= 4 ? pts / elW : NaN, ww = Math.min(0.5, elW / lenW), nm = Number.isFinite(wp) ? ww * wp + (1 - ww) * paceAll : paceAll;
      var mr = (Number.isFinite(mktFinal) && mktFinal > pts) ? (mktFinal - pts) / remW : NaN, rate = Number.isFinite(mr) ? wP * nm + (1 - wP) * mr : nm;
      return { proj: pts + rate * remW, sd: LV.cfg.sdPerSqrtMin * factor * Math.sqrt(remW) };
    }
    var T0 = refLine("tot|full|"), h0 = refLine("hcp|full|"), tH = refLine("tot|full|home"), tA = refLine("tot|full|away");
    var mH = Number.isFinite(tH) ? tH : (Number.isFinite(T0) && Number.isFinite(h0) ? (T0 - h0) / 2 : NaN), mA = Number.isFinite(tA) ? tA : (Number.isFinite(T0) && Number.isFinite(h0) ? (T0 + h0) / 2 : NaN);
    var pH = project(hs, el, t.regMin, rem, hs / el, mH, LV.cfg.teamSdFactor), pA = project(as, el, t.regMin, rem, as / el, mA, LV.cfg.teamSdFactor);
    var mu = pH.proj - pA.proj, sdM = LV.cfg.sdMarginPerSqrtMin * Math.sqrt(rem), famProj = {};
    function push(c) { c.assumed = assumed; res.cands.push(c); }
    function winOf(p) { return Math.min(0.8, p); }
    items.forEach(function (it) {
      var m = it.m, win = it.win, odds, L, k;
      if (it.type === "tot") {
        var key = it.fam, W = laWindow(win, t);
        if (!W) { skip("window not valid for this league"); return; }
        if (win === "full" && !fullOk) { skip("full-game market too early/late"); return; }
        var fp = famProj[key];
        if (!fp) {
          var startEff = Math.max(el, W.a), remW = W.b - startEff;
          if (el >= W.b || remW < LV.cfg.minWindowRemain) fp = { bad: "window finished or too late" };
          else {
            var pt = laPts(g, W, it.team, t, hs, as);
            if (!pt.ok) fp = { bad: pt.why };
            else {
              var paceAll = (it.team === "home" ? hs : it.team === "away" ? as : hs + as) / el, elW = Math.max(0, el - W.a);
              fp = project(pt.pts, elW, W.len, remW, paceAll, refLine(key), it.team ? LV.cfg.teamSdFactor : 1);
            }
          }
          famProj[key] = fp;
        }
        if (fp.bad) { skip(fp.bad); return; }
        L = laLineOf(m, "tot"); if (!(L > 0) || L % 1 === 0) { skip("whole-number line"); return; }
        var pOver = 1 - laNormCdf((L - fp.proj) / fp.sd), nmw = win === "full" ? "" : (win === "h1" ? "1H " : win === "h2" ? "2H " : win.toUpperCase() + " "), tm = it.team ? (it.team === "home" ? "home " : "away ") : "";
        var mk = win === "full" ? (it.team ? "ft_" + it.team : "ft") : win + (it.team ? "_" + it.team : ""), label = (win === "full" && !it.team) ? "FT total" : (nmw + tm + "total").replace(/^./, function (c) { return c.toUpperCase(); });
        m.outcomes.forEach(function (o) {
          if (!o || (o.side !== "over" && o.side !== "under") || !laOutActive(o)) return;
          odds = lvNum(o.odds); if (!(odds > 1) || odds < LA.cfg.minOdds) return;
          var w = winOf(o.side === "over" ? pOver : 1 - pOver), gr = laGrade(w); if (!gr) return;
          push({ marketKey: mk, market: label, line: L, pick: (o.side === "over" ? "OVER " : "UNDER ") + L, side: o.side, win: w, odds: odds, ev: w * odds - 1, grade: gr,
            book: { eventId: String(g.eventId), marketId: String(m.marketId), specifier: String(m.specifier || ""), outcomeId: String(o.outcomeId) }, mname: laMktName(m) });
          res.diag.used++;
        });
      } else if (it.type === "hcp") {
        if (!fullOk) { skip("full-game market too early/late"); return; }
        var hp = typeof bbSportyParseHandicapSpecifier === "function" ? bbSportyParseHandicapSpecifier(m.specifier) : { ok: false };
        L = hp && hp.ok ? Number(hp.line) : laLineOf(m, "hcp");
        if (!Number.isFinite(L) || L % 1 === 0) { skip("whole-number or unreadable handicap"); return; }
        var pHome = 1 - laNormCdf((-L - mu) / sdM);
        m.outcomes.forEach(function (o) {
          var sd = laSide(o); if (sd === "!") { skip("handicap side conflicts with outcome id"); return; }
          if ((sd !== "home" && sd !== "away") || !laOutActive(o)) return;
          odds = lvNum(o.odds); if (!(odds > 1) || odds < LA.cfg.minOdds) return;
          var w = winOf(sd === "home" ? pHome : 1 - pHome), gr = laGrade(w); if (!gr) return;
          var sl = sd === "home" ? L : -L, sgn = (sl > 0 ? "+" : "") + sl;
          push({ marketKey: "handicap", market: "FT handicap", line: sl, pick: (sd === "home" ? g.home : g.away) + " " + sgn, side: sd, win: w, odds: odds, ev: w * odds - 1, grade: gr,
            book: { eventId: String(g.eventId), marketId: String(m.marketId), specifier: String(m.specifier || ""), outcomeId: String(o.outcomeId) }, mname: laMktName(m) });
          res.diag.used++;
        });
      } else if (it.type === "ml") {
        if (!fullOk) { skip("full-game market too early/late"); return; }
        var pHw = laNormCdf(mu / sdM);
        m.outcomes.forEach(function (o) {
          var sd = laSide(o); if ((sd !== "home" && sd !== "away") || !laOutActive(o)) return;
          odds = lvNum(o.odds); if (!(odds > 1) || odds < LA.cfg.minOdds) return;
          var w = winOf(sd === "home" ? pHw : 1 - pHw), gr = laGrade(w); if (!gr) return;
          push({ marketKey: "ml", market: "Moneyline", line: "—", pick: (sd === "home" ? g.home : g.away) + " to win", side: sd, win: w, odds: odds, ev: w * odds - 1, grade: gr,
            book: { eventId: String(g.eventId), marketId: String(m.marketId), specifier: String(m.specifier || ""), outcomeId: String(o.outcomeId) }, mname: laMktName(m) });
          res.diag.used++;
        });
      }
    });
    var byMk = {}; res.cands.sort(function (a, b) { return b.win - a.win; });
    res.cands = res.cands.filter(function (c) { byMk[c.marketKey] = (byMk[c.marketKey] || 0) + 1; return byMk[c.marketKey] <= 3; }).slice(0, 16);
    if (!res.cands.length) {
      var sk = Object.keys(res.diag.skip).map(function (r) { return res.diag.skip[r] + "x " + r; }).join(", ");
      res.why = res.diag.seen ? "No line clears grade C at odds " + LA.cfg.minOdds.toFixed(2) + "+ (" + res.diag.seen + " open markets" + (sk ? "; skipped: " + sk : "") + ")." : "No open live markets.";
    }
    return res;
  }

function apRIWeightedMean(rows, weights) {
    void weights;
    var values = Array.isArray(rows) ? rows.slice(0, 5).map(function (row) { return Number(row && typeof row === "object" ? row.value : row); }).filter(function (value) { return Number.isFinite(value) && value >= 0; }) : [];
    return values.length ? values.reduce(function (sum, value) { return sum + value; }, 0) / values.length : NaN;
  }

function apRIMarketLabel(key) {
    return ({ ft: "FT Total", h1: "1H Total", h2: "2H Total", team_a: "Team A Total", team_b: "Team B Total", h1_team_a: "1H Team A", h1_team_b: "1H Team B", q1: "Q1 Total", q1_team_a: "Q1 Team A", q1_team_b: "Q1 Team B", q2: "Q2 Total", q3: "Q3 Total", q4: "Q4 Total", hq: "Highest Quarter", lq: "Lowest Quarter" })[key] || String(key || "").toUpperCase();
  }

var APRI_GENUINE = /did not pass|fails H2H/i;

function apRISpecRest(sp) { return String(sp == null ? "" : sp).split("|").map(function (s) { return s.trim(); }).filter(function (s) { return s && !/^total=/.test(s); }).join("|"); }

function apRILadder(markets, marketId, specRest, center) {
    var out = [], win = Math.max(2.5, Math.abs(Number(center) || 0) * 0.12);
    (markets || []).forEach(function (m) {
      if (!m || String(m.id) !== String(marketId) || m.status == null || Number(m.status) !== 0) return;
      var sp = String(m.specifier || ""); if (apRISpecRest(sp) !== specRest) return;
      var lm = /total=(-?\d+(?:\.\d+)?)/.exec(sp); if (!lm) return;
      var line = Number(lm[1]); if (Number.isFinite(center) && Math.abs(line - center) > win) return;
      var pr = bbSportyOutcomePrices(m), ids = bbSportyOutcomeIds(m);
      out.push({ line: line, spec: sp, over: pr.over, under: pr.under, ids: ids });
    });
    out.sort(function (a, b) { return a.line - b.line; });
    return out;
  }

function apRIEditOne(o, env) {
    var label = env.key ? apRIMarketLabel(env.key) : String(o.name || ("Market " + o.marketId));
    var was = { market: label, side: o.side || "?", line: Number.isFinite(o.line) ? o.line : null, odds: Number.isFinite(o.odds) ? o.odds : null };
    function pack(verdict, r, fields) {
      return { verdict: verdict, item: Object.assign({}, r || {}, { eventId: env.eventId, home: env.home, away: env.away, league: env.league, kickoff: env.kickoff, eventDate: env.eventDate, was: was, verdict: verdict }, fields || {}) };
    }
    if (o.unreadable) return pack("UNVERIFIED", null, { market: label, reason: "could not tell which outcome was picked in the booking" });
    if (!env.key) return pack("UNVERIFIED", null, { market: label, reason: "this market type has no data model in the engine yet" });
    if (!o.side || !Number.isFinite(o.line)) return pack("UNVERIFIED", null, { market: label, reason: "could not read the picked side or line" });
    var ladder = env.ladder || [], at = {}, MIN_ODDS = 1.15;
    ladder.forEach(function (x) { at[x.line] = x; });
    function priceOf(x, side) { var v = side === "OVER" ? x.over : x.under; return Number.isFinite(v) && v > 1 ? v : null; }
    function bookOf(x, side) { var id = x && x.ids ? (side === "OVER" ? x.ids.over : x.ids.under) : null; return id ? { eventId: env.eventId, marketId: String(o.marketId), specifier: x.spec, outcomeId: String(id) } : null; }
    var r0 = env.collect(env.key, o.line);
    if (r0.ok && r0.side === o.side) {
      var x0 = at[o.line];
      return pack("KEEP", r0, {
        odds: x0 ? priceOf(x0, o.side) : (Number.isFinite(o.odds) ? o.odds : null),
        book: x0 ? bookOf(x0, o.side) : (o.outcomeId ? { eventId: env.eventId, marketId: String(o.marketId), specifier: o.specifier, outcomeId: String(o.outcomeId) } : null),
        reason: "your pick holds up"
      });
    }
    var same = [], flip = [], genuine = (!r0.ok && APRI_GENUINE.test(r0.reason)) ? r0.reason : null;
    ladder.forEach(function (x) {
      var r = x.line === o.line ? r0 : env.collect(env.key, x.line);
      if (!r.ok) { if (!genuine && APRI_GENUINE.test(r.reason)) genuine = r.reason; return; }
      var pr = priceOf(x, r.side), bk = bookOf(x, r.side);
      if (!pr || pr < MIN_ODDS || !bk) return;
      (r.side === o.side ? same : flip).push({ r: r, odds: pr, book: bk });
    });
    same.sort(function (a, b) { return Math.abs(a.r.line - o.line) - Math.abs(b.r.line - o.line) || b.r.evidenceScore - a.r.evidenceScore; });
    if (same.length) { var s = same[0]; return pack("SAFER_LINE", s.r, { odds: s.odds, book: s.book, reason: "line moved from " + o.line + " to " + s.r.line }); }
    flip.sort(function (a, b) { return b.r.evidenceScore - a.r.evidenceScore || Math.abs(a.r.line - o.line) - Math.abs(b.r.line - o.line); });
    if (flip.length) { var f = flip[0]; return pack("FLIP", f.r, { odds: f.odds, book: f.book, reason: "the data supports " + f.r.side + " " + f.r.line}); }
    if (genuine) return pack("REMOVE", null, { market: label, reason: String(genuine).slice(0, 150) });
    if (r0.ok) return pack("REMOVE", null, { market: label, reason: "the data points the other way and no live line passes the checks" });
    return pack("UNVERIFIED", null, { market: label, reason: String(r0.reason || "not enough data").slice(0, 150) });
  }

function apRIAvg(a) { return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : null; }

var APRI_T = { keep: 0.55, safe: 0.62, flip: 0.58, minOdds: 1.15, minN: 5, formMin: 0.45, formAlt: 0.5 };

function apRIStartMs(v) { if (v == null || v === "") return NaN; return typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(v) : (Number(v) || Date.parse(String(v))); }

function apRILineKey(spec) {
    var m = /(?:^|\|)\s*(total|hcp)=(-?\d+(?:\.\d+)?)/.exec(String(spec || ""));
    if (!m) return null;
    return { kind: m[1], line: Number(m[2]), rest: String(spec).split("|").map(function (s) { return s.trim(); }).filter(function (s) { return s && !/^(total|hcp)=/.test(s); }).join("|") };
  }

function apRIOutLabel(o) { return String(o && (o.desc || o.description || o.name || o.label) || (o && o.id) || "").trim(); }

function apRIOutOdds(o) { var v = Number(o && (o.odds != null ? o.odds : o.odd != null ? o.odd : o.price != null ? o.price : o.decimalOdds)); return Number.isFinite(v) && v > 1 && v < 1000 ? v : null; }

function apRIImplied(m) {
    if (!m || m.status == null || Number(m.status) !== 0) return null;
    var arr = m.outcomes || m.outcomeList || m.selections; if (!Array.isArray(arr) || arr.length < 2) return null;
    var outs = [];
    arr.forEach(function (o) {
      if (!o || o.isActive === 0 || o.isActive === false || o.active === 0 || o.active === false) return;
      var od = apRIOutOdds(o); if (od) outs.push({ id: String(o.id), label: apRIOutLabel(o), odds: od });
    });
    if (outs.length !== arr.length) return null;
    var sum = outs.reduce(function (s, o) { return s + 1 / o.odds; }, 0);
    outs.forEach(function (o) { o.p = (1 / o.odds) / sum; });
    return outs;
  }

function apRIAuditLeg(o, live, now, statsFn) {
    var T = APRI_T, markets = (live && live.markets) || [];
    var home = (live && live.home) || o.home || "", away = (live && live.away) || o.away || "", start = apRIStartMs(live && live.estimateStartTime != null ? live.estimateStartTime : o.estimateStartTime);
    var lk = apRILineKey(o.specifier);
    var was = { market: String(o.name || ("Market " + o.marketId)), side: null, line: lk ? lk.line : null, odds: Number.isFinite(o.odds) ? o.odds : null };
    function st(spec, out, mkt) { try { return statsFn ? statsFn({ specifier: spec, label: out.label, desc: String((mkt && mkt.desc) || was.market) }) : null; } catch (_e) { return null; } }
    function pack(verdict, extra) {
      return { verdict: verdict, item: Object.assign({ eventId: String(o.eventId || ""), home: home, away: away, league: "", eventDate: live && live.estimateStartTime != null ? live.estimateStartTime : o.estimateStartTime, kickoff: start, was: was, verdict: verdict, market: was.market, side: "", line: "", evidenceScore: 0 }, extra || {}) };
    }
    if (o.unreadable) return pack("UNVERIFIED", { reason: "could not tell which outcome was picked in the booking" });
    if (Number.isFinite(start) && start <= now) return pack("REMOVE", { reason: "the match has already started" });
    var m = null;
    markets.forEach(function (x) { if (!m && x && String(x.id) === String(o.marketId) && String(x.specifier || "") === String(o.specifier)) m = x; });
    if (m && m.desc) was.market = String(m.desc);
    var outs = m ? apRIImplied(m) : null, pickOut = null;
    if (outs) outs.forEach(function (x) { if (x.id === String(o.outcomeId)) pickOut = x; });
    if (m && Number(m.status) === 0 && (!outs || !pickOut)) return pack("UNVERIFIED", { market: was.market, reason: "this market could not be priced (outcomes missing or suspended)" });
    if (pickOut) was.side = pickOut.label;
    function describe(label, lineVal, kind) { if (lineVal == null || /\d/.test(label)) return label; return kind === "hcp" ? label + " (home hcp " + (lineVal > 0 ? "+" : "") + lineVal + ")" : label + " " + lineVal; }
    function done(verdict, mkt, out, specifier, reason, stats) {
      var lkx = apRILineKey(specifier);
      return pack(verdict, { market: String((mkt && mkt.desc) || was.market), side: describe(out.label, lkx ? lkx.line : null, lkx ? lkx.kind : ""), odds: out.odds, audit: { p: out.p }, evidenceScore: Math.round(out.p * 100), reason: reason, stats: stats || null,
        book: { eventId: String(o.eventId), marketId: String(o.marketId), specifier: String(specifier), outcomeId: String(out.id) } });
    }
    var formVeto = null;
    if (pickOut && pickOut.p >= T.keep) {
      var s0 = st(o.specifier, pickOut, m);
      if (s0 && s0.n >= T.minN && s0.p < T.formMin) formVeto = s0;
      else return done("KEEP", m, pickOut, o.specifier, "the market rates it " + Math.round(pickOut.p * 100) + "% likely" + (s0 ? " and recent form agrees (" + Math.round(s0.p * 100) + "%)" : ""), s0);
    }
    var p0 = pickOut ? pickOut.p : 0;
    var flipOpt = null, flipStats = null;
    if (outs && outs.length === 2) outs.forEach(function (x) { if (x.id !== String(o.outcomeId) && x.p >= T.flip && x.odds >= T.minOdds) { var sf = st(o.specifier, x, m); if (sf && sf.n >= T.minN && sf.p < T.formAlt) return; flipOpt = x; flipStats = sf; } });
    var ladderOpt = null;
    if (lk) {
      var win = lk.kind === "total" ? Math.max(3, Math.abs(lk.line) * 0.15) : 4;
      markets.forEach(function (mm) {
        if (!mm || String(mm.id) !== String(o.marketId) || mm === m) return;
        var k2 = apRILineKey(mm.specifier); if (!k2 || k2.kind !== lk.kind || k2.rest !== lk.rest || k2.line === lk.line || Math.abs(k2.line - lk.line) > win) return;
        var o2 = apRIImplied(mm); if (!o2) return;
        var alt = null; o2.forEach(function (x) { if (x.id === String(o.outcomeId)) alt = x; });
        if (!alt || alt.p < T.safe || alt.odds < T.minOdds) return;
        var sx = st(mm.specifier, alt, mm); if (sx && sx.n >= T.minN && sx.p < T.formAlt) return;
        var cand = { mm: mm, alt: alt, d: Math.abs(k2.line - lk.line), sx: sx };
        if (!ladderOpt || cand.d < ladderOpt.d || (cand.d === ladderOpt.d && alt.p > ladderOpt.alt.p)) ladderOpt = cand;
      });
    }
    function useLadder() { return done("SAFER_LINE", ladderOpt.mm, ladderOpt.alt, ladderOpt.mm.specifier, "line moved to a safer one (" + Math.round(ladderOpt.alt.p * 100) + "% likely)", ladderOpt.sx); }
    function useFlip() { return done("FLIP", m, flipOpt, o.specifier, "the market favours the other side (" + Math.round(flipOpt.p * 100) + "% vs " + Math.round(p0 * 100) + "%)", flipStats); }
    if (ladderOpt) return useLadder();
    if (flipOpt && pickOut) return useFlip();
    if (formVeto) return pack("REMOVE", { reason: "recent form disagrees (only " + Math.round(formVeto.p * 100) + "% of recent games went this way) and no better option exists", stats: formVeto });
    return pack("REMOVE", { reason: m && pickOut ? "the market rates it only " + Math.round(p0 * 100) + "% and there is no safer option" : "this line is no longer offered and no safe alternative exists" });
  }
return { ODDS_SEP: ODDS_SEP, fin: fin, clampInt: clampInt, startMs: startMs, AP_KICKOFF_SAFETY_MS: AP_KICKOFF_SAFETY_MS, kickoffGate: kickoffGate, ago: ago, GRADE_RANK: GRADE_RANK, gradeRank: gradeRank, expectedLegEv: expectedLegEv, edgeMult: edgeMult, resolveMarketIdentity: resolveMarketIdentity, BAD_STATUS_RE: BAD_STATUS_RE, candidateRejectReason: candidateRejectReason, dirOfCand: dirOfCand, TIER_EXPLICIT: TIER_EXPLICIT, TIER0_RE: TIER0_RE, leagueTier: leagueTier, marketFamily: marketFamily, CAL: CAL, TIER_PEN: TIER_PEN, normLg: normLg, shrinkRes: shrinkRes, calibrate: calibrate, candKey: candKey, oddsKey: oddsKey, selectParlayEx: selectParlayEx, fmtPct: fmtPct, apBookableMarketKey: apBookableMarketKey, apWhyNoBook: apWhyNoBook, slipStats: slipStats, LV: LV, lvNum: lvNum, lvCdf: lvCdf, lvFormat: lvFormat, lvTime: lvTime, lvProject: lvProject, LA: LA, laGrade: laGrade, LA_ID_SIDE: LA_ID_SIDE, laMktName: laMktName, laOpen: laOpen, laOutActive: laOutActive, laScope: laScope, laWindow: laWindow, laPts: laPts, laNormCdf: laNormCdf, laLineOf: laLineOf, laSide: laSide, laCandidates: laCandidates, apRIWeightedMean: apRIWeightedMean, apRIMarketLabel: apRIMarketLabel, APRI_GENUINE: APRI_GENUINE, apRISpecRest: apRISpecRest, apRILadder: apRILadder, apRIEditOne: apRIEditOne, apRIAvg: apRIAvg, APRI_T: APRI_T, apRIStartMs: apRIStartMs, apRILineKey: apRILineKey, apRIOutLabel: apRIOutLabel, apRIOutOdds: apRIOutOdds, apRIImplied: apRIImplied, apRIAuditLeg: apRIAuditLeg };
})();

BBCALC.m17 = (function () { "use strict";
let BB_AL_HARDCODED_DEFAULTS = {
    thresholdMultipliers: {},
    projectionModels: {}
  };

const BB_AL_SCHEMA_VERSION = 1;

const BB_AL_TOTAL_MARKETS = new Set(["ft", "h1", "h2", "hq", "lq", "q1", "q2", "q3", "q4"]);

const BB_AL_TEAM_MARKETS = new Set([
    "team_a", "team_b", "h1_team_a", "h1_team_b",
    "q1_team_a", "q1_team_b"
  ]);

const g_bbAL = {
    schemaVersion: BB_AL_SCHEMA_VERSION,
    mode: "GUARD",
    dbStatus: "opening",
    fallbackWarning: "",
    thresholdMultipliers: Object.assign({}, BB_AL_HARDCODED_DEFAULTS.thresholdMultipliers || {}),
    models: Object.assign({}, BB_AL_HARDCODED_DEFAULTS.projectionModels || {}),
    changes: [],
    canaries: [],
    lastTrainingAt: null,
    lastTrainingBatchCount: 0,
    lastTrainingSettledKeys: 0,
    lastTrainingSummary: {},
    lastNotice: "Booting autonomous ledger",
    batches: [],
    storageBytesEstimate: 0,
    legacyTrackerImported: 0,
    legacyShadowImported: 0,
    legacyMigrationStatus: "NOT STARTED",
    legacyTrackerScanned: false,
    legacyShadowScanned: false,
    marginGateLab: { status: "WAITING", lastRunAt: null, lastSignature: "", candidateEvents: 0, candidateRows: 0, groups: [], activeRules: {}, rejectedGroups: [], note: "Historical margin-gate backtest has not run yet." }
  };

function bbALNowIso() { return new Date().toISOString(); }

function bbALNum(v) {
    if (v == null || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

function bbALNormalizeName(v) {
    let s = String(v || "").trim().toLowerCase();
    try { if (typeof normalizeTeamName === "function") s = String(normalizeTeamName(s) || s).toLowerCase(); } catch (_e) {}
    return s.replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
  }

function bbALEstimateBatchBytes(batch) {
    if (!batch || typeof batch !== "object") return 1024;
    let units = 1800;
    const addText = (v, scale) => { if (typeof v === "string") units += Math.min(v.length, 12000) * (scale || 1); };
    [batch.id, batch.eventId, batch.eventKey, batch.league, batch.teamAName, batch.teamBName,
      batch.homeTeam, batch.awayTeam, batch.capturedAt, batch.eventDate].forEach((v) => addText(v, 1));
    const source = batch.sourceSnapshots || {};
    Object.keys(source).slice(0, 40).forEach((k) => {
      units += 80;
      const v = source[k];
      if (Array.isArray(v)) {
        units += Math.min(v.length, 160) * 100;
        v.slice(0, 160).forEach((r) => { if (r && typeof r === "object") { addText(r.label, 1); addText(r.value, 1); } });
      } else if (v && typeof v === "object") units += Math.min(Object.keys(v).length, 220) * 60;
      else addText(v, 1);
    });
    (Array.isArray(batch.markets) ? batch.markets : []).forEach((m) => {
      units += 1000;
      if (!m || typeof m !== "object") return;
      [m.marketKey, m.marketName, m.pick, m.originalPick, m.reason, m.settlementNote, m.modelVersion].forEach((v) => addText(v, 1));
      const f = m.features;
      if (f && typeof f === "object") {
        const keys = Object.keys(f).slice(0, 160);
        units += keys.length * 70;
        keys.forEach((k) => { const v = f[k]; if (typeof v === "string") addText(v, 1); else if (Array.isArray(v)) units += Math.min(v.length, 60) * 12; else if (v && typeof v === "object") units += Math.min(Object.keys(v).length, 120) * 18; });
      }
    });
    return Math.max(1024, Math.ceil(units * 1.7));
  }

function bbALWouLegs(frozen) {
    const mt = /^(TEAM\s*A|TEAM\s*B)\s*&\s*(OVER|UNDER)$/.exec(String(frozen && frozen.pick || "").trim().toUpperCase());
    return mt ? { teamA: /A$/.test(mt[1]), over: mt[2] === "OVER" } : null;
  }

function bbALScoreWinnerTotal(frozen, line, total, teamAMargin) {
    const legs = bbALWouLegs(frozen);
    if (!legs || line == null || !Number.isFinite(total) || !Number.isFinite(teamAMargin)) return null;
    if (Math.abs(total - line) < 1e-9) return "PUSH";
    const won = teamAMargin !== 0 && ((teamAMargin > 0) === legs.teamA) && ((total > line) === legs.over);
    return won ? "WIN" : "LOSS";
  }

function bbALScoreResult(m, actualValue) {
    const side = String(m && m.side || "").toUpperCase();
    const line = bbALNum(m && m.line);
    if (actualValue == null || !Number.isFinite(Number(actualValue))) return null;
    if (side === "OVER" || side === "UNDER") {
      if (line == null) return null;
      if (Math.abs(Number(actualValue) - line) < 1e-9) return "PUSH";
      const overWins = Number(actualValue) > line;
      return ((side === "OVER") === overWins) ? "WIN" : "LOSS";
    }
    if (side === "TEAM_A" || side === "TEAM_B") {
      const mk = String(m.marketKey || "").toLowerCase();
      if (mk === "winner" || mk === "handicap") {
        const judgedMargin = mk === "handicap" ? Number(actualValue) + (line == null ? 0 : line) : Number(actualValue);
        if (Math.abs(judgedMargin) < 1e-9) return "PUSH";
        const aWins = judgedMargin > 0;
        return ((side === "TEAM_A") === aWins) ? "WIN" : "LOSS";
      }
    }
    return null;
  }

function bbALForecastErrorProjectionForMarket(marketKey, frozen) {
    if (!frozen || typeof frozen !== "object") return null;
    const mk = String(marketKey || "").toLowerCase();
    const scope = String(frozen.forecastErrorProjectionScope || "").toUpperCase();
    const forecast = bbALNum(frozen.forecastErrorProjection);
    const otSensitiveScore = new Set(["ft", "team_a", "team_b", "h2", "w_ou"]);
    const otSensitiveMargin = new Set(["winner", "handicap"]);
    if (otSensitiveScore.has(mk) || otSensitiveMargin.has(mk)) {
      if (forecast == null || !["OVERTIME_INCLUDED", "REGULATION_ONLY"].includes(scope)) return null;
      return { value:forecast, scope };
    }
    const periodForecast = forecast != null ? forecast : bbALNum(frozen.projection);
    if (periodForecast == null) return null;
    return { value:periodForecast, scope:scope || "REGULATION_PERIOD" };
  }

function bbALForecastFeatureValue(features, key) {
    const f = features && typeof features === "object" ? features : {};
    const fv = f.featureValues && typeof f.featureValues === "object" ? f.featureValues : {};
    const d = f.diagnostics && typeof f.diagnostics === "object" ? f.diagnostics : {};
    const advanced = d.advancedStats && typeof d.advancedStats === "object" ? d.advancedStats : {};
    const pickNumeric = (values) => {
      for (const v of values) { const n = bbALNum(v); if (n != null) return n; }
      return null;
    };
    if (key === "pace") return pickNumeric([f.pace, fv.pace, d.pace, d.pacePer48, d.expectedPace, d.recentPacePer48]);
    if (key === "net") {
      const direct = pickNumeric([f.net, fv.net, d.net, d.netRating]);
      if (direct != null) return direct;
      const a = pickNumeric([d.netA, advanced.netA]), b = pickNumeric([d.netB, advanced.netB]);
      return a != null && b != null ? (a + b) / 2 : null;
    }
    if (key === "ortg") {
      const direct = pickNumeric([f.ortg, f.offensiveRating, fv.ortg, fv.offensiveRating, d.ortg, d.offensiveRating, advanced.ortg]);
      if (direct != null) return direct;
      const a = pickNumeric([d.ortgA, d.teamAOrtg, advanced.ortgA]), b = pickNumeric([d.ortgB, d.teamBOrtg, advanced.ortgB]);
      return a != null && b != null ? (a + b) / 2 : null;
    }
    if (key === "drtg") {
      const direct = pickNumeric([f.drtg, f.defensiveRating, fv.drtg, fv.defensiveRating, d.drtg, d.defensiveRating, advanced.drtg]);
      if (direct != null) return direct;
      const a = pickNumeric([d.drtgA, d.teamADrtg, advanced.drtgA]), b = pickNumeric([d.drtgB, d.teamBDrtg, advanced.drtgB]);
      return a != null && b != null ? (a + b) / 2 : null;
    }
    return null;
  }

function bbALForecastFeatureCorrelation(rows, key) {
    const pairs = (Array.isArray(rows) ? rows : []).map((r) => ({
      x: bbALForecastFeatureValue(r && r.features, key), y: bbALNum(r && r.error)
    })).filter((p) => p.x != null && p.y != null);
    const n = pairs.length;
    if (n < 8) return { n, correlation: null, status: "INSUFFICIENT_VERIFIED_FEATURE_ROWS" };
    const mx = pairs.reduce((a, p) => a + p.x, 0) / n, my = pairs.reduce((a, p) => a + p.y, 0) / n;
    let cov = 0, vx = 0, vy = 0;
    pairs.forEach((p) => { const dx = p.x - mx, dy = p.y - my; cov += dx * dy; vx += dx * dx; vy += dy * dy; });
    if (!(vx > 0 && vy > 0)) return { n, correlation: null, status: "ZERO_VARIANCE" };
    return { n, correlation: cov / Math.sqrt(vx * vy), status: "DESCRIPTIVE_ONLY_NOT_CAUSAL" };
  }

function bbALForecastErrorStats(rows) {
    const validRows = (Array.isArray(rows) ? rows : []).filter((r) => Number.isFinite(Number(r && r.error)));
    const errors = validRows.map((r) => Number(r.error));
    const n = errors.length;
    if (!n) return { n: 0, bias: null, mae: null, rmse: null, sd: null,
      featureDependence: { pace: { n: 0, correlation: null, status: "NO_ROWS" }, net: { n: 0, correlation: null, status: "NO_ROWS" }, ortg: { n: 0, correlation: null, status: "NO_ROWS" }, drtg: { n: 0, correlation: null, status: "NO_ROWS" } } };
    const bias = errors.reduce((a, b) => a + b, 0) / n;
    const mae = errors.reduce((a, b) => a + Math.abs(b), 0) / n;
    const rmse = Math.sqrt(errors.reduce((a, b) => a + b * b, 0) / n);
    const sd = n >= 2 ? Math.sqrt(errors.reduce((a, b) => a + (b - bias) * (b - bias), 0) / (n - 1)) : null;
    const featureDependence = {
      pace: bbALForecastFeatureCorrelation(validRows, "pace"), net: bbALForecastFeatureCorrelation(validRows, "net"),
      ortg: bbALForecastFeatureCorrelation(validRows, "ortg"), drtg: bbALForecastFeatureCorrelation(validRows, "drtg")
    };
    return { n, bias, mae, rmse, sd, featureDependence };
  }

function bbALForecastErrorDiagnosticsSelfTest() {
    const rows = Array.from({ length: 12 }, (_, i) => ({ error: i * 2 - 11,
      features: { pace: 90 + i, net: i * 0.5, featureValues: { ortg: 100 + i * 2, drtg: 110 - i }, diagnostics: {} } }));
    const stats = bbALForecastErrorStats(rows);
    const ok = stats.n === 12 && stats.featureDependence.pace.n === 12 && stats.featureDependence.pace.correlation > 0.999 &&
      stats.featureDependence.net.correlation > 0.999 && stats.featureDependence.ortg.correlation > 0.999 && stats.featureDependence.drtg.correlation < -0.999;
    const sparse = bbALForecastFeatureCorrelation(rows.slice(0, 5), "pace");
    const netPairMean = bbALForecastFeatureValue({ diagnostics:{ netA:4, netB:8 } }, "net");
    const netPairUsesBothTeams = netPairMean === 6;
    const otScopeOk = bbALForecastErrorProjectionForMarket("ft", { projection:150, forecastErrorProjection:152, forecastErrorProjectionScope:"OVERTIME_INCLUDED" });
    const oldOtScopeRejected = bbALForecastErrorProjectionForMarket("team_a", { projection:75 }) === null;
    const periodScopeFallback = bbALForecastErrorProjectionForMarket("h2", { projection:72 });
    const scopeChecks = !!otScopeOk && otScopeOk.value === 152 && otScopeOk.scope === "OVERTIME_INCLUDED" &&
      oldOtScopeRejected && !!periodScopeFallback && periodScopeFallback.value === 72 && periodScopeFallback.scope === "REGULATION_PERIOD";
    return { ok:ok && netPairUsesBothTeams && scopeChecks, stats, sparse, sparseFailsClosed: sparse.correlation === null && sparse.status === "INSUFFICIENT_VERIFIED_FEATURE_ROWS",
      netPairMean, netPairUsesBothTeams, scopeChecks };
  }

function bbALReturnForOutcome(outcome, odds) {
    const r = String(outcome || "").toUpperCase(), d = Number(odds);
    if (!(Number.isFinite(d) && d > 1.01 && d < 15)) return null;
    return r === "WIN" ? d - 1 : r === "LOSS" ? -1 : r === "PUSH" ? 0 : null;
  }

function bbALScoreEventAtMultiplier(event, multiplier) {
    let sum = 0, selected = 0, win = 0, loss = 0;
    const recs = event.records || [];
    recs.forEach((r) => {
      const m = r.market;
      const base = bbALNum(m.baseThreshold), edge = bbALNum(m.edge), addon = bbALNum(m.thresholdAddon) || 0;
      if (base == null || edge == null) return;
      const threshold = base * multiplier + addon;
      if (Math.abs(edge) + 1e-9 < threshold) return;
      const ret = bbALReturnForOutcome(m.result, m.odds);
      if (ret == null) return;
      selected++;
      sum += ret;
      if (ret > 0) win++; else if (ret < 0) loss++;
    });
    return { score: sum / Math.max(1, selected), selected, win, loss };
  }

function bbALBootCi(diffs, nBoot) {
    if (!Array.isArray(diffs) || !diffs.length) return { mean: 0, low: 0, high: 0 };
    const mean = diffs.reduce((a, b) => a + b, 0) / diffs.length;
    const boots = [];
    let seed = 1234567 + diffs.length * 31;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const count = Math.max(200, Number(nBoot) || 400);
    for (let j = 0; j < count; j++) {
      let s = 0;
      for (let k = 0; k < diffs.length; k++) s += diffs[Math.floor(rnd() * diffs.length)];
      boots.push(s / diffs.length);
    }
    boots.sort((a, b) => a - b);
    return { mean, low: boots[Math.floor(count * 0.025)] ?? mean, high: boots[Math.floor(count * 0.975)] ?? mean };
  }

function bbALEvaluateMultiplier(events, multiplier) {
    const eventScores = events.map((e) => bbALScoreEventAtMultiplier(e, multiplier));
    const active = eventScores.filter((e) => e.selected > 0);
    return {
      utility: eventScores.reduce((s, e) => s + e.score, 0) / Math.max(1, eventScores.length),
      selectedEvents: active.length,
      selectedMarkets: active.reduce((s, e) => s + e.selected, 0),
      hitRate: active.reduce((s, e) => s + e.win, 0) / Math.max(1, active.reduce((s, e) => s + e.win + e.loss, 0)),
      eventScores
    };
  }

function bbALTeamKeys(sample) {
    return [bbALNormalizeName(sample.teamAName), bbALNormalizeName(sample.teamBName)];
  }

function bbALPairKey(sample) {
    const [a, b] = bbALTeamKeys(sample);
    if (!a || !b) return null;
    if (String(sample.marketKey || "") === "winner" || String(sample.marketKey || "") === "handicap") return a + "::" + b;
    return [a, b].sort().join("::");
  }

function bbALClamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

function bbALMean(values) { return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0; }

function bbALFitBias(rows) {
    const residuals = rows.map((r) => Number(r.actualValue) - Number(r.baseProjection)).filter(Number.isFinite);
    const rawGlobal = bbALMean(residuals);
    const model = { version: "bias-1", enabled: false, n: rows.length, trainedAt: bbALNowIso(), globalBias: bbALClamp(rawGlobal * rows.length / (rows.length + 30), -6, 6), leagueBiases: {}, teamEffects: {}, matchupEffects: {}, validation: null };
    const byLeague = new Map();
    rows.forEach((r) => {
      const lk = String(r.league || "unknown");
      if (!byLeague.has(lk)) byLeague.set(lk, []);
      byLeague.get(lk).push(r);
    });
    byLeague.forEach((list, lk) => {
      if (list.length < 8) return;
      const residual = bbALMean(list.map((r) => Number(r.actualValue) - Number(r.baseProjection) - model.globalBias));
      model.leagueBiases[lk] = { value: bbALClamp(residual * list.length / (list.length + 18), -4, 4), n: list.length };
    });
    const teamAgg = new Map();
    rows.forEach((r) => {
      const a = bbALNormalizeName(r.teamAName), b = bbALNormalizeName(r.teamBName);
      const mk = String(r.marketKey || "").toLowerCase();
      const leagueBias = model.leagueBiases[String(r.league || "unknown")]?.value || 0;
      const baseResidual = Number(r.actualValue) - Number(r.baseProjection) - model.globalBias - leagueBias;
      if (!Number.isFinite(baseResidual)) return;
      const add = (name, value) => {
        if (!name) return;
        if (!teamAgg.has(name)) teamAgg.set(name, []);
        teamAgg.get(name).push(value);
      };
      if (BB_AL_TOTAL_MARKETS.has(mk)) { add(a, baseResidual / 2); add(b, baseResidual / 2); }
      else if (BB_AL_TEAM_MARKETS.has(mk)) {
        const isA = mk.endsWith("team_a") || mk === "team_a";
        add(isA ? a : b, baseResidual);
      } else if (mk === "winner" || mk === "handicap") { add(a, baseResidual / 2); add(b, -baseResidual / 2); }
    });
    teamAgg.forEach((list, name) => {
      if (list.length < 6) return;
      const mean = bbALMean(list);
      model.teamEffects[name] = { value: bbALClamp(mean * list.length / (list.length + 18), -3, 3), n: list.length };
    });
    const pairAgg = new Map();
    rows.forEach((r) => {
      const pair = bbALPairKey(r);
      if (!pair) return;
      const mk = String(r.marketKey || "").toLowerCase();
      const [a, b] = bbALTeamKeys(r);
      const lb = model.leagueBiases[String(r.league || "unknown")]?.value || 0;
      let predicted = model.globalBias + lb;
      if (BB_AL_TOTAL_MARKETS.has(mk)) predicted += (model.teamEffects[a]?.value || 0) + (model.teamEffects[b]?.value || 0);
      else if (BB_AL_TEAM_MARKETS.has(mk)) predicted += model.teamEffects[mk.endsWith("team_a") || mk === "team_a" ? a : b]?.value || 0;
      else if (mk === "winner" || mk === "handicap") predicted += (model.teamEffects[a]?.value || 0) - (model.teamEffects[b]?.value || 0);
      const remainder = Number(r.actualValue) - Number(r.baseProjection) - predicted;
      if (!Number.isFinite(remainder)) return;
      if (!pairAgg.has(pair)) pairAgg.set(pair, []);
      pairAgg.get(pair).push(remainder);
    });
    pairAgg.forEach((list, pair) => {
      if (list.length < 4) return;
      model.matchupEffects[pair] = { value: bbALClamp(bbALMean(list) * list.length / (list.length + 8), -3, 3), n: list.length };
    });
    return model;
  }

function bbALBuildPickForEdge(p, edge, roleA) {
    const mk = String(p && p.marketKey || "").toLowerCase();
    if (mk === "winner") {
      if (roleA === "home") return edge >= 0 ? "HOME" : "AWAY";
      if (roleA === "away") return edge >= 0 ? "AWAY" : "HOME";
      return edge >= 0 ? "TEAM A" : "TEAM B";
    }
    if (mk === "handicap") {
      const line = bbALNum(p && (p.displayLineUsed != null ? p.displayLineUsed : p.line));
      if (line == null) return edge >= 0 ? "TEAM A" : "TEAM B";
      return edge >= 0
        ? "TEAM A " + (line > 0 ? "+" : "") + line
        : "TEAM B " + (line > 0 ? "-" : "+") + Math.abs(line);
    }
    return edge >= 0 ? "OVER" : "UNDER";
  }

function bbALWilson(wins, n, z) {
    if (!n) return { low: 0, high: 1 };
    const zz = z || 1.96, p = wins / n, den = 1 + zz * zz / n;
    const mid = (p + zz * zz / (2 * n)) / den;
    const half = zz * Math.sqrt((p * (1 - p) / n) + (zz * zz / (4 * n * n))) / den;
    return { low: Math.max(0, mid - half), high: Math.min(1, mid + half) };
  }

function bbALMarginReturn(row, price) {
    const result = String(row.result || "").toUpperCase();
    const d = Number(price);
    if (!(Number.isFinite(d) && d > 1.01 && d < 15)) return null;
    return result === "WIN" ? d - 1 : result === "LOSS" ? -1 : result === "PUSH" ? 0 : null;
  }

function bbALMarginEventIdentity(batch) {
    if (!batch) return null;
    if (batch.eventIdVerified !== true || batch.eventIdentityVerified !== true || batch.eventDateVerified !== true || !batch.eventId) return null;
    if (/^manual-/i.test(String(batch.eventId))) return null;
    const kickoff = Number(batch.eventDateMs), captured = Number(batch.capturedAtMs);
    if (!Number.isFinite(kickoff) || kickoff <= 0 || !Number.isFinite(captured) || captured <= 0 || captured >= kickoff) return null;
    if (batch.homeAwayReversedWarning) return null;
    const teamA = String(batch.teamAName || "").trim(), teamB = String(batch.teamBName || "").trim();
    const nA = bbALNormalizeName(teamA), nB = bbALNormalizeName(teamB);
    if (!teamA || !teamB || !nA || !nB || nA === nB) return null;
    return [bbALNormalizeName(batch.league || "unknown"), String(batch.eventId), Math.floor(kickoff / 60000), nA, nB].join("|");
  }

function bbALMarginBootstrap(rows, seedText) {
    const validRows = (rows || []).filter((r) => Number.isFinite(Number(r.odds)) && Number(r.odds) > 1.01 && Number(r.odds) < 15 && ["WIN", "LOSS", "PUSH"].includes(String(r.result || "").toUpperCase()));
    const n = validRows.length;
    if (!n) return { lower95: -1, pValue: 1, draws: 0 };
    const returns = validRows.map((r) => bbALMarginReturn(r, r.odds)).filter(Number.isFinite);
    if (!returns.length) return { lower95: -1, pValue: 1, draws: 0 };
    const observed = returns.reduce((a, b) => a + b, 0) / returns.length;
    if (!(observed > 0)) return { lower95: observed, pValue: 1, draws: 0 };
    let seed = 2166136261;
    const txt = String(seedText || "margin");
    for (let i = 0; i < txt.length; i++) { seed ^= txt.charCodeAt(i); seed = Math.imul(seed, 16777619); }
    const rand = () => { seed += 0x6D2B79F5; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const B = 2500, means = new Array(B), centered = returns.map((v) => v - observed);
    let nullAtOrAbove = 0;
    for (let b = 0; b < B; b++) {
      let rawSum = 0, nullSum = 0;
      for (let j = 0; j < returns.length; j++) {
        const ix = Math.floor(rand() * returns.length);
        rawSum += returns[ix]; nullSum += centered[ix];
      }
      means[b] = rawSum / returns.length;
      if (nullSum / returns.length >= observed - 1e-12) nullAtOrAbove++;
    }
    means.sort((a, b) => a - b);
    return { lower95: means[Math.max(0, Math.floor(0.05 * (B - 1)))], pValue: (nullAtOrAbove + 1) / (B + 1), draws: B };
  }

function bbALBinomialUpper(wins, n, p0) {
    if (!n || wins <= 0) return 1;
    if (wins > n) return 0;
    const p = Math.max(0.000001, Math.min(0.999999, Number(p0) || 0.5));
    let logP = 0;
    for (let i = 1; i <= wins; i++) logP += Math.log((n - wins + i) / i);
    logP += wins * Math.log(p) + (n - wins) * Math.log(1 - p);
    let term = Math.exp(logP), sum = term;
    for (let k = wins; k < n; k++) {
      term *= ((n - k) / (k + 1)) * (p / (1 - p));
      sum += term;
      if (term < 1e-16 && k > wins + 20) break;
    }
    return Math.max(0, Math.min(1, sum));
  }

function bbALMarginForwardRollback(rules) {
    const nowRules = rules || {}, events = new Map();
    g_bbAL.batches.forEach((b) => (b.markets || []).forEach((m) => {
      const ruleKey = m.marginConsistencyOverrideRule;
      if (!ruleKey || !m.settledAt || m.actualValue == null) return;
      const rule = nowRules[ruleKey]; if (!rule || !rule.active || Number(b.eventDateMs || 0) < Number(rule.activatedAtMs || 0)) return;
      const result = String(m.result || "").toUpperCase(); if (!['WIN', 'LOSS'].includes(result)) return;
      if (!events.has(ruleKey)) events.set(ruleKey, new Map());
      events.get(ruleKey).set(String(b.eventKey) + "|" + m.marketKey, { result, odds: m.odds });
    }));
    events.forEach((map, key) => {
      const rule = nowRules[key]; if (!rule || !rule.active || map.size < 20) return;
      const rows = Array.from(map.values());
      const pricedRows = rows.filter(r => Number.isFinite(Number(r.odds)) && Number(r.odds) > 1.01 && Number(r.odds) < 15);
      if (pricedRows.length < 20 || pricedRows.length / rows.length < 0.90) return;
      const wins = pricedRows.filter(r => r.result === "WIN").length, losses = pricedRows.filter(r => r.result === "LOSS").length;
      const decided = wins + losses, ci = bbALWilson(wins, decided);
      const units = pricedRows.reduce((s, r) => s + (bbALMarginReturn(r, r.odds) || 0), 0), roi = units / pricedRows.length;
      const forwardBreakEven = decided ? pricedRows.filter(r => r.result === "WIN" || r.result === "LOSS").reduce((sum,r)=>sum+1/Number(r.odds),0)/decided : null;
      rule.forward = { n: pricedRows.length, rawN: rows.length, wins, winRate: decided ? wins / decided : 0, wilsonHigh: ci.high, forwardBreakEven, roi, checkedAt: bbALNowIso() };
      if (decided >= 20 && ((forwardBreakEven != null && ci.high < forwardBreakEven) || (pricedRows.length >= 40 && roi < -0.05))) {
        rule.active = false; rule.status = "ROLLED_BACK"; rule.deactivatedAt = bbALNowIso();
        rule.reason = "Forward canary degraded below the validated break-even guard; margin override automatically withdrawn.";
      }
    });
  }

const BBO = { PRICE: 1.85, PRIOR_K: 12, HALF_LIFE_DAYS: 75, DOWN_MIN_N: 20, DOWN_P: 0.90, UP_MIN_N: 40, UP_P: 0.97, FDR_Q: 0.05, MIN_CELL: 8, MAX_ROWS: 40 };

function bboCdf(z) { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }

function bboEstimate(prev, tg, mode) {
    const hl = BBO.HALF_LIFE_DAYS * 864e5, K = BBO.PRIOR_K, lv = { g: [0, 0], f: [0, 0], gr: [0, 0], l: [0, 0], c: [0, 0] };
    let cn = 0, cw = 0;
    prev.forEach((r) => {
      if (r.t >= tg.t || (mode === "band" && !r.band) || (mode === "play" && !r.play)) return;
      const w = Math.pow(0.5, Math.max(0, tg.t - r.t) / hl), x = r.win ? w : 0, add = (a) => { a[0] += x; a[1] += w; };
      add(lv.g);
      if (r.fam !== tg.fam) return; add(lv.f);
      if (r.grp !== tg.grp) return; add(lv.gr);
      if (r.league !== tg.league) return; add(lv.l);
      if (r.mk !== tg.mk) return; add(lv.c); cn++; if (r.win) cw++;
    });
    let p = lv.g[1] ? lv.g[0] / lv.g[1] : 0.5;
    ["f", "gr", "l", "c"].forEach((k) => { p = (lv[k][0] + K * p) / (lv[k][1] + K); });
    const sd = Math.sqrt(p * (1 - p) / (lv.c[1] + K + 1)), be = 1 / BBO.PRICE;
    return { p, ne: lv.c[1], n: cn, w: cw, sd, pGood: 1 - bboCdf((be - p) / sd), pBad: bboCdf((be - p) / sd), evLo: (p - 0.84 * sd) * BBO.PRICE - 1 };
  }

function bboSnapshotEstimator(rows, targetTime, mode) {
    const maps = { g: new Map(), f: new Map(), gr: new Map(), l: new Map(), c: new Map() };
    const key = (parts) => JSON.stringify(parts);
    const add = (map, k, r, w) => {
      let a = map.get(k);
      if (!a) { a = [0, 0, 0, 0]; map.set(k, a); }
      if (r.win) { a[0] += w; a[3]++; }
      a[1] += w; a[2]++;
    };
    const hl = BBO.HALF_LIFE_DAYS * 864e5;
    (Array.isArray(rows) ? rows : []).forEach((r) => {
      if (!(Number(r.t) < targetTime) || (mode === "band" && !r.band) || (mode === "play" && !r.play)) return;
      const w = Math.pow(0.5, Math.max(0, targetTime - Number(r.t)) / hl);
      add(maps.g, "*", r, w);
      add(maps.f, key([r.fam]), r, w);
      add(maps.gr, key([r.fam, r.grp]), r, w);
      add(maps.l, key([r.fam, r.grp, r.league]), r, w);
      add(maps.c, key([r.fam, r.grp, r.league, r.mk]), r, w);
    });
    const zero = [0, 0, 0, 0], be = 1 / BBO.PRICE, K = BBO.PRIOR_K;
    return function (tg) {
      const get = (map, k) => map.get(k) || zero;
      const lv = {
        g: get(maps.g, "*"),
        f: get(maps.f, key([tg.fam])),
        gr: get(maps.gr, key([tg.fam, tg.grp])),
        l: get(maps.l, key([tg.fam, tg.grp, tg.league])),
        c: get(maps.c, key([tg.fam, tg.grp, tg.league, tg.mk]))};
      let p = lv.g[1] ? lv.g[0] / lv.g[1] : 0.5;
      ["f", "gr", "l", "c"].forEach((k) => { p = (lv[k][0] + K * p) / (lv[k][1] + K); });
      const sd = Math.sqrt(p * (1 - p) / (lv.c[1] + K + 1));
      return { p, ne: lv.c[1], n: lv.c[2], w: lv.c[3], sd,
        pGood: 1 - bboCdf((be - p) / sd), pBad: bboCdf((be - p) / sd),
        evLo: (p - 0.84 * sd) * BBO.PRICE - 1 };
    };
  }

function bboVerdict(e, isPlay) {
    if (isPlay && e.ne >= BBO.DOWN_MIN_N && e.pBad >= BBO.DOWN_P) return "DOWNGRADE";
    if (!isPlay && e.ne >= BBO.UP_MIN_N && e.pGood >= BBO.UP_P && e.evLo > 0) return "PROMOTE";
    return isPlay ? "KEEP" : "STAY_OUT";
  }

function bboBacktest(rows) {
    const o = { base: { n: 0, w: 0 }, shadow: { n: 0, w: 0 }, down: { n: 0, w: 0 }, up: { n: 0, w: 0 } };
    if (!Array.isArray(rows) || !rows.length) return o;
    const hl = BBO.HALF_LIFE_DAYS * 864e5, K = BBO.PRIOR_K, maps = {
      g: new Map(), f: new Map(), gr: new Map(), l: new Map(), c: new Map()};
    const key = (parts) => JSON.stringify(parts);
    const sorted = rows.every((r, i) => Number.isFinite(Number(r.t)) && (i === 0 || Number(rows[i - 1].t) <= Number(r.t)));
    if (!sorted) {
      const prev = [];
      rows.forEach((r) => {
        const v = bboVerdict(bboEstimate(prev, r), r.play), hit = r.win ? 1 : 0;
        if (r.play) { o.base.n++; o.base.w += hit; }
        if (v === "DOWNGRADE") { o.down.n++; o.down.w += hit; } else if (r.play) { o.shadow.n++; o.shadow.w += hit; }
        if (v === "PROMOTE") { o.up.n++; o.up.w += hit; o.shadow.n++; o.shadow.w += hit; }
        prev.push(r);
      });
      return o;
    }
    const touch = (map, k, t) => {
      let a = map.get(k);
      if (!a) { a = { s: 0, z: 0, n: 0, wins: 0, t }; map.set(k, a); return a; }
      if (t > a.t) {
        const decay = Math.pow(0.5, (t - a.t) / hl);
        a.s *= decay; a.z *= decay; a.t = t;
      }
      return a;
    };
    const add = (map, k, r, t) => {
      const a = touch(map, k, t); a.z += 1; if (r.win) { a.s += 1; a.wins++; } a.n++;
    };
    const stat = (a) => [a.s, a.z, a.n, a.wins];
    let i = 0;
    while (i < rows.length) {
      const t = Number(rows[i].t); let j = i + 1;
      while (j < rows.length && Number(rows[j].t) === t) j++;
      for (let q = i; q < j; q++) {
        const r = rows[q], fam = r.fam, grp = r.grp, league = r.league, mk = r.mk;
        const lv = {
          g: stat(touch(maps.g, "*", t)),
          f: stat(touch(maps.f, key([fam]), t)),
          gr: stat(touch(maps.gr, key([fam, grp]), t)),
          l: stat(touch(maps.l, key([fam, grp, league]), t)),
          c: stat(touch(maps.c, key([fam, grp, league, mk]), t))};
        let p = lv.g[1] ? lv.g[0] / lv.g[1] : 0.5;
        ["f", "gr", "l", "c"].forEach((k) => { p = (lv[k][0] + K * p) / (lv[k][1] + K); });
        const sd = Math.sqrt(p * (1 - p) / (lv.c[1] + K + 1)), be = 1 / BBO.PRICE;
        const e = { p, ne: lv.c[1], n: lv.c[2], w: lv.c[3], sd,
          pGood: 1 - bboCdf((be - p) / sd), pBad: bboCdf((be - p) / sd),
          evLo: (p - 0.84 * sd) * BBO.PRICE - 1 };
        const v = bboVerdict(e, r.play), hit = r.win ? 1 : 0;
        if (r.play) { o.base.n++; o.base.w += hit; }
        if (v === "DOWNGRADE") { o.down.n++; o.down.w += hit; } else if (r.play) { o.shadow.n++; o.shadow.w += hit; }
        if (v === "PROMOTE") { o.up.n++; o.up.w += hit; o.shadow.n++; o.shadow.w += hit; }
      }
      for (let q = i; q < j; q++) {
        const r = rows[q], fam = r.fam, grp = r.grp, league = r.league, mk = r.mk;
        add(maps.g, "*", r, t);
        add(maps.f, key([fam]), r, t);
        add(maps.gr, key([fam, grp]), r, t);
        add(maps.l, key([fam, grp, league]), r, t);
        add(maps.c, key([fam, grp, league, mk]), r, t);
      }
      i = j;
    }
    return o;
  }

function bboCells(rows) {
    const m = new Map();
    rows.forEach((r) => { const k = r.league + "|" + r.mk, c = m.get(k) || { league: r.league, mk: r.mk, fam: r.fam, grp: r.grp, n: 0, w: 0 }; c.n++; if (r.win) c.w++; m.set(k, c); });
    return Array.from(m.values());
  }

function bboBinomP(w, n, p) {
    const lf = [0]; for (let i = 1; i <= n; i++) lf[i] = lf[i - 1] + Math.log(i);
    let s = 0; for (let k = w; k <= n; k++) s += Math.exp(lf[n] - lf[k] - lf[n - k] + k * Math.log(p) + (n - k) * Math.log(1 - p));
    return Math.min(1, s);
  }

function bboFdr(cells) {
    const ps = cells.filter((c) => c.n >= BBO.MIN_CELL).map((c) => bboBinomP(c.w, c.n, 1 / BBO.PRICE)).sort((a, b) => a - b);
    let pass = 0; ps.forEach((p, i) => { if (p <= BBO.FDR_Q * (i + 1) / ps.length) pass = i + 1; });
    return { tested: ps.length, pass };
  }

function bboNull(rows, reps) {
    let seed = 20261101; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const byF = {}; rows.forEach((r, i) => { (byF[r.fam] = byF[r.fam] || []).push(i); });
    let tot = 0;
    for (let i = 0; i < reps; i++) {
      const wins = rows.map((r) => r.win);
      Object.keys(byF).forEach((f) => {
        const ix = byF[f], v = ix.map((j) => wins[j]);
        for (let j = v.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)), t = v[j]; v[j] = v[k]; v[k] = t; }
        ix.forEach((j, q) => { wins[j] = v[q]; });
      });
      tot += bboFdr(bboCells(rows.map((r, j) => Object.assign({}, r, { win: wins[j] })))).pass;
    }
    return reps ? tot / reps : 0;
  }

function bboFitK(rs) { let sxy = 0, sxx = 0; rs.forEach((r) => { sxy += r.dx * r.dy; sxx += r.dx * r.dx; }); return sxx ? sxy / (sxx + 5 * sxx / rs.length) : 0; }

function bboT(d) { const m = d.reduce((a, b) => a + b, 0) / d.length, v = d.reduce((a, b) => a + (b - m) * (b - m), 0) / Math.max(1, d.length - 1); return v > 0 ? m / Math.sqrt(v / d.length) : 0; }

function bboCalTest(rs) {
    if (rs.length < 40) return null;
    const cut = Math.floor(rs.length * 0.7), k = bboFitK(rs.slice(0, cut)), d1 = [], d2 = [];
    rs.slice(cut).forEach((r) => { const ec = Math.abs(r.dy - k * r.dx); d1.push(Math.abs(r.dy) - ec); d2.push(Math.abs(r.dy - r.dx) - ec); });
    return { k: Math.max(0, Math.min(1, bboFitK(rs))), n: rs.length, tLine: bboT(d1), tProj: bboT(d2) };
  }

function bbBrWilson(w, n, z) { if (!n) return [0, 1]; const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - s) / d, (c + s) / d]; }
return { BB_AL_HARDCODED_DEFAULTS: BB_AL_HARDCODED_DEFAULTS, BB_AL_SCHEMA_VERSION: BB_AL_SCHEMA_VERSION, BB_AL_TOTAL_MARKETS: BB_AL_TOTAL_MARKETS, BB_AL_TEAM_MARKETS: BB_AL_TEAM_MARKETS, g_bbAL: g_bbAL, bbALNowIso: bbALNowIso, bbALNum: bbALNum, bbALNormalizeName: bbALNormalizeName, bbALEstimateBatchBytes: bbALEstimateBatchBytes, bbALWouLegs: bbALWouLegs, bbALScoreWinnerTotal: bbALScoreWinnerTotal, bbALScoreResult: bbALScoreResult, bbALForecastErrorProjectionForMarket: bbALForecastErrorProjectionForMarket, bbALForecastFeatureValue: bbALForecastFeatureValue, bbALForecastFeatureCorrelation: bbALForecastFeatureCorrelation, bbALForecastErrorStats: bbALForecastErrorStats, bbALForecastErrorDiagnosticsSelfTest: bbALForecastErrorDiagnosticsSelfTest, bbALReturnForOutcome: bbALReturnForOutcome, bbALScoreEventAtMultiplier: bbALScoreEventAtMultiplier, bbALBootCi: bbALBootCi, bbALEvaluateMultiplier: bbALEvaluateMultiplier, bbALTeamKeys: bbALTeamKeys, bbALPairKey: bbALPairKey, bbALClamp: bbALClamp, bbALMean: bbALMean, bbALFitBias: bbALFitBias, bbALBuildPickForEdge: bbALBuildPickForEdge, bbALWilson: bbALWilson, bbALMarginReturn: bbALMarginReturn, bbALMarginEventIdentity: bbALMarginEventIdentity, bbALMarginBootstrap: bbALMarginBootstrap, bbALBinomialUpper: bbALBinomialUpper, bbALMarginForwardRollback: bbALMarginForwardRollback, BBO: BBO, bboCdf: bboCdf, bboEstimate: bboEstimate, bboSnapshotEstimator: bboSnapshotEstimator, bboVerdict: bboVerdict, bboBacktest: bboBacktest, bboCells: bboCells, bboBinomP: bboBinomP, bboFdr: bboFdr, bboNull: bboNull, bboFitK: bboFitK, bboT: bboT, bboCalTest: bboCalTest, bbBrWilson: bbBrWilson };
})();

BBCALC.m18 = (function () { "use strict";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const fin = (v) => v != null && v !== "" && Number.isFinite(Number(v));

const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

function sdOf(a) { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1)); }

function erf(x) { const s = x < 0 ? -1 : 1; x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; }

const normCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));

function lgamma(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (let j = 0; j < 6; j++) s += c[j] / ++y; return -t + Math.log(2.5066282746310005 * s / x); }

function betacf(x, a, b) { const MAXIT = 200, EPS = 3e-9, FPMIN = 1e-30; let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; let h = d; for (let m = 1; m <= MAXIT; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c; aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break; } return h; }

function betaCdf(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(x, a, b) / a : 1 - bt * betacf(1 - x, b, a) / b; }

function bootCI(diffs, nBoot) { if (!diffs.length) return { mean: 0, low: 0, high: 0, n: 0 }; const m = mean(diffs); let seed = 987654 + diffs.length * 17; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; const B = nBoot || 600, out = []; for (let j = 0; j < B; j++) { let s = 0; for (let k = 0; k < diffs.length; k++) s += diffs[Math.floor(rnd() * diffs.length)]; out.push(s / diffs.length); } out.sort((a, b) => a - b); return { mean: m, low: out[Math.floor(B * 0.025)], high: out[Math.floor(B * 0.975)], n: diffs.length }; }

function wilson(w, n, z) { if (!n) return [0, 1]; const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - s) / d, (c + s) / d]; }

function gradeSide(side, line, actual) { if (!fin(line) || !fin(actual)) return null; const L = Number(line), A = Number(actual); if (Math.abs(A - L) < 1e-9) return "PUSH"; const over = A > L; return ((side === "OVER") === over) ? "WIN" : "LOSS"; }

const histValidScore = (v) => v != null && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 200 && Math.abs(Number(v) - Math.round(Number(v))) < 1e-6;

const histValidTotal = (v) => v != null && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 400 && Math.abs(Number(v) - Math.round(Number(v))) < 1e-6;

const histValidMargin = (v) => v != null && Number.isFinite(Number(v)) && Math.abs(Number(v)) <= 200 && Math.abs(Number(v) - Math.round(Number(v))) < 1e-6;

function histFixtureMeta(b) { return b && b.fixtureMeta && typeof b.fixtureMeta === "object" ? b.fixtureMeta : {}; }

function histCompetition(b) {
    const f = histFixtureMeta(b), c = f.competition || f.comp || f.tournament || f.uniqueTournament || {};
    return { id: f.competitionId || f.competitionID || f.competition_id || f.tournamentId || f.uniqueTournamentId || c.id || c.uid || c.competitionId || (b && (b.competitionId || b.competitionID || b.competition_id || b.tournamentId)) || null,
      name: f.competitionName || f.tournamentName || c.name || f.leagueName || (b && (b.competitionName || b.tournamentName)) || null,
      seasonId: f.seasonId || f.seasonCode || (f.season && (f.season.id || f.season.code)) || (b && (b.seasonId || b.seasonCode)) || null };
  }

function latestPerEventMarket(rows) {
    const by = new Map();
    (Array.isArray(rows) ? rows : []).forEach((r) => {
      if (!r || !r.b || !r.m) return;
      const eventKey = String(r.b.eventKey || "").trim();
      const marketKey = String(r.m.marketKey || "").trim().toLowerCase();
      if (!eventKey || !marketKey) return;
      const competitionId = String(histCompetition(r.b).id || "").trim();
      const k = competitionId + "|" + eventKey + "|" + marketKey;
      const prev = by.get(k), cap = Number(r.b.capturedAtMs) || 0;
      if (!prev || cap > (Number(prev.b.capturedAtMs) || 0)) by.set(k, r);
    });
    return Array.from(by.values());
  }

const pOverFrom = (mem, line) => 1 - normCdf((Number(line) - mem.mean) / mem.sd);

function coreProj(s, wOff, hCap, rho, windowMode, marketKey) {
    const wavg = (a, n) => { const v = (Array.isArray(a) ? a.slice(0, n) : []).filter(Number.isFinite); return v.length ? v.reduce((x,y)=>x+y,0)/v.length : NaN; };
    const avgWindow = (a) => wavg(Array.isArray(a) ? a.slice(0, 5) : [], 5);
    const aS = avgWindow(s.aS), aA = avgWindow(s.aA), bS = avgWindow(s.bS), bA = avgWindow(s.bA);
    if (![aS,aA,bS,bA].every(Number.isFinite)) return NaN;
    let A = wOff * aS + (1 - wOff) * bA, B = wOff * bS + (1 - wOff) * aA;
    const hn = Math.min((s.aH || []).length, (s.bH || []).length);
    if (hn >= 3) { const hs = hCap * (hn >= 5 ? 1 : hn === 4 ? 27 / 35 : 20 / 35); A = (1 - hs) * A + hs * mean(s.aH.slice(0, Math.min(5, hn))); B = (1 - hs) * B + hs * mean(s.bH.slice(0, Math.min(5, hn))); }
    const mk = String(marketKey || "ft").toLowerCase();
    if (/_team_a$/.test(mk) || mk === "team_a") return A;
    if (/_team_b$/.test(mk) || mk === "team_b") return B;
    if (mk === "winner" || mk === "handicap") return A - B;
    return A + B;
  }

function eceOf(list) { const bins = {}; list.forEach((x) => { const k = Math.min(4, Math.floor((x.p - 0.5) * 10)); (bins[k] = bins[k] || []).push(x); }); let e = 0; Object.values(bins).forEach((l) => { e += l.length / list.length * Math.abs(mean(l.map((x) => x.p)) - mean(l.map((x) => x.w))); }); return e; }

function logLoss(list, f) { let s = 0; list.forEach((x) => { const q = clamp(f(x.p), 0.02, 0.98); s -= x.w ? Math.log(q) : Math.log(1 - q); }); return s / Math.max(1, list.length); }

function calibRows(all) {
    const eligible = (Array.isArray(all) ? all : []).filter(({ b, m }) => {
      if (!b || !m || String(m.decision).toUpperCase() !== "PLAY" || !/^(WIN|LOSS)$/i.test(String(m.result || ""))) return false;
      if (!fin(b.eventDateMs) || !fin(b.capturedAtMs) || !(Number(b.capturedAtMs) < Number(b.eventDateMs))) return false;
      if (!b.eventDateVerified || !b.eventIdVerified || b.eventIdentityVerified !== true || b.homeAwayReversedWarning) return false;
      if (!b.eventId || !b.eventKey || !histCompetition(b).id) return false;
      if (!(fin(m.winProbabilityRaw) || fin(m.winProbability))) return false;
      return true;
    });
    return latestPerEventMarket(eligible).map(({ b, m }) => {
      const raw = fin(m.winProbabilityRaw) ? Number(m.winProbabilityRaw) : Number(m.winProbability);
      const push = fin(m.pushProbability) ? Number(m.pushProbability) : 0;
      let p = raw > 1 ? raw / 100 : raw;
      if (push > 0 && push < 0.5) p = p / (1 - push);
      const settledMs = Date.parse(String(m.settledAt || ""));
      return { p: clamp(p, 0.02, 0.98), w: /^WIN$/i.test(m.result) ? 1 : 0, t: Number(b.eventDateMs), settledMs: Number.isFinite(settledMs) ? settledMs : NaN, eventKey: String(b.eventKey), marketKey: String(m.marketKey || "") };
    }).sort((x, y) => x.t - y.t);
  }

function changepoints(rows) {
    const out = {}, by = {}; rows.forEach((r) => { (by[r.mk] = by[r.mk] || []).push(r); });
    Object.keys(by).forEach((mk) => { const a = by[mk].map((r) => ({ t: r.t, e: r.actual - r.p0 })); const n = a.length; if (n < 40) return; const pre = [0], sq = [0]; a.forEach((x) => { pre.push(pre[pre.length - 1] + x.e); sq.push(sq[sq.length - 1] + x.e * x.e); });
      let best = null; for (let k = 15; k <= n - 15; k++) { const n1 = k, n2 = n - k, m1 = pre[k] / n1, m2 = (pre[n] - pre[k]) / n2, v1 = sq[k] / n1 - m1 * m1, v2 = (sq[n] - sq[k]) / n2 - m2 * m2, se = Math.sqrt(Math.max(1e-9, v1 / n1 + v2 / n2)), t = (m2 - m1) / se; if (!best || Math.abs(t) > Math.abs(best.t)) best = { k, t, d: m2 - m1 }; }
      if (best && Math.abs(best.t) >= 3.5) out[mk] = { at: a[best.k].t, shift: +best.d.toFixed(2), t: +best.t.toFixed(1), n }; });
    return out;
  }
return { clamp: clamp, fin: fin, mean: mean, sdOf: sdOf, erf: erf, normCdf: normCdf, lgamma: lgamma, betacf: betacf, betaCdf: betaCdf, bootCI: bootCI, wilson: wilson, gradeSide: gradeSide, histValidScore: histValidScore, histValidTotal: histValidTotal, histValidMargin: histValidMargin, histFixtureMeta: histFixtureMeta, histCompetition: histCompetition, latestPerEventMarket: latestPerEventMarket, pOverFrom: pOverFrom, coreProj: coreProj, eceOf: eceOf, logLoss: logLoss, calibRows: calibRows, changepoints: changepoints };
})();

BBCALC.m20 = (function () { "use strict";
function wilsonLow(w,n){if(!n)return 0;const z=1.96,p=w/n,d=1+z*z/n,c=p+z*z/(2*n),s=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return (c-s)/d;}

function deterministicCI(diffs, rounds){if(!diffs.length)return {mean:0,low:0,high:0,n:0};const mean=diffs.reduce((a,b)=>a+b,0)/diffs.length;let seed=0x5f3759df+diffs.length*7919;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};const n=rounds||1000,vals=[];for(let k=0;k<n;k++){let sum=0;for(let j=0;j<diffs.length;j++)sum+=diffs[Math.floor(rnd()*diffs.length)];vals.push(sum/diffs.length);}vals.sort((a,b)=>a-b);return {mean,low:vals[Math.floor(n*.025)],high:vals[Math.floor(n*.975)],n:diffs.length};}

function eventUtility(r, mult){const edge=Math.abs(r.edge),thr=r.threshold*mult,selected=edge+1e-9>=thr;if(!selected)return {selected:false,u:0};const result=String(r.result).toUpperCase();if(!(Number.isFinite(r.odds)&&r.odds>1.01&&r.odds<15))return {selected:false,u:0,excludedOdds:true};return {selected:true,u:result==="WIN"?r.odds-1:result==="LOSS"?-1:0};}

function score(rows,mult){let u=0,n=0,w=0,l=0,p=0;const eventD=[];rows.forEach(r=>{const x=eventUtility(r,mult);if(!x.selected){eventD.push(0);return;}u+=x.u;n++;if(r.result==="WIN")w++;else if(r.result==="LOSS")l++;else p++;eventD.push(x.u);});return {units:u,selected:n,wins:w,losses:l,pushes:p,winRate:(w+l)?w/(w+l):null,eventUtility:eventD};}

function benjaminiHochberg(items){const xs=items.slice().sort((a,b)=>a.p-b.p),m=xs.length;let q=1;for(let i=m-1;i>=0;i--){q=Math.min(q,xs[i].p*m/(i+1));xs[i].q=Math.min(1,q);}return items;}

function pApprox(ci){if(!ci||!ci.n||ci.low<=0)return 1;const z=ci.mean/(Math.max(1e-9,(ci.high-ci.low)/3.92));return Math.max(0.0001,Math.min(1,Math.exp(-0.717*z-0.416*z*z)));}
return { wilsonLow: wilsonLow, deterministicCI: deterministicCI, eventUtility: eventUtility, score: score, benjaminiHochberg: benjaminiHochberg, pApprox: pApprox };
})();

BBCALC.m22 = (function () { "use strict";
var CFG = {
    z: 1.645, defaultBE: 0.5238,
    lm: { min: 20, recent: 20, recentMax: 0.35 },
    gm: { min: 40, recent: 30, recentMax: 0.37 },
    resumeMin: 20, resumeFloor: 0.55, resumeMargin: 0.02, cooldownDays: 28
  };

function pct(x, d) { return x == null || !isFinite(x) ? "—" : (x * 100).toFixed(d == null ? 1 : d) + "%"; }

function wilson(w, n, z) {
    if (!n) return { lo: 0, hi: 1 };
    var p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
    return { lo: (c - s) / d, hi: (c + s) / d };
  }

function tally(rows) {
    var t = { n: rows.length, w: 0, l: 0, p: 0, priced: 0, units: 0, oddsSum: 0, pSum: 0, pN: 0 };
    rows.forEach(function (r) {
      if (r.result === "WIN") t.w++; else if (r.result === "LOSS") t.l++; else t.p++;
      if (r.odds != null) { t.priced++; t.oddsSum += r.odds; t.units += r.result === "WIN" ? r.odds - 1 : r.result === "LOSS" ? -1 : 0; }
      if (r.p != null && r.result !== "PUSH") { t.pSum += r.p; t.pN++; }
    });
    t.dec = t.w + t.l;
    t.wr = t.dec ? t.w / t.dec : null;
    t.avgOdds = t.priced ? t.oddsSum / t.priced : null;
    t.roi = t.priced ? t.units / t.priced : null;
    t.be = t.avgOdds ? 1 / t.avgOdds : null;
    t.coverage = t.n ? t.priced / t.n : 0;
    t.avgP = t.pN ? t.pSum / t.pN : null;
    return t;
  }

function breakEven(rows) {
    var t = tally(rows);
    var be = t.coverage >= 0.6 && t.be ? t.be : CFG.defaultBE;
    return Math.min(0.62, Math.max(0.5, be));
  }

function beFrom(nRows, priced, oddsSum) {
    var be = nRows && priced / nRows >= 0.6 && priced ? priced / oddsSum : CFG.defaultBE;
    return Math.min(0.62, Math.max(0.5, be));
  }

function triggerFromState(st, cfg) {
    var n = st.wDec.length; if (n < cfg.min) return "";
    var w = st.wW, be = beFrom(st.win.length, st.wPriced, st.wOdds), ci = wilson(w, n, CFG.z);
    if (ci.hi < be) return "won " + w + " of " + n + " (" + pct(w / n, 0) + "), statistically below break-even (" + pct(be, 0) + ")";
    if (n >= cfg.recent) {
      var last = st.wDec.slice(-cfg.recent), lw = 0;
      for (var i = 0; i < last.length; i++) if (last[i].result === "WIN") lw++;
      if (lw / cfg.recent <= cfg.recentMax) return "only " + lw + " of the last " + cfg.recent + " won";
    }
    return "";
  }

function calibration(rows) {
    var play = rows.filter(function (r) { return r.play && r.p != null && r.p > 0 && r.p < 1 && r.result !== "PUSH"; });
    var edges = [[0, 0.52], [0.52, 0.56], [0.56, 0.60], [0.60, 0.65], [0.65, 1.01]];
    var buckets = edges.map(function (e) {
      var rs = play.filter(function (r) { return r.p >= e[0] && r.p < e[1]; }), t = tally(rs);
      return { lo: e[0], hi: Math.min(e[1], 1), n: t.dec, avgP: t.avgP, wr: t.wr, gap: t.avgP != null && t.wr != null ? t.avgP - t.wr : null };
    });
    var all = tally(play), grades = {};
    ["A", "B", "C"].forEach(function (g) { grades[g] = tally(rows.filter(function (r) { return r.play && r.grade === g; })); });
    var overallGap = all.avgP != null && all.wr != null ? all.avgP - all.wr : null, notes = [];
    if (all.dec >= 30 && overallGap != null) {
      if (overallGap > 0.05) notes.push("Overconfident: predicted win chance runs about " + (overallGap * 100).toFixed(1) + " points above what actually wins. Treat edges as smaller than shown.");
      else if (overallGap < -0.05) notes.push("Underconfident: picks win about " + (Math.abs(overallGap) * 100).toFixed(1) + " points more often than predicted.");
      else notes.push("Well calibrated: predicted and actual win rates are within 5 points.");
    } else notes.push("Not enough probability-tagged settled picks yet (" + all.dec + "/30).");
    if (grades.A.dec >= 20 && grades.B.dec >= 20) {
      if (grades.A.wr <= grades.B.wr) notes.push("Grades are not separating yet: A (" + pct(grades.A.wr) + ") is not beating B (" + pct(grades.B.wr) + ").");
      else notes.push("Grades separate: A (" + pct(grades.A.wr) + ") beats B (" + pct(grades.B.wr) + ").");
    }
    return { buckets: buckets, all: all, grades: grades, overallGap: overallGap, notes: notes };
  }

function noVigOf(mine, opp) { return mine > 1 && opp > 1 ? (1 / mine) / ((1 / mine) + (1 / opp)) : null; }
return { CFG: CFG, pct: pct, wilson: wilson, tally: tally, breakEven: breakEven, beFrom: beFrom, triggerFromState: triggerFromState, calibration: calibration, noVigOf: noVigOf };
})();

BBCALC.m23 = (function () { "use strict";
function ago(ms) { if (!ms) return "never"; var s = Math.max(0, Math.round((Date.now() - ms) / 1000)); if (s < 60) return s + "s ago"; if (s < 3600) return Math.round(s / 60) + " min ago"; if (s < 86400) return Math.round(s / 3600) + " h ago"; return Math.round(s / 86400) + " d ago"; }

function kellyStake(e, s) {
    var b = e.odds - 1, f = (b * e.p - (1 - e.p)) / b;
    var raw = Math.max(0, f) * s.kelly * s.bankroll, cap = s.maxPct / 100 * s.bankroll;
    return { f: f, stake: Math.min(raw, cap), capped: raw > cap };
  }

function overlap(a, b) { var n = 0; for (var i = 0; i < a.length; i++) if (b.indexOf(a.charAt(i)) >= 0) n++; return n / Math.sqrt(a.length * b.length); }
return { ago: ago, kellyStake: kellyStake, overlap: overlap };
})();

BBCALC.m24 = (function () { "use strict";
var _bbP8Policy = Object.freeze({
    version: "competition-market-thresholds-v1",
    exactMinRows: 85,
    exactMinTrain: 40,
    exactMinHoldout: 25,
    exactMinTrainCandidate: 30,
    exactMinHoldoutCandidate: 20,
    exactMinHoldoutExcluded: 8,
    exactMinTrainShare: 0.40,
    exactMinAccuracyGain: 0.02,
    exactMinVsExcludedGain: 0.04,
    exactMaxRaise: 2.0,
    familyMinRows: 180,
    familyMinTrain: 110,
    familyMinHoldout: 50,
    familyMinLeagues: 4,
    familyMinHoldoutCandidate: 30,
    familyMinHoldoutExcluded: 15,
    familyMinAccuracyGain: 0.02,
    familyMinVsExcludedGain: 0.04,
    familyMaxRaise: 0.75,
    familyShrink: 0.35,
    candidateStep: 0.5,
    candidateCount: 4,
    splitTrainShare: 0.70
  });

function _bbP8Finite(v) {
    return typeof bbStrictFinite === "function" ? bbStrictFinite(v) : (v !== null && v !== "" && Number.isFinite(Number(v)));
  }

function _bbP8Value(p, keys) {
    var snap = p && p.snapshot && typeof p.snapshot === "object" ? p.snapshot : {};
    var nested = snap.prediction && typeof snap.prediction === "object" ? snap.prediction : {};
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (p && p[k] != null && p[k] !== "" && _bbP8Finite(p[k])) return Number(p[k]);
      if (snap[k] != null && snap[k] !== "" && _bbP8Finite(snap[k])) return Number(snap[k]);
      if (nested[k] != null && nested[k] !== "" && _bbP8Finite(nested[k])) return Number(nested[k]);
    }
    return NaN;
  }

function _bbP8Edge(p, market) {
    var stored = _bbP8Value(p, ["edgePoints", "edge", "displayEdge", "effectiveEdge"]);
    var line = _bbP8Value(p, ["lineAtPick", "line", "displayLineUsed"]);
    var projection = _bbP8Value(p, ["projection", "proj", "predictedTotal", "totalProjection"]);
    if (Number.isFinite(projection) && Number.isFinite(line)) return Math.abs(projection - line);
    if (Number.isFinite(stored)) return Math.abs(stored);
    if (/^(winner|handicap)$/.test(market)) {
      var margin = _bbP8Value(p, ["marginProjection", "projectedMargin", "marginProj"]);
      if (Number.isFinite(margin)) {
        if (market === "handicap" && Number.isFinite(line)) return Math.abs(margin - line);
        return Math.abs(margin);
      }
    }
    return NaN;
  }

function _bbP8Metric(rows, delta) {
    var n = 0, wins = 0;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].offset + 1e-9 < delta) continue;
      n++; wins += rows[i].outcome;
    }
    return { n: n, wins: wins, rate: n ? wins / n : NaN };
  }

function _bbP8CalibrateRows(rows, policy) {
    policy = policy || _bbP8Policy;
    var clean = (Array.isArray(rows) ? rows : []).filter(function (r) {
      return r && Number.isFinite(Number(r.offset)) && Number(r.offset) >= -1e-9 && (r.outcome === 0 || r.outcome === 1) && Number.isFinite(Number(r.eventMs)) && Number.isFinite(Number(r.settledMs));
    }).slice().sort(function (a, b) { return Number(a.eventMs) - Number(b.eventMs) || String(a.eventId).localeCompare(String(b.eventId)); });
    var minRows = policy.exactMinRows || 65;
    var minTrain = policy.exactMinTrain || 40;
    var minHoldout = policy.exactMinHoldout || 25;
    if (clean.length < minRows) return { validated: false, reason: "INSUFFICIENT_ROWS", n: clean.length, delta: 0 };
    var split = Math.floor(clean.length * (policy.splitTrainShare || 0.70));
    if (split > 0 && split < clean.length) {
      var boundaryMs = Number(clean[split].eventMs);
      while (split < clean.length && Number(clean[split].eventMs) === boundaryMs) split++;
    }
    var train = clean.slice(0, split), holdout = clean.slice(split);
    if (train.length < minTrain || holdout.length < minHoldout) return { validated: false, reason: "INSUFFICIENT_CHRONOLOGICAL_SPLIT", n: clean.length, trainN: train.length, holdoutN: holdout.length, delta: 0 };
    var holdoutStartMs = Number(holdout[0].eventMs);
    var trainingOutcomesKnownInTime = train.every(function (r) { return Number.isFinite(Number(r.settledMs)) && Number(r.settledMs) < holdoutStartMs; });
    if (!trainingOutcomesKnownInTime) return { validated: false, reason: "TRAINING_OUTCOME_NOT_KNOWN_BEFORE_HOLDOUT", n: clean.length, trainN: train.length, holdoutN: holdout.length, holdoutStartMs: holdoutStartMs, delta: 0 };
    var baseTrain = _bbP8Metric(train, 0);
    var bestDelta = 0, bestTrain = baseTrain;
    for (var step = 1; step <= (policy.candidateCount || 4); step++) {
      var delta = step * (policy.candidateStep || 0.5);
      var candidate = _bbP8Metric(train, delta);
      var minCandidate = Math.max(policy.exactMinTrainCandidate || 30, Math.ceil(baseTrain.n * (policy.exactMinTrainShare || 0.40)));
      if (candidate.n < minCandidate || !Number.isFinite(candidate.rate) || candidate.rate < baseTrain.rate + (policy.exactMinAccuracyGain || 0.02)) continue;
      if (candidate.rate > bestTrain.rate + 1e-12 || (Math.abs(candidate.rate - bestTrain.rate) <= 1e-12 && (bestDelta === 0 || delta < bestDelta))) {
        bestDelta = delta; bestTrain = candidate;
      }
    }
    if (!(bestDelta > 0)) return { validated: false, reason: "NO_TRAINING_IMPROVEMENT", n: clean.length, trainN: train.length, holdoutN: holdout.length, delta: 0 };
    var baseHoldout = _bbP8Metric(holdout, 0);
    var candidateHoldout = _bbP8Metric(holdout, bestDelta);
    var excluded = holdout.filter(function (r) { return r.offset + 1e-9 < bestDelta; });
    var excludedMetric = _bbP8Metric(excluded, -Infinity);
    var minHoldoutCandidate = policy.family ? (policy.familyMinHoldoutCandidate || 30) : (policy.exactMinHoldoutCandidate || 20);
    var minHoldoutExcluded = policy.family ? (policy.familyMinHoldoutExcluded || 15) : (policy.exactMinHoldoutExcluded || 8);
    var gain = candidateHoldout.rate - baseHoldout.rate;
    var separation = candidateHoldout.rate - excludedMetric.rate;
    var minGain = policy.family ? (policy.familyMinAccuracyGain || 0.02) : (policy.exactMinAccuracyGain || 0.02);
    var minSeparation = policy.family ? (policy.familyMinVsExcludedGain || 0.04) : (policy.exactMinVsExcludedGain || 0.04);
    var valid = baseHoldout.n >= minHoldout && candidateHoldout.n >= minHoldoutCandidate &&
      excludedMetric.n >= minHoldoutExcluded && Number.isFinite(gain) && gain >= minGain &&
      Number.isFinite(separation) && separation >= minSeparation && candidateHoldout.rate >= 0.55;
    return { validated: valid, reason: valid ? "CHRONOLOGICAL_HOLDOUT_PASSED" : "HOLDOUT_NOT_CONFIRMED",
      n: clean.length, trainN: train.length, holdoutN: holdout.length, delta: valid ? Math.min(bestDelta, policy.family ? policy.familyMaxRaise : policy.exactMaxRaise) : 0,
      proposedDelta: bestDelta, trainBaselineRate: baseTrain.rate, trainCandidateRate: bestTrain.rate,
      holdoutBaselineRate: baseHoldout.rate, holdoutCandidateRate: candidateHoldout.rate,
      holdoutExcludedRate: excludedMetric.rate, holdoutCandidateN: candidateHoldout.n,
      holdoutExcludedN: excludedMetric.n, holdoutGain: gain, holdoutSeparation: separation,
      trainLastEventMs: Number(train[train.length - 1].eventMs), holdoutStartMs: holdoutStartMs,
      trainSettledBeforeHoldout: trainingOutcomesKnownInTime };
  }
return { _bbP8Policy: _bbP8Policy, _bbP8Finite: _bbP8Finite, _bbP8Value: _bbP8Value, _bbP8Edge: _bbP8Edge, _bbP8Metric: _bbP8Metric, _bbP8CalibrateRows: _bbP8CalibrateRows };
})();

BBCALC.m25 = (function () { "use strict";
var P = Object.freeze({
    version: "independent-ledger-calibration-v1",
    exact: { minRows: 45, minTrain: 28, minHoldout: 15, priorN: 35, maxAbs: 3.0, fallbackShrink: 1.0 },
    league: { minRows: 100, minTrain: 65, minHoldout: 30, priorN: 90, maxAbs: 1.75, fallbackShrink: 0.50 },
    market: { minRows: 240, minTrain: 160, minHoldout: 65, priorN: 220, maxAbs: 0.90, fallbackShrink: 0.20 },
    trainShare: 0.70,
    minMaeGain: 0.08,
    maxRmseRegression: 0.02,
    bootstrapN: 500,
    fdrQ: 0.05,
    cacheMs: 90000,
    supported: ["ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "q1_team_a", "q1_team_b", "q1", "q2", "q3", "q4", "hq", "lq", "winner", "handicap"]
  });

function finite(v) { return v !== null && v !== "" && v !== undefined && Number.isFinite(Number(v)); }

function pipelineVersion(baseVersion, configFingerprint, alVersion, omegaVersion, appliedCorrection) {
    var al = String(alVersion || (Math.abs(Number(appliedCorrection) || 0) > 1e-9 ? "legacy-correction" : "none"));
    var om = String(omegaVersion || "none");
    return [String(baseVersion || ""), "cfg:" + String(configFingerprint || ""), "al:" + al, "omega:" + om, "p10:" + P.version].join("||");
  }

function hashSeed(s) {
    var h = 2166136261, t = String(s || "");
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

function quantile(sorted, q) {
    if (!sorted.length) return NaN;
    var x = (sorted.length - 1) * q, lo = Math.floor(x), hi = Math.ceil(x);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (x - lo);
  }

function pairedBootstrap(diffs, seed, count) {
    if (!diffs.length) return { mean: NaN, low: NaN, high: NaN, n: 0, se: NaN, p: 1 };
    var mean = diffs.reduce(function (a, b) { return a + b; }, 0) / diffs.length;
    var x = (seed >>> 0) || 2463534242;
    function random() { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }
    var reps = [], loops = Math.max(100, Number(count) || P.bootstrapN);
    for (var i = 0; i < loops; i++) {
      var sum = 0;
      for (var j = 0; j < diffs.length; j++) sum += diffs[Math.floor(random() * diffs.length)];
      reps.push(sum / diffs.length);
    }
    var rm = reps.reduce(function (a, b) { return a + b; }, 0) / reps.length;
    var se = Math.sqrt(reps.reduce(function (a, r) { return a + (r - rm) * (r - rm); }, 0) / Math.max(1, reps.length - 1));
    var pv = se > 0 ? _normalCdf(-mean / se) : (mean > 0 ? 0 : 1);
    if (!Number.isFinite(pv)) pv = 1;
    reps.sort(function (a, b) { return a - b; });
    return { mean: mean, low: quantile(reps, 0.025), high: quantile(reps, 0.975), n: diffs.length, se: se, p: Math.min(1, Math.max(0, pv)) };
  }

function fitScope(rows, policy, scopeKey) {
    policy = policy || P.exact;
    var ordered = (Array.isArray(rows) ? rows.slice() : []).filter(function (r) {
      return r && finite(r.actual) && finite(r.projection) && finite(r.eventMs) && finite(r.settledMs) && Number(r.settledMs) >= Number(r.eventMs);
    }).sort(function (a, b) { return Number(a.eventMs) - Number(b.eventMs) || String(a.eventId).localeCompare(String(b.eventId)); });
    var out = { validated: false, status: "GATHERING", reason: "INSUFFICIENT_ROWS", rows: ordered.length, delta: 0, scope: scopeKey || "unknown" };
    if (ordered.length < policy.minRows) return out;
    var eventGroups = [], eventMap = new Map();
    ordered.forEach(function (r) {
      var key = String(Number(r.eventMs)) + "|" + String(r.eventId || "");
      var g = eventMap.get(key);
      if (!g) { g = { key: key, eventMs: Number(r.eventMs), rows: [] }; eventMap.set(key, g); eventGroups.push(g); }
      g.rows.push(r);
    });
    eventGroups.sort(function (a, b) { return a.eventMs - b.eventMs || a.key.localeCompare(b.key); });
    var G = eventGroups.length;
    if (G < 4) { out.reason = "INSUFFICIENT_DISTINCT_EVENT_GROUPS_FOR_WALK_FORWARD"; return out; }
    var firstFrac = Math.max(0.5, Number(policy.minTrain) / Math.max(1, ordered.length));
    var first = Math.max(1, Math.min(G - 3, Math.ceil(G * firstFrac)));
    var remaining = G - first;
    if (remaining < 3) { out.reason = "INSUFFICIENT_EVENT_GROUPS_FOR_THREE_WALK_FORWARD_FOLDS"; return out; }
    var cuts = [first, first + Math.max(1, Math.floor(remaining / 3)), first + Math.max(2, Math.floor(2 * remaining / 3)), G];
    cuts[1] = Math.min(G - 2, Math.max(first + 1, cuts[1]));
    cuts[2] = Math.min(G - 1, Math.max(cuts[1] + 1, cuts[2]));
    cuts[3] = G;
    var oofDiffs = [], beforeSq = 0, afterSq = 0, beforeAbs = 0, afterAbs = 0;
    var validationRows = 0, foldDetails = [], allFoldTrainDeltas = [];
    for (var fi = 0; fi < 3; fi++) {
      var from = cuts[fi], to = cuts[fi + 1];
      if (!(to > from)) { out.reason = "EMPTY_WALK_FORWARD_VALIDATION_FOLD"; return out; }
      var holdGroups = eventGroups.slice(from, to), holdStart = holdGroups[0].eventMs;
      var train = eventGroups.slice(0, from).flatMap(function (g) { return g.rows; }).filter(function (r) { return Number(r.eventMs) < holdStart && Number(r.settledMs) < holdStart; });
      var hold = holdGroups.flatMap(function (g) { return g.rows; });
      if (train.length < policy.minTrain) { out.reason = "INSUFFICIENT_CHRONOLOGICAL_TRAIN_OR_HOLDOUT"; out.folds = foldDetails; return out; }
      if (hold.length < 1 || !train.every(function (r) { return Number(r.settledMs) < holdStart; })) { out.reason = "TRAINING_OUTCOME_NOT_KNOWN_BEFORE_HOLDOUT"; out.folds = foldDetails; return out; }
      var residualMean = train.reduce(function (a, r) { return a + (Number(r.actual) - Number(r.projection)); }, 0) / train.length;
      var trainDelta = Math.max(-policy.maxAbs, Math.min(policy.maxAbs, residualMean * train.length / (train.length + policy.priorN)));
      if (!Number.isFinite(trainDelta)) { out.reason = "NON_FINITE_WALK_FORWARD_CORRECTION"; out.folds = foldDetails; return out; }
      allFoldTrainDeltas.push(trainDelta);
      var foldBefore = 0, foldAfter = 0;
      hold.forEach(function (r) {
        var residual = Number(r.actual) - Number(r.projection), before = Math.abs(residual), after = Math.abs(residual - trainDelta);
        beforeAbs += before; afterAbs += after; beforeSq += residual * residual; afterSq += (residual - trainDelta) * (residual - trainDelta);
        foldBefore += before; foldAfter += after; oofDiffs.push(before - after); validationRows++;
      });
      foldDetails.push({ fold: fi + 1, trainN: train.length, validationN: hold.length, trainEvents: from, validationEvents: to - from,
        validationStartMs: holdStart, trainDelta: trainDelta, baselineMae: foldBefore / hold.length, correctedMae: foldAfter / hold.length });
    }
    if (validationRows < policy.minHoldout) { out.reason = "INSUFFICIENT_AGGREGATE_WALK_FORWARD_HOLDOUT"; out.trainN = cuts[0] ? eventGroups.slice(0, cuts[0]).flatMap(function(g){return g.rows;}).length : 0; out.holdoutN = validationRows; out.folds = foldDetails; return out; }
    var baselineMae = beforeAbs / validationRows, correctedMae = afterAbs / validationRows;
    var baselineRmse = Math.sqrt(beforeSq / validationRows), correctedRmse = Math.sqrt(afterSq / validationRows);
    var ci = pairedBootstrap(oofDiffs, hashSeed(scopeKey + "|walk-forward|" + ordered.length + "|" + cuts.join("-")), P.bootstrapN);
    var firstHoldStart = eventGroups[cuts[0]].eventMs;
    var initialTrain = eventGroups.slice(0, cuts[0]).flatMap(function(g){return g.rows;}).filter(function(r){return Number(r.settledMs) < firstHoldStart;});
    out.trainN = initialTrain.length; out.holdoutN = validationRows; out.holdoutStartMs = firstHoldStart;
    out.folds = foldDetails; out.distinctEvents = G;
    out.baselineMae = baselineMae; out.correctedMae = correctedMae;
    out.baselineRmse = baselineRmse; out.correctedRmse = correctedRmse;
    out.meanMaeImprovement = ci.mean; out.ciLow = ci.low; out.ciHigh = ci.high; out.pValue = ci.p; out.bootstrapSe = ci.se;
    var proven = validationRows >= policy.minHoldout && ci.mean >= P.minMaeGain && ci.low > 0 && correctedRmse <= baselineRmse + P.maxRmseRegression;
    if (!proven) { out.status = "WALK_FORWARD_HOLDOUT_FAILED"; out.reason = "NO_SIGNIFICANT_EXPANDING_WINDOW_MAE_GAIN"; return out; }
    var allMean = ordered.reduce(function (a, r) { return a + (Number(r.actual) - Number(r.projection)); }, 0) / ordered.length;
    var liveDelta = allMean * ordered.length / (ordered.length + policy.priorN);
    liveDelta = Math.max(-policy.maxAbs, Math.min(policy.maxAbs, liveDelta));
    out.preFdrValidated = true; out.status = "PENDING_FDR"; out.reason = "THREE_FOLD_PASSED_AWAITING_FDR";
    out.pendingDelta = liveDelta; out.pendingTrainDelta = allFoldTrainDeltas[0];
    out.validation = { trainN: initialTrain.length, holdoutN: validationRows, holdoutStartMs: firstHoldStart,
      baselineMae: baselineMae, correctedMae: correctedMae, baselineRmse: baselineRmse, correctedRmse: correctedRmse,
      meanMaeImprovement: ci.mean, ciLow: ci.low, ciHigh: ci.high, pValue: ci.p,
      method: "three-fold expanding-window chronological validation; event groups never split; every training settlement precedes its validation block; paired deterministic bootstrap; Benjamini-Hochberg FDR across all scopes tested in one rebuild" };
    return out;
  }

function applyScopeFdr(fits) {
    var tested = (Array.isArray(fits) ? fits : []).filter(function (f) { return f && Number.isFinite(f.pValue); });
    var m = tested.length;
    tested.sort(function (a, b) { return a.pValue - b.pValue; });
    var q = 1;
    for (var i = m - 1; i >= 0; i--) { q = Math.min(q, tested[i].pValue * m / (i + 1)); tested[i].qValue = Math.min(1, q); }
    tested.forEach(function (f) {
      f.fdrFamilySize = m;
      if (f.validation) { f.validation.qValue = f.qValue; f.validation.fdrQ = P.fdrQ; f.validation.fdrFamilySize = m; }
      if (!f.preFdrValidated) return;
      if (f.qValue <= P.fdrQ) {
        f.validated = true; f.status = "VALIDATED"; f.reason = "THREE_FOLD_PASSED_AND_SURVIVED_BH_FDR";
        f.delta = f.pendingDelta; f.trainDelta = f.pendingTrainDelta; f.validatedAt = Date.now();
      } else {
        f.status = "FDR_NOT_PROVEN"; f.reason = "PASSED_SCOPE_GATES_BUT_NOT_BH_FDR";
      }
    });
    return { tested: m, passed: tested.filter(function (f) { return f.validated; }).length, fdrQ: P.fdrQ };
  }
return { P: P, finite: finite, pipelineVersion: pipelineVersion, hashSeed: hashSeed, quantile: quantile, pairedBootstrap: pairedBootstrap, fitScope: fitScope, applyScopeFdr: applyScopeFdr };
})();
