/* PART of index.html. Inside , piece 5 of 15. */
function matchSportyTournamentToLeague(tournament, options) {
var t = tournament || {}, nz = typeof bbQxNorm === "function" ? bbQxNorm : function(x) {
return String(x || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
};
var name = nz(t.name);
if (!name || !Array.isArray(options) || !options.length) return null;
var cat = nz(t.category && typeof t.category === "object" ? t.category.name : t.categoryName || t.category || t.country || "");
if (!cat && t.sport && nz(t.sport.name || t.sport) !== "basketball") cat = nz(t.sport.name || t.sport);
var opts = options.map(function(o) {
var raw = String(o.t || ""), i = raw.indexOf(" - "), full = nz(raw), lg = i >= 0 ? nz(raw.slice(i + 3)) : full, co = i >= 0 ? nz(raw.slice(0, i)) : "";
return {
v: o.v,
full: full,
lg: lg,
co: co
};
});
var narrow = function(m) {
var u = [];
m.forEach(function(o) {
if (!u.some(function(x) { return String(x.v) === String(o.v); })) u.push(o);
});
var sameCountry = function(o) {
return !!o.co && (o.co === cat || spWordContains(cat, o.co) || spWordContains(o.co, cat));
};
/* the same league name in a country the app does not have is another league */
var sameAs = { "south korea": "republic of korea", "korea": "republic of korea", "united kingdom": "england", "great britain": "england", "turkey": "turkiye", "czech republic": "czechia", "taiwan": "chinese taipei", "united states": "usa" }[cat] || cat, wide = !cat || /^(international|world|europe)\b/.test(cat);
if (u.length === 1) return wide || u[0].co === "international" || sameCountry(u[0]) || u[0].co === sameAs ? u[0].v : null;
if (u.length > 1 && cat) {
var c = u.filter(function(o) {
return sameCountry(o) || !!o.co && o.co === sameAs;
});
if (c.length === 1) return c[0].v;
}
return null;
};
var ex = opts.filter(function(o) {
return name === o.full || name === o.lg || o.co && name === o.co + " " + o.lg || cat && cat + " " + name === o.full;
});
if (ex.length) return narrow(ex);
var dn = spDistinct(name);
var ct = opts.filter(function(o) {
return [ o.lg, o.full ].some(function(s) {
return s && (spWordContains(name, s) || spWordContains(s, name)) && spDistinct(s) === dn;
});
});
return ct.length ? narrow(ct) : null;
}
var _spMemo = {
at: null,
map: null
};
function spCache() {
return typeof _bbSpListCache !== "undefined" ? _bbSpListCache : null;
}
function spBase() {
return bbWorkerBase();
}
function spFresh() {
var c = spCache();
return !!(c && Array.isArray(c.events) && Date.now() - c.at < (typeof BB_SP_LIST_TTL !== "undefined" ? BB_SP_LIST_TTL : 3e5));
}
function allFresh() {
var c = spCache();
if (!c || !Array.isArray(c.events) || !c.events.length) return false;
if (c.early && !c.complete) return false;
var age = Date.now() - Number(c.at || 0);
if (age < (typeof BB_SP_LIST_TTL !== "undefined" ? BB_SP_LIST_TTL : 3e5)) return true;
return !!c.complete && !(Array.isArray(c.failedPages) && c.failedPages.length) && age < 15 * 60 * 1e3;
}
function spDayKeyOfMs(ms) {
var d = new Date(ms);
return "" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
}
function bbMatchBookTournamentToLeague(tournament, options) {
  var t = tournament || {}, opts = Array.isArray(options) ? options : [];
  /* Design: the competition's number at the results source decides first, because a league's name is written in many ways; the server sends the number along. */
  var ut = Number(t.ut) || Number((window.__bbCompUt || {})[String(t.id || t.__tid || "")]) || 0;
  if (ut && typeof SR_LEAGUES === "object" && SR_LEAGUES) {
    var byNumber = Array.from(new Set(opts.map(function (o) { return String(o && o.v || ""); }))).filter(function (k) { return SR_LEAGUES[k] && (SR_LEAGUES[k].ut || []).map(Number).indexOf(ut) >= 0; });
    if (byNumber.length === 1) return byNumber[0];
  }
  var named = matchSportyTournamentToLeague({ name: t.name || t.tournamentName || "", category: t.category || t.categoryName || t.country || "", sport: { name: "Basketball" } }, opts.filter(function (o) { return !/^sr_\d+$/.test(String(o && o.v || "")); })); /* a league that joined by itself is known by its number alone */
  if (named) return named;
  var rawId = String(t.id || t.__tid || t.key || t.competitionKey || "").toLowerCase();
  if (!rawId) return null;
  var slug = rawId.replace(/^basketball[-_:]?/, "").replace(/[^a-z0-9]+/g, "");
  if (!slug) return null;
  var parts = rawId.split(/[^a-z0-9]+/), ends = parts.map(function (_p, i) { return parts.slice(i).join(""); });
  var candidates = opts.filter(function (o) { return !/^sr_\d+$/.test(String(o && o.v || "")); }).map(function (o) {
    var key = String(o && o.v || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
    return { v: o && o.v, key: key };
  }).filter(function (o) { return o.key.length >= 3 && slug.endsWith(o.key) && ends.indexOf(o.key) >= 0; });
  if (!candidates.length) return null;
  candidates.sort(function (a, b) { return b.key.length - a.key.length || String(a.v).localeCompare(String(b.v)); });
  var longest = candidates[0].key.length;
  var best = candidates.filter(function (o) { return o.key.length === longest; });
  var unique = Array.from(new Set(best.map(function (o) { return String(o.v); })));
  return unique.length === 1 ? unique[0] : null;
}
function bbAllLeaguesForDay(dayKey) {
var c = spCache(), res = {
leagues: {},
unmatched: [],
total: 0,
failedPages: [],
at: c ? c.at : null
};
if (!c || !Array.isArray(c.events)) return res;
res.failedPages = Array.isArray(c.failedPages) ? c.failedPages.slice() : [];
if (_spMemo.at !== c.at || _spMemo.events !== c.events) {
_spMemo = {
at: c.at,
events: c.events,
map: new Map
};
}
var opts = leagueOptions(), now = Date.now(), groups = new Map, all = new Map;
c.events.forEach(function(e) {
if (!e) return;
var gk = String(e.__tid || e.__tn || ""), g0 = all.get(gk) || {
name: String(e.__tn || ""),
id: e.__tid || "",
category: String(e.__tcat || ""),
count: 0
};
g0.count++;
all.set(gk, g0);
var st = Number(e.estimateStartTime);
if (!(st > now) || spDayKeyOfMs(st) !== String(dayKey)) return;
var g = groups.get(gk) || {
name: g0.name,
id: g0.id,
category: g0.category,
count: 0
};
g.count++;
groups.set(gk, g);
});
groups.forEach(function(g, gk) {
var key;
if (_spMemo.map.has(gk)) key = _spMemo.map.get(gk); else {
key = bbMatchBookTournamentToLeague(g, opts);
_spMemo.map.set(gk, key);
}
res.total += g.count;
if (key) res.leagues[key] = (res.leagues[key] || 0) + g.count; else res.unmatched.push({
name: g.name,
count: g.count
});
});
res.unmatched.sort(function(a, b) {
return b.count - a.count || (a.name < b.name ? -1 : 1);
});
return res;
}
var _allTok = 0, _allLoading = false, _allErr = "", _allT0 = 0, _allTimer = null, _allLastTry = 0, _allRetryTimer = null;
function allStopTimer() {
if (_allTimer) {
try {
clearInterval(_allTimer);
} catch (e) {}
_allTimer = null;
}
}
function allSearchText() {
var s = $("apLeagueSearch");
return s && s.value || "";
}
function allEnsureList(force) {
var tok = ++_allTok;
_allErr = "";
_allLoading = true;
_allT0 = Date.now();
_allLastTry = Date.now();
if (_allRetryTimer) {
try {
clearTimeout(_allRetryTimer);
} catch (e) {}
_allRetryTimer = null;
}
allStopTimer();
_allTimer = setInterval(function() {
if (document.hidden) return;
var el = $("apLeagueCount");
if (_allLoading && el) el.textContent = "Loading… " + Math.round((Date.now() - _allT0) / 1e3) + "s";
}, 1e3);
drawLeagues(allSearchText());
var done = function(err) {
if (tok !== _allTok) return;
_allLoading = false;
_allErr = err ? String(err && err.message || err) : "";
if (err) bbApLog("ERROR", "List of games could not be loaded", { error: _allErr.slice(0, 140) });
allStopTimer();
drawLeagues(allSearchText());
};
try {
bbSportyGetListFast(spBase(), !!force).then(function() {
done(null);
}, function(e) {
var c = spCache();
if (c && Array.isArray(c.events) && c.events.length) {
done(null);
return;
}
done(e || "SportyBet list failed");
});
} catch (e) {
done(e);
}
}
function allPrefetch() {
try {
if (typeof bbSportyGetListFast === "function" && !spFresh()) {
var q = bbSportyGetListFast(spBase(), false);
if (q && q.catch) q.catch(function() {});
}
} catch (e) {}
}

function updateLeagueCount() {
var l = $("apLeagueList"), el = $("apLeagueCount");
if (!l || !el) return;
el.textContent = l.querySelectorAll("input").length + " shown · " + S.cfg.leagues.length + " selected";
}
  /* the letter a league stands under: a letter with an accent goes with its own letter */
  function apLetter(t) { var c = String(t || "").trim().charAt(0).normalize("NFD").charAt(0).toUpperCase(); c = { "Ø": "O", "Ł": "L", "Đ": "D", "Æ": "A", "Þ": "T" }[c] || c; return /^[A-Z]$/.test(c) ? c : "#"; }
function drawLeaguesAll(q) {
var list = $("apLeagueList");
if (!list) return;
var countEl = $("apLeagueCount"), az = $("apLeagueAZ");
q = String(q || "").toLowerCase().trim();
var msg = function(t, extra) {
list.innerHTML = '<div class="apMuted" style="padding:18px 8px">' + t + (extra || "") + "</div>";
};
var _rdDay = dayKeyOf(S.cfg.day), _rd = apReadyLeagues(_rdDay), _rdN = Object.keys(_rd).length;
if (_allLoading && !_rdN) {
msg("Loading games…");
if (countEl) countEl.textContent = "Loading… " + Math.round((Date.now() - _allT0) / 1e3) + "s";
if (az) az.innerHTML = "";
return;
}
if (!allFresh()) {
var _sc = spCache(), _haveStale = !!(_sc && Array.isArray(_sc.events) && _sc.events.length && !(_sc.early && !_sc.complete) && Date.now() - Number(_sc.at || 0) < 15 * 60 * 1e3);
if (!_allLoading && !_allErr && !_haveStale && Date.now() - _allLastTry > 6e4) {
allEnsureList(false);
return;
}
if (!_haveStale && !_rdN) {
msg("Could not load the games (" + esc(_allErr || "no data") + "). ", '<button type="button" id="apLeagueRetry">Retry</button>');
if (countEl) countEl.textContent = "0 shown · " + S.cfg.leagues.length + " selected";
if (az) az.innerHTML = "";
if (!_allRetryTimer) {
_allRetryTimer = setTimeout(function() {
_allRetryTimer = null;
if (!_allLoading && $("apLeagueModal").classList.contains("open")) allEnsureList(false);
}, 6e4);
}
return;
}
}
var dk = dayKeyOf(S.cfg.day), day = bbAllLeaguesForDay(dk), dayName = S.cfg.day === 1 ? "Tomorrow" : "Today";
var rows = leagueOptions().filter(function(l) {
return (Object.prototype.hasOwnProperty.call(day.leagues, l.v) || _rd[l.v]) && (!q || l.t.toLowerCase().indexOf(q) >= 0 || l.v.toLowerCase().indexOf(q) >= 0);
});
var collator;
try {
collator = new Intl.Collator(undefined, {
numeric: true,
sensitivity: "base"
});
} catch (_e) {
collator = null;
}
rows.sort(function(a, b) {
var na = apLetter(a.t) === "#", nb = apLetter(b.t) === "#"; if (na !== nb) return na ? -1 : 1; /* numbers and signs stand together, first */
var byName = collator ? collator.compare(a.t, b.t) : a.t.toLowerCase() < b.t.toLowerCase() ? -1 : a.t.toLowerCase() > b.t.toLowerCase() ? 1 : 0;
if (byName) return byName;
return a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
});
list.innerHTML = "";
list.scrollTop = 0;
var have = {}, last = null;
rows.forEach(function(l) {
var letter = apLetter(l.t);
if (letter !== last) {
var h = document.createElement("div");
h.className = "aplh";
h.textContent = letter;
if (!have[letter]) h.id = "apLL_" + letter;
list.appendChild(h);
have[letter] = 1;
last = letter;
}
var n = Math.max(Number(day.leagues[l.v]) || 0, _rd[l.v] ? _rd[l.v][0] : 0);
var lab = document.createElement("label"), cb = document.createElement("input");
cb.type = "checkbox";
cb.value = l.v;
cb.checked = S.cfg.leagues.indexOf(l.v) >= 0;
lab.appendChild(cb);
lab.appendChild(document.createTextNode(l.t + "  ·  " + n + " game" + (n === 1 ? "" : "s") + (_rd[l.v] ? "  ·  ⚡ " + _rd[l.v][0] + " ready" : "")));
list.appendChild(lab);
});
var extra = "";
if (!rows.length) {
var noMatches = q ? "No leagues match your search for " + dayName + "." : day.total === 0 ? "No basketball matches found for " + dayName + "." : "The list has " + day.total + " match" + (day.total === 1 ? "" : "es") + " for " + dayName + ", but none map to a league in your engine.";
extra += '<div class="apMuted" style="padding:18px 8px">' + esc(noMatches) + "</div>";
}
if (day.unmatched.length) { try { bbApLog("WARN", "Competitions are not mapped to the engine league registry", { count: day.unmatched.length }); } catch (_unmappedLog) {} }
if (day.failedPages.length) extra += '<div class="apMuted" style="padding:10px 8px">Some pages of the game list failed to load. List may be incomplete. <button type="button" id="apLeagueRetry">Retry</button></div>';
if (!allFresh()) extra += '<div class="apMuted" style="padding:10px 8px;font-size:12px">Showing the saved list of games — refresh will retry automatically.</div>';
if ((!allFresh() || day.failedPages.length) && !_allRetryTimer) {
_allRetryTimer = setTimeout(function() {
_allRetryTimer = null;
if (!_allLoading && $("apLeagueModal").classList.contains("open")) allEnsureList(!!day.failedPages.length);
}, 6e4);
}
if (extra) list.insertAdjacentHTML("beforeend", extra);
if (az) {
az.innerHTML = "";
((have["#"] ? "#" : "") + "ABCDEFGHIJKLMNOPQRSTUVWXYZ").split("").forEach(function(L) {
var b = document.createElement("b");
b.textContent = L;
b.dataset.l = L;
if (!have[L]) b.className = "off";
az.appendChild(b);
});
}
if (countEl) countEl.textContent = rows.length + " shown · " + S.cfg.leagues.length + " selected";
}
