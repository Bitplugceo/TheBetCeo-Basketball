/* PART of new-worker.js. */
__name(cbEventRoute, "cbEventRoute");
var CB_BATCH_MAX_IDS = 15;
/* LOCKED INPUT cbEventsBatchRoute: owner order, do not change. */
async function cbEventsBatchRoute(request, url, env) {
  const seen = {}, ids = [];
  String(url.searchParams.get("ids") || "").split(",").forEach(function (x) {
    const m = /^(?:sr:match:)?(\d{1,12})$/.exec(String(x || "").trim());
    if (m && !seen[m[1]] && ids.length < CB_BATCH_MAX_IDS) { seen[m[1]] = 1; ids.push(m[1]); }
  });
  if (!ids.length) return bbSportyJson({ ok: false, error: "bad_ids", hint: "ids=123,456 (numeric or sr:match:123), at most " + CB_BATCH_MAX_IDS }, 400, BB_SPORTY_CORS);
  const fresh = url.searchParams.get("fresh") === "1";
  const t0 = Date.now(), events = {}, missing = String(url.searchParams.get("ids") || "").split(",").map(function (x) { return x.trim(); }).filter(function (x, i, all) { const m = /^(?:sr:match:)?(\d{1,12})$/.exec(x); return x && all.indexOf(x) === i && (!m || ids.indexOf(m[1]) < 0); }).map(function (x) { return /^\d+$/.test(x) ? "sr:match:" + x : x.slice(0, 40); });
  let next = 0;
  async function one(id) {
    const u = new URL(url.toString());
    u.pathname = "/sporty/event";
    u.search = "?id=" + id + (fresh ? "&fresh=1" : "");
    let timer = null;
    const ends = new AbortController();
    try {
      const res = await Promise.race([
        cbEventRoute(request, u, env, ends.signal),
        new Promise(function (r) { timer = setTimeout(function () { r(null); ends.abort(); }, 9000); })
      ]);
      if (!res || res.status !== 200) { missing.push("sr:match:" + id); return; }
      const body = await res.json();
      if (body && body.ok && body.data && Array.isArray(body.data.markets)) events["sr:match:" + id] = body; else missing.push("sr:match:" + id);
    } catch (_e) {
      missing.push("sr:match:" + id);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  async function worker() { while (next < ids.length) { const id = ids[next++]; await one(id); } }
  await Promise.all([worker(), worker(), worker(), worker(), worker()]);
  return bbSportyJson({ ok: true, route: "/sporty/events", provider: "cloudbet", events: events, missing: missing, count: Object.keys(events).length, durationMs: Date.now() - t0, at: Date.now() }, 200, BB_SPORTY_CORS);
}
/* END LOCKED INPUT */
__name(cbEventsBatchRoute, "cbEventsBatchRoute");

/* LOCKED INPUT bbSnapshotStatus: owner order, do not change. */
async function bbSnapshotStatus(env) {
  const meta = await BBS.bbsMeta(env), idx = await BBS.bbsIndex(env), now = Date.now();
  return bbSportyJson({ ok: true, provider: "sportybet-snapshot", gapMs: BBS.BBS_GAP_MS, snapshot: idx ? Object.assign({ ageMs: now - Number(idx.at || 0) }, idx) : null,
    lastAt: meta.lastAt || null, lastOkAt: meta.lastOkAt || null, lastErr: meta.lastErr || null, pausedUntil: meta.pausedUntil || 0, pauseMs: meta.pauseMs || 0,
    limitedTotal: meta.limitedTotal || 0, lastLimitAt: meta.lastLimitAt || null, pauseMaxMs: BBS.BBS_PAUSE_MAX_MS, dailyCap: BBS.BBS_DAILY_CAP, today: meta.dayCount || 0,
    headers: meta.liftedAt ? "tennis" : "kept (switches to the tennis headers after SportyBet answers a basketball read)", liftedAt: meta.liftedAt || null, pageSize: meta.size || BBS.BBS_PAGE, log: meta.log || [], lastCron: meta.lastCron || null }, 200, BB_SPORTY_CORS);
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSnapshotCron: owner order, do not change. */
async function bbSnapshotCron(env, onPage) {
  return BBS.bbsRefresh(env, { onPage: onPage, fetchPage: async function (page, size, opt) {
    const hdrs = opt && opt.headers === "tennis" ? BB_TENNIS_READ_HEADERS : BB_SPORTY_HEADERS;
    const out = await sbGateFetch(env, "snapshot:" + page, BB_SPORTY_BASE + BBS.bbsListPath(page, size, opt && opt.hours), 25000, "list", hdrs, 60000);
    const parsed = sbParseUpstream(out);
    if (out && (out.gate === "cooldown" || out.gate === "busy" || out.gate === "unavailable")) return { status: 0, text: "", gateWait: out.gate, retryAfterMs: Math.max(0, Number(out.retryAfterSec) || 0) * 1000, error: "gate_" + out.gate };
    return { status: out && out.status || 0, text: out && out.text || "", rateLimited: parsed.rateLimited, error: out && out.error || null };
  } });
}
/* END LOCKED INPUT */
/* Design: A Cloudbet game is matched to its SportyBet id so it can be booked. */
var SRM_STOP = { basket: 1, basketball: 1, basquete: 1, basquet: 1, baloncesto: 1, pallacanestro: 1, bc: 1, bk: 1, kk: 1, cb: 1, cd: 1, club: 1, the: 1, de: 1, del: 1, da: 1, do: 1, la: 1, le: 1, fc: 1, sc: 1, ac: 1, as: 1, ca: 1, ec: 1, sk: 1, ks: 1, mks: 1, hc: 1, ehc: 1, hk: 1, team: 1, university: 1, univ: 1, of: 1, and: 1, sport: 1, sports: 1, sportiva: 0, ice: 1, hockey: 1 };
var SRM_GENERIC = { state: 1, st: 1, saint: 1, sankt: 1, san: 1, santa: 1, santo: 1, sao: 1, los: 1, las: 1, el: 1, new: 1, city: 1, north: 1, south: 1, east: 1, west: 1, central: 1, northern: 1, southern: 1, eastern: 1, western: 1, upper: 1, lower: 1, united: 1, real: 1, sporting: 1, athletic: 1, atletico: 1, atletica: 1, tech: 1, am: 1, college: 1, academy: 1, akademija: 1, academia: 1, cal: 1, union: 1, unione: 1, sportiva: 1, polisportiva: 1, women: 1, ladies: 1, jr: 1, ii: 1, iii: 1, b: 1, a: 1, m: 1, u: 1, uni: 1, uc: 1 };
/* LOCKED INPUT srmNorm: owner order, do not change. */
/* letters that do not come apart into a letter and an accent */
var SRM_LETTERS = { "ł": "l", "ø": "o", "đ": "d", "ð": "d", "æ": "ae", "œ": "oe", "ß": "ss", "þ": "th", "ı": "i" };
function srmNorm(s) { return String(s || "").toLowerCase().replace(/[łøđðæœßþı]/g, function (c) { return SRM_LETTERS[c]; }).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim(); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmWomen: owner order, do not change. */
function srmWomen(s) { return /\(w\)|\bwomen\b|\bwomens\b|\bfemenin|\bfeminin|\bladies\b|(^|\s)w$/i.test(String(s || "")); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmYouth: owner order, do not change. */
function srmYouth(s) { var m = /\bu\s?-?(\d{2})\b/i.exec(String(s || "")); return m ? m[1] : ""; }
/* END LOCKED INPUT */
/* LOCKED INPUT srmReserve: owner order, do not change. */
function srmReserve(s) { return /(\s|^)(b|ii|2|res|reserves?|jun|juniors?)$/i.test(srmNorm(String(s || "").replace(/\(w\)/ig, " "))) || /ii/i.test(String(s || "")); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmToks: owner order, do not change. */
function srmToks(s) { return srmNorm(String(s || "").replace(/\(w\)/ig, " ")).split(" ").filter(function (t) { return t && !SRM_STOP[t] && !/^u\d{2}$/.test(t) && t !== "w"; }); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmSim: owner order, do not change. */
function srmSim(x, y) {
  if (x === y) return 1; if (x.length < 5 || y.length < 5) return 0;
  var m = x.length, n = y.length, d = []; for (var i = 0; i <= m; i++) { d[i] = [i]; } for (var j = 0; j <= n; j++) d[0][j] = j;
  for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
  return 1 - d[m][n] / Math.max(m, n);
}
/* END LOCKED INPUT */
/* LOCKED INPUT srmLike: owner order, do not change. */
function srmLike(x, y) { return x === y || srmSim(x, y) >= 0.8 || (Math.min(x.length, y.length) >= 6 && (x.indexOf(y) === 0 || y.indexOf(x) === 0)); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmTeamScore: owner order, do not change. */
function srmTeamScore(cb, t, gw) {
  if (!t) return 0;
  var names = [t.name, t.mediumname, t.name && t.nickname ? t.name + " " + t.nickname : ""].filter(Boolean);
  if (srmWomen(cb) !== (gw === true || names.some(srmWomen))) return 0;
  if (srmYouth(cb) !== (srmYouth(t.name) || srmYouth(t.mediumname))) return 0;
  if (srmReserve(cb) !== names.some(srmReserve)) return 0;
  var a = srmToks(cb), ac = a.join(""), best = 0;
  if (!a.length) return 0;
  names.forEach(function (n) {
    var b = srmToks(n), bc = b.join("");
    if (!b.length) return;
    if (ac === bc) { best = Math.max(best, 1); return; }
    var adc = a.filter(function (x) { return !SRM_GENERIC[x]; }).join(""), bdc = b.filter(function (x) { return !SRM_GENERIC[x]; }).join("");
    if (Math.min(adc.length, bdc.length) >= 5 && (ac.indexOf(bc) >= 0 || bc.indexOf(ac) >= 0)) best = Math.max(best, 0.9);
    var ad = a.filter(function (x) { return !SRM_GENERIC[x]; }), bd = b.filter(function (x) { return !SRM_GENERIC[x]; });
    var shared = ad.filter(function (x) { return x.length >= 3 && bd.indexOf(x) >= 0; }).length, apart = false;
    if (shared && ad.length && bd.length && shared / Math.min(ad.length, bd.length) >= 0.5) {
      var aOnly = ad.filter(function (x) { return bd.indexOf(x) < 0; }), bOnly = bd.filter(function (x) { return ad.indexOf(x) < 0; });
      /* "Real Madrid" and "Madrid Estudiantes": a general word on one side and an own word on the other do not fit */
      var plain = function (l, o) { return l.filter(function (x) { return SRM_GENERIC[x] && x.length >= 4 && o.indexOf(x) < 0; }); };
      if (!aOnly.length && bOnly.length && plain(a, b).length) { aOnly = plain(a, b); apart = true; }
      if (!bOnly.length && aOnly.length && plain(b, a).length) { bOnly = plain(b, a); apart = true; }
      var clash = aOnly.length && bOnly.length && !aOnly.some(function (x) { return bOnly.some(function (y) { return srmLike(x, y); }); });
      best = Math.max(best, clash ? (shared >= 2 ? 0.7 : 0.55) : 0.8);
    }
    var pre = ad.length && bd.length && ad.every(function (x) { return x.length < 4 || bd.some(function (y) { return srmLike(x, y); }); }) && bd.some(function (y) { return y.length >= 4 && ad.some(function (x) { return srmLike(x, y); }); });
      if (pre && !apart) best = Math.max(best, 0.65);
    });
    var ab = String(t.abbr || "").toLowerCase();
  if (ab && ab.length >= 3 && srmNorm(cb).split(" ")[0] === ab) {
    /* the short name counts only when the other words of the two names do not contradict it */
    var all = srmToks([t.name, t.mediumname, t.nickname].filter(Boolean).join(" ")), word = function (x) { return x !== ab && x.length >= 4 && !SRM_GENERIC[x]; };
    var own = srmToks(cb).filter(word), theirs = all.filter(word);
    if (!own.length || own.some(function (x) { return theirs.some(function (y) { return srmLike(x, y); }); }) || ab.length >= 4 && all.indexOf(ab) < 0) best = Math.max(best, 0.75);
  }
  /* the club name is known and the other name has an own word that fits none of its words: two different teams */
  if (best < 1 && t.nickname) {
    var words = function (l) { return l.filter(function (x) { return x.length >= 4 && !SRM_GENERIC[x] && x !== ab; }); }, mine = words(srmToks(cb)), full = srmToks([t.name, t.mediumname, t.nickname].filter(Boolean).join(" "));
    if (mine.length && !mine.some(function (x) { return full.some(function (y) { return srmLike(x, y); }); })) best = Math.min(best, 0.55);
  }
  return best;
}
/* END LOCKED INPUT */
/* LOCKED INPUT srmFind: owner order, do not change. */
function srmFind(games, home, away, startMs) {
  var t = Number(startMs) / 1000, c = [], seen = {};
  (games || []).forEach(function (g) {
    if (!g || seen[g._id]) return; seen[g._id] = 1;
    var dt = Math.abs(Number(g._dt && g._dt.uts) - t);
    if (!(dt <= 3 * 3600)) return;
    var h = srmTeamScore(home, g.teams && g.teams.home, g.__w), a = srmTeamScore(away, g.teams && g.teams.away, g.__w);
    if (h >= 0.65 && a >= 0.65) c.push({ id: String(g._id), score: h + a - dt / 36000, h: h, a: a });
  });
  if (!c.length) return null;
  c.sort(function (x, y) { return y.score - x.score; });
  if (c.length > 1 && c[0].score - c[1].score < 0.3) return null;
  return c[0];
}
/* END LOCKED INPUT */


/* LOCKED INPUT srmFlatten: owner order, do not change. */
function srmFlatten(js) {
  var out = [];
  try {
    var list = function (x) { return Array.isArray(x) ? x.filter(function (y) { return y && typeof y === "object"; }) : []; }; /* a broken country, league or game is left out, the others stay */
    list(js.doc[0].data.sport.realcategories).forEach(function (c) { list(c.tournaments).forEach(function (t) { var w = /women|womens|femenin|feminin|ladies|\bw\b/i.test(String(t.name || "")); list(t.matches).forEach(function (m) { if (m.teams && m.teams.home && m.teams.away && m._id) { m.__w = w; out.push(m); } }); }); });
  } catch (_e) {}
  return out;
}
/* END LOCKED INPUT */

var SRID_PREFIX = "srid/v1/", SRID_DAY_TTL_MS = 3 * 3600e3, SRID_MEM = {};
/* LOCKED INPUT sridCompact: owner order, do not change. */
function sridCompact(js) {
  return srmFlatten(js).map(function (g) {
    const t = function (x) { x = x || {}; return { name: x.name || "", mediumname: x.mediumname || "", nickname: x.nickname || "", abbr: x.abbr || "" }; };
    return { _id: g._id, _dt: { uts: Number(g._dt && g._dt.uts) || 0 }, __w: !!g.__w, teams: { home: t(g.teams.home), away: t(g.teams.away) } };
  });
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridDay: owner order, do not change. */
async function sridDay(env, sport, date, maxAgeMs) {
  const key = sport + "-" + date, now = Date.now(), mem = SRID_MEM[key];
  const old = maxAgeMs > 0 ? maxAgeMs : SRID_DAY_TTL_MS;
  if (mem && now - mem.at < 10 * 60e3 && !(maxAgeMs > 0 && now - Number(mem.read || 0) >= old)) return mem.games;
  let stored = null;
  try { const o = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get(SRID_PREFIX + "day-" + key + ".json") : null; stored = o ? JSON.parse(await o.text()) : null; } catch (_e) { stored = null; }
  if (stored && Array.isArray(stored.games) && now - Number(stored.at || 0) < old) { SRID_MEM[key] = { at: now, read: Number(stored.at) || 0, games: stored.games }; return stored.games; }
  try {
    const r = await fetch(SB_SR_GISMO_BASE + "sport_matches/" + sport + "/" + date + "/1", { headers: { Accept: "application/json", Origin: "https://www.sportradar.com", Referer: "https://www.sportradar.com/", "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" }, signal: AbortSignal.timeout(8000) });
    if (r.ok) {
      const games = sridCompact(await r.json());
      if (games.length) {
        try { await env.BRAIN_BUCKET.put(SRID_PREFIX + "day-" + key + ".json", JSON.stringify({ at: now, games: games }), { httpMetadata: { contentType: "application/json" } }); } catch (_p) {}
        SRID_MEM[key] = { at: now, read: now, games: games }; return games;
      }
    }
  } catch (_f) {}
  const g = stored && Array.isArray(stored.games) ? stored.games : [];
  SRID_MEM[key] = { at: now - 9 * 60e3, games: g };
  return g;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridResolve: owner order, do not change. */
async function sridResolve(env, sport, home, away, startMs, maxAgeMs) {
  startMs = Number(startMs);
  if (!(startMs > 0) || !home || !away) return null;
  const d = new Date(startMs), day = d.toISOString().slice(0, 10), dates = [day], h = d.getUTCHours();
  if (h < 3) dates.push(new Date(startMs - 86400e3).toISOString().slice(0, 10));
  if (h >= 21) dates.push(new Date(startMs + 86400e3).toISOString().slice(0, 10));
  let games = [];
  for (const dt of dates) games = games.concat(await sridDay(env, sport, dt, maxAgeMs));
  const r = srmFind(games, home, away, startMs);
  return r ? "sr:match:" + r.id : null;
}
/* END LOCKED INPUT */
var SRID_SPORT = "2";
var BB_CB_FALLBACK_AGE_MS = 90 * 60e3;
/* Design: a stored SportyBet copy older than 90 minutes never takes the place of Cloudbet's line. It is used only for a game Cloudbet has no answer for. */
async function bbSportyLines(request, url, env, ctx) {
  const idx = /^\/sporty\/(list|events?)$/.test(url.pathname) && env && env.BRAIN_BUCKET ? await BBS.bbsIndex(env).catch(function () { return null; }) : null;
  /* the games of the next hours are read more often than the later pages: every game is judged by its own age further on */
  if (!idx || Date.now() - Math.max(Number(idx.at) || 0, Number(idx.soonAt) || 0) <= BB_CB_FALLBACK_AGE_MS) return bbSportyRoute(request, url, env, ctx);
  const B = env.BRAIN_BUCKET, own = {};
  ["put", "delete", "list", "head"].forEach(function (f) { own[f] = function () { return B[f].apply(B, arguments); }; });
  own.get = function (key, opts) { return String(key).indexOf(BBS.BBS_PREFIX) === 0 ? Promise.resolve(null) : B.get(key, opts); };
  const now = await bbSportyRoute(request, url, Object.assign({}, env, { BRAIN_BUCKET: own }), ctx);
  if (now && now.status === 200 && url.pathname !== "/sporty/events") return now;
  const js = now && now.status === 200 ? await now.clone().json().catch(function () { return null; }) : null;
  if (js && js.events) Object.keys(js.events).forEach(function (k) { const e = js.events[k], m = e && (e.markets || e.data && e.data.markets); if (!(m && m.length)) { delete js.events[k]; js.missing = (js.missing || []).concat(k); } });
  if (js && !(js.missing && js.missing.length)) return now;
  const old = await bbSportyRoute(request, url, env, ctx);
  if (!js) return old;
  if (!old || old.status !== 200) return now;
  const oj = await old.json();
  oj.events = Object.assign({}, oj.events, js.events);
  if (Array.isArray(oj.missing)) oj.missing = oj.missing.filter(function (k) { return !Object.prototype.hasOwnProperty.call(oj.events, String(k)); });
  if (oj.count != null) oj.count = Object.keys(oj.events).length;
  return bbSportyJson(oj, 200, BB_SPORTY_CORS);
}
