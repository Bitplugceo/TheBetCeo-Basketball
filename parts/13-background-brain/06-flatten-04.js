/* PART of index.html. Inside , piece 2 of 11. */
  /* the finals of two saved games: at least one market says the same and none says another number */
  function sameFinals(x, y) {
    function pairs(f) { return x.some(function (o) { return y.some(function (c) { return c.market === o.market && c.actual !== null && o.actual !== null && f(c.actual === o.actual); }); }); }
    return pairs(function (same) { return same; }) && !pairs(function (same) { return !same; });
  }
  function otherFinals(x, y) { return x.some(function (o) { return y.some(function (c) { return c.market === o.market && c.actual !== null && o.actual !== null && c.actual !== o.actual; }); }); }
  function dedupeGames(rows) {
    var groups = {};
    rows.forEach(function (r) {
      if (!r.teamA || !r.teamB || !(r.eventMs > 0)) return;
      var pair = r.teamA < r.teamB ? r.teamA + "~" + r.teamB : r.teamB + "~" + r.teamA;
      (groups[pair] || (groups[pair] = {}))[r.eventKey] = (groups[pair][r.eventKey] || []).concat([r]);
    });
    /* one game was saved twice when the starts are within 8 hours, or within 36 hours with the same finals; the same teams can really play twice in one day */
    Object.keys(groups).forEach(function (pair) {
      var by = groups[pair], sets = [], evs = Object.keys(by).sort(function (a, b) { return by[a][0].eventMs - by[b][0].eventMs || (a < b ? -1 : 1); });
      delete groups[pair];
      evs.forEach(function (k) {
        var at = sets.filter(function (s) { return s.some(function (o) { var gap = by[k][0].eventMs - by[o][0].eventMs; return gap <= 8 * 36e5 || gap <= 36 * 36e5 && sameFinals(by[k], by[o]); }) && (by[k][0].eventMs - by[s[0]][0].eventMs <= 8 * 36e5 || sameFinals(by[k], by[s[0]])); })[0];
        if (at) at.push(k); else sets.push([k]);
      });
      sets.forEach(function (s, i) { var g = groups[pair + "|" + i] = {}; s.forEach(function (k) { g[k] = by[k]; }); });
    });
    var rekey = {}, dropped = 0;
    Object.keys(groups).forEach(function (gid) {
      var evs = Object.keys(groups[gid]).sort();
      if (evs.length < 2) return;
      function score(k) { var rs = groups[gid][k]; return [rs.filter(function (r) { return r.gateOk; }).length, rs.filter(function (r) { return r.settled; }).length, Math.max.apply(null, rs.map(function (r) { return r.capturedAtMs || 0; }))]; }
      evs.sort(function (a, b) { var x = score(a), y = score(b); return y[0] - x[0] || y[1] - x[1] || y[2] - x[2] || (a < b ? -1 : 1); });
      var canon = evs[0], cRows = groups[gid][canon];
      evs.slice(1).forEach(function (k) {
        var oRows = groups[gid][k], sameLeague = oRows[0].league === cRows[0].league;
        /* numbers of two sources can not be compared; another name of the same league carries the same number */
        var ca = String(oRows[0].competitionId || ""), cb = String(cRows[0].competitionId || ""), from = function (v) { return v.slice(0, v.lastIndexOf(":") + 1); };
        if (ca !== cb && ca && cb && from(ca) === from(cb) || !sameLeague && (!ca || ca !== cb)) return;
        if (sameLeague && !otherFinals(oRows, cRows) || sameFinals(oRows, cRows)) rekey[k] = canon;
      });
    });
    if (!Object.keys(rekey).length) return rows;
    var best = {};
    function better(a, b) { return (a.gateOk ? 1 : 0) - (b.gateOk ? 1 : 0) || (a.settled ? 1 : 0) - (b.settled ? 1 : 0) || (a.capturedAtMs || 0) - (b.capturedAtMs || 0) || (a.key < b.key ? 1 : -1); }
    rows.forEach(function (r) {
      var ek = rekey[r.eventKey] || r.eventKey, k = ek + "|" + r.market;
      if (!best[k] || better(r, best[k]) > 0) best[k] = r;
    });
    var out = [];
    rows.forEach(function (r) {
      var ek = rekey[r.eventKey] || r.eventKey;
      if (best[ek + "|" + r.market] !== r) { dropped++; return; }
      if (ek !== r.eventKey) { r.duplicateOf = r.eventKey; r.eventKey = ek; }
      out.push(r);
    });
    out.duplicateRowsDropped = dropped;
    return out;
  }
