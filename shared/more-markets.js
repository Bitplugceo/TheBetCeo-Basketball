/* === MORE-MARKETS BEGIN === */
/* Design (owner's order of 30 Dec 2026, only basketball): the markets without a box of their own among the lines: the handicap of every quarter and half, handicap & total, 1Q winner & total, the winning
   margin of either team, either team to win all quarters (only Yes), the longest run, assists, free throws and 2-pointers. They are normal predictions: with the bookmaker's own line and price, in the
   output table, in Tracked Picks, in the learner's records and in Auto Parlay. Their lines stand in no box. This file says what each one is, once for the prediction, the past games and the result. */
(function (root, make) { var m = make(); if (typeof module === "object" && module.exports) module.exports = m; root.MoreMarkets = m; })(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  var MIN_P = 0.55, BOTH = { 2035: ["home", "OVER"], 2036: ["home", "UNDER"], 2037: ["away", "OVER"], 2038: ["away", "UNDER"], 794: ["home", "UNDER"], 796: ["home", "OVER"], 802: ["away", "UNDER"], 804: ["away", "OVER"] }, GROUPS = [[1, 5], [6, 10], [11, 15], [16, 20], [21, 25], [26, 30], [31, Infinity]];
  /* kind: hcp a handicap, both a handicap (or the winner) with a total, group the winning margin, yes only Yes, ou over or under. part: of which part of the game. id: SportyBet's number, "" when none
     of the three bookmakers is known to have it. book: the part in the line's name. stat: the number comes from ESPN's box score, not from the points of the quarters */
  var LIST = [
    { k: "q1_hcp", name: "Q1 Handicap", kind: "hcp", part: "q1", id: "303", q: 1 }, { k: "q2_hcp", name: "Q2 Handicap", kind: "hcp", part: "q2", id: "303", q: 2 },
    { k: "q3_hcp", name: "Q3 Handicap", kind: "hcp", part: "q3", id: "303", q: 3 }, { k: "q4_hcp", name: "Q4 Handicap", kind: "hcp", part: "q4", id: "303", q: 4 },
    { k: "h1_hcp", name: "1H Handicap", kind: "hcp", part: "h1", id: "66" }, { k: "h2_hcp", name: "2H Handicap", kind: "hcp", part: "h2", id: "88" },
    { k: "hcp_total", name: "Handicap & Total", kind: "both", part: "ft", id: "1174" }, { k: "h1_hcp_total", name: "1H Handicap & 1H Total", kind: "both", part: "h1", id: "1178" },
    { k: "q1_wou", name: "1Q Winner & 1Q Total", kind: "both", part: "q1", id: "1175", winner: true },
    { k: "margin", name: "Any Team Margin", kind: "group", part: "ft", id: "849" }, { k: "sweep", name: "Any Team Wins All Quarters", kind: "yes", part: "q", id: "1199" },
    { k: "run", name: "Any Team Longest Run", kind: "ou", stat: "run", id: "964" }, { k: "assists", name: "Total Assists", kind: "ou", stat: "assists", id: "900961" },
    { k: "fts", name: "Total Free Throws", kind: "ou", stat: "fts", id: "900974" }, { k: "fg2_home", name: "Home 2 Points Made", kind: "ou", stat: "fg2_home", id: "900976" }, { k: "fg2_away", name: "Away 2 Points Made", kind: "ou", stat: "fg2_away", id: "900977" }
  ], BY = {}; LIST.forEach(function (d) { BY[d.k] = d; });
  function num(v) { return typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN; }
  function has(k) { return Object.prototype.hasOwnProperty.call(BY, String(k || "").toLowerCase()); }
  function def(k) { return has(k) ? BY[String(k).toLowerCase()] : null; }
  function sign(n) { return (n > 0 ? "+" : "") + (n || 0); }
  function group(m) { m = Math.abs(m); for (var i = 0; i < GROUPS.length; i++) if (m >= GROUPS[i][0] && m <= GROUPS[i][1]) return GROUPS[i][1] === Infinity ? "31+" : GROUPS[i].join("-"); return ""; }
  /* which of them a league can have. periods: 2 halves or 4 quarters */
  function allowed(periods) { return LIST.filter(function (d) { return periods === 4 || periods === 2 && !/^q/.test(String(d.part || "")); }).map(function (d) { return d.k; }); }
  /* a pick in words and back. sel: { team: "A" or "B", hcp, dir: "OVER" or "UNDER", total, say }; hcp is the handicap of the picked team itself */
  function text(k, s) {
    var d = def(k); if (!d || !s) return ""; var t = "TEAM " + s.team;
    return d.kind === "hcp" ? t + " " + sign(s.hcp) : d.kind === "both" ? t + (d.winner ? "" : " " + sign(s.hcp)) + " & " + s.dir + " " + s.total : d.kind === "group" ? "BY " + s.say : d.kind === "yes" ? "YES" : s.dir + " " + s.total;
  }
  function parse(k, words) {
    var d = def(k), w = String(words || "").trim().toUpperCase().replace(/\u2212/g, "-"), m = null; if (!d) return null;
    if (d.kind === "hcp") return (m = /^TEAM ([AB]) ([+-]?\d+(?:\.\d+)?)$/.exec(w)) ? { team: m[1], hcp: Number(m[2]) } : null;
    if (d.kind === "both") return (m = d.winner ? /^TEAM ([AB])() & (OVER|UNDER) (\d+(?:\.\d+)?)$/.exec(w) : /^TEAM ([AB]) ([+-]?\d+(?:\.\d+)?) & (OVER|UNDER) (\d+(?:\.\d+)?)$/.exec(w)) ? { team: m[1], hcp: d.winner ? 0 : Number(m[2]), dir: m[3], total: Number(m[4]) } : null;
    if (d.kind === "group") return (m = /^BY (\d+-\d+|31\+)$/.exec(w)) && GROUPS.some(function (g) { return group(g[0]) === m[1]; }) ? { say: m[1] } : null;
    if (d.kind === "yes") return w === "YES" ? { say: "YES" } : null;
    return (m = /^(OVER|UNDER) (\d+(?:\.\d+)?)$/.exec(w)) ? { dir: m[1], total: Number(m[2]) } : null;
  }
  /* the points of one part, Team A first. game: { q: [[a, b] of each quarter], h1: [a, b], h2, ft (with overtime), stat: { run, assists, .. } }; null: not known */
  function part(d, game) {
    var x = d.part === "ft" || d.part === "h1" || d.part === "h2" ? game && game[d.part] : /^q\d$/.test(d.part || "") ? game && game.q && game.q.length === 4 ? game.q[Number(d.part.charAt(1)) - 1] : null : null;
    return Array.isArray(x) && x.length === 2 && x.every(function (v) { return typeof v === "number" && isFinite(v) && v >= 0; }) ? x : null;
  }
  function two(v, line, over) { return Math.abs(v - line) < 1e-9 ? null : v > line === over; }
  /* did the pick come? true, false, null: it ended level (the money comes back), undefined: not known. value: the number it was about */
  function result(k, words, game) {
    var d = def(k), s = typeof words === "string" ? parse(k, words) : words; if (!d || !s) return undefined;
    if (d.kind === "ou") { var v = game && game.stat ? num(game.stat[d.stat]) : NaN; return isFinite(v) && v >= 0 ? two(v, s.total, s.dir === "OVER") : undefined; }
    if (d.kind === "yes") { var q = game && game.q; if (!Array.isArray(q) || q.length !== 4 || !q.every(function (x) { return Array.isArray(x) && isFinite(x[0]) && isFinite(x[1]); })) return undefined; return q.every(function (x) { return x[0] > x[1]; }) || q.every(function (x) { return x[0] < x[1]; }); }
    var x = part(d, game); if (!x) return undefined; var m = x[0] - x[1]; if (d.kind === "group") return m === 0 ? undefined : group(m) === s.say;
    var cover = d.winner ? m !== 0 && m > 0 === (s.team === "A") : two(s.team === "A" ? m : -m, -s.hcp, true); if (d.kind === "hcp") return cover;
    var total = two(x[0] + x[1], s.total, s.dir === "OVER"); return cover === false || total === false ? false : cover === null || total === null ? null : true;
  }
  /* the number that is shown as the result of the game for this market */
  function value(k, game) {
    var d = def(k); if (!d) return NaN; if (d.kind === "ou") return game && game.stat ? num(game.stat[d.stat]) : NaN;
    if (d.kind === "yes") { var r = result(k, "YES", game); return r === undefined ? NaN : r ? 1 : 0; } var x = part(d, game); return !x ? NaN : d.kind === "both" ? x[0] + x[1] : x[0] - x[1];
  }
  /* the chance of a pick out of the engine's own played-through games. s: { ft, h1, h2, q1.. each as [list of A, list of B] } */
  function chance(k, sel, games) { var won = 0, lost = 0; games.forEach(function (g) { var r = result(k, sel, g); if (r === true) won++; else if (r === false) lost++; }); return won + lost > 0 && won + lost >= 0.5 * games.length ? won / (won + lost) : NaN; }
  /* the past: 1 for each game in which this same pick would have come, 0 for the others; a level one is left out */
  function past(k, sel, games) { return (games || []).map(function (g) { var r = result(k, sel, g); return r === true ? 1 : r === false ? 0 : null; }).filter(function (v) { return v !== null; }); }
  /* the lines of the bookmakers for one market, main line first: [{ line, main, book, at, spec, prices: { selection in words: price } }]. more: the list the server sends beside the boxes; swapped: the
     bookmaker's first team is Team B */
  function lines(k, more, swapped) {
    var d = def(k), out = []; if (!d || !d.id) return out;
    (Array.isArray(more) ? more : []).forEach(function (m) {
      if (!m || String(m.id) !== d.id || m.suspended === true || m.status != null && String(m.status) !== "0") return; var spec = {}; String(m.specifier || "").split(/[|&]/).forEach(function (x) { var i = x.indexOf("="); if (i > 0) spec[x.slice(0, i)] = x.slice(i + 1); });
      if (d.q && Number(spec.quarternr) !== d.q) return; var row = { line: NaN, main: m.cbMain === true || Number(m.favourite) === 1, book: String(m.book || ""), at: Number(m.at) || 0, id: d.id, spec: String(m.specifier || "").split(/[|&]/).map(function (x) { var i = x.indexOf("="); if (i < 0) return x.trim().toLowerCase(); var k = x.slice(0, i).trim().toLowerCase(), v = x.slice(i + 1).trim(), n = Number(v); return k + "=" + (v !== "" && isFinite(n) ? String(n + 0 || 0) : v); }).filter(Boolean).sort(function (a, b) { var rank = function (x) { return x.indexOf("quarternr=") === 0 ? 0 : x.indexOf("total=") === 0 ? 1 : x.indexOf("hcp=") === 0 ? 2 : 3; }; return rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0); }).join("|"), sporty: m.sporty === true, sportyMarket: m.sportyMarket === true || m.sporty === true, sportyStale: m.sportyStale === true, prices: {}, out: {} }, L = num(spec.hcp != null ? spec.hcp : spec.total);
      (m.outcomes || []).forEach(function (o, i) {
        if (!o || o.isActive === false || String(o.isActive) === "0") return; var price = num(o.paid != null ? o.paid : o.odds), w = ""; if (!(price > 1 && price < 1000)) return;
        if (d.kind === "hcp" && isFinite(L)) { var first = String(o.id) === "1714", a = first !== (swapped === true); w = text(k, { team: a ? "A" : "B", hcp: first ? L : -L }); row.line = swapped === true ? -L || 0 : L; }
        /* handicap or winner with a total; a draw is on offer in the first quarter, but never a pick */
        else if (d.kind === "both") { var B = BOTH[String(o.id)], tot = num(spec.total), hc = d.winner ? 0 : num(spec.hcp); if (B && isFinite(tot) && isFinite(hc)) { w = text(k, { team: (B[0] === "home") !== (swapped === true) ? "A" : "B", hcp: B[0] === "home" ? hc : -hc, dir: B[1], total: tot }); row.line = tot; } }
        else if (d.kind === "ou" && isFinite(L)) { w = text(k, { dir: String(o.id) === "12" ? "OVER" : "UNDER", total: L }); row.line = L; } else if (d.kind === "group") w = text(k, { say: String(o.desc || "") }); else if (d.kind === "yes") w = String(o.id) === "74" ? "YES" : "";
        if (w && parse(k, w)) { row.prices[w] = price; row.out[w] = String(o.id); }
      });
      if (Object.keys(row.prices).length) out.push(row);
    });
    /* a handicap or winner with a total has no two sides to compare: its main line is the one whose four prices stand closest together */
    function wide(r) { var v = Object.keys(r.prices).map(function (w) { return 1 / r.prices[w]; }); return v.length === 4 ? Math.max.apply(null, v) - Math.min.apply(null, v) : 9; }
    if (d.kind === "both") return out.sort(function (x, y) { return wide(x) - wide(y); });
    return out.sort(function (x, y) { return (y.main ? 1 : 0) - (x.main ? 1 : 0); });
  }
  /* the pick of a saved prediction or a tracked pick in the words of this file, "" when it is none of these markets */
  function words(p) { var k = p && p.marketKey; return !has(k) ? "" : [p.sel, p.originalPredictionText, p.pick].map(function (w) { return String(w == null ? "" : w).trim().toUpperCase(); }).filter(function (w) { return !!parse(k, w); })[0] || ""; }
  /* what SportyBet books it with. Its numbers are its own; Bangbet uses the same */
  function book(k, row, w, eventId) { var d = def(k), n = (/(\d{1,12})$/.exec(String(eventId || "")) || [])[1]; return d && row && n && /^\d+$/.test(d.id) && row.out[w] ? { eventId: "sr:match:" + n, marketId: d.id, specifier: row.spec, outcomeId: row.out[w] } : null; }
  /* without a line of its own: the winning margin and all quarters */
  function noLine(k) { var d = def(k); return !!d && (d.kind === "group" || d.kind === "yes"); }
  return { MIN_P: MIN_P, LIST: LIST, has: has, def: def, allowed: allowed, group: group, text: text, parse: parse, result: result, value: value, chance: chance, past: past, lines: lines, words: words, book: book, noLine: noLine };
});
/* === MORE-MARKETS END === */
