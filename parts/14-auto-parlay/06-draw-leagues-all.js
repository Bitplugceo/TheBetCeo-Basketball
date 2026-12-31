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
