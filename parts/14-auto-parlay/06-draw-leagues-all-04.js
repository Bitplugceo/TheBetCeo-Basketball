/* PART of index.html. Inside , piece 5 of 15. */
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
