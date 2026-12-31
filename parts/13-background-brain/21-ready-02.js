/* PART of index.html. */
/* Design: one small question to the server; when nothing is newer it answers only that, and else only with the games that changed. The phone keeps the last complete file
   and the changes to it. */
var kept = null;
function pull(force) {
  if (busy) return busy;
  if (!force && st.at && !st.error && Date.now() - st.at < SOON_MS) return Promise.resolve(st.rows);
  busy = (async function () {
    var ctl = new AbortController, timer = setTimeout(function () { ctl.abort(); }, WAIT_MS);
    try {
      await fromPhone;
      var B = window.__bbALBridge, user = B.vaultUser();
      if (!user) throw new Error("no user");
      var res = await fetch(B.vaultUrl("ready") + (st.tag && kept && kept.steps.length < 40 ? "?have=" + encodeURIComponent(st.tag) : ""), { headers: { "X-Engine-User": user }, cache: "no-store", signal: ctl.signal });
      if (res.status === 401 && ++st.refused < 30) setTimeout(function () { if (!document.hidden) pull(true); }, 6e4);
      if (!res.ok) throw new Error("HTTP " + res.status);
      st.refused = 0;
      if (!/json/i.test(res.headers.get("content-type") || "")) {
        var buf = await res.arrayBuffer(), tag = res.headers.get("X-Ready-Tag") || "", part = false;
        /* a file that does not fit: the next question asks for the complete one */
        try { part = await take(buf, tag, "server"); } catch (e) { st.tag = ""; throw e; }
        use();
        if (part) kept.steps.push(buf); else kept = { tag: tag, at: Date.now(), buf: buf, steps: [] };
        diskPut("file", kept);
      }
      st.error = null;
    } catch (e) { st.error = String(e && e.message || e); }
    clearTimeout(timer);
    st.at = Date.now(); busy = null;
    return st.rows;
  })();
  return busy;
}
var fromPhone = (async function () {
  try {
    await new Promise(function (r) { if (document.readyState === "complete") r(); else window.addEventListener("load", r, { once: true }); });
    var got = await Promise.all([diskGet("file"), diskGet("books")]), now = Date.now(), b = got[1] || {};
    Object.keys(b).forEach(function (k) { if (b[k] && b[k].till > now) books[k] = b[k]; });
    if (got[0] && got[0].buf && !st.rows.length) {
      var f = got[0], steps = Array.isArray(f.steps) ? f.steps : [];
      await take(f.buf, f.tag || "", "phone"); kept = { tag: f.tag, at: f.at, buf: f.buf, steps: [] };
      try { for (var i = 0; i < steps.length; i++) { await take(steps[i], "", "phone"); kept.steps.push(steps[i]); } } catch (_s) {}
      use();
    }
  } catch (e) { st.error = "copy on the phone: " + String(e && e.message || e); }
})();

/* Design: the SportyBet number of a pick is asked for once per pick and kept until the game starts. */
function bookKey(p) { if (MoreMarkets.has(p.marketKey)) return String(p.marketKey).toLowerCase() + "|" + MoreMarkets.words(p); var line = p.displayLineUsed != null ? p.displayLineUsed : p.line, dir = /\b(OVER|UNDER)\b/.exec(String(p.displayPick || p.pick || "").toUpperCase()); var tx = String(p.displayPick || p.pick || "").toUpperCase(), sd = String(p.side || "").toLowerCase(), who = /\bTEAM A\b|\bHOME\b/.test(tx) ? "home" : /\bTEAM B\b|\bAWAY\b/.test(tx) ? "away" : sd === "home" || sd === "away" ? sd : ""; return [String(p.marketKey || "").toLowerCase(), Number(line), dir ? dir[1] : "", who].join("|"); }
function bookOf(id, p) { var b = books[id]; if (b && !(b.till > Date.now())) { delete books[id]; return null; } return b && b.of[bookKey(p)] || null; }
function keepBooks(id, picks) {
  var row = st.rows.concat(window.__bbALState && window.__bbALState.batches || []).find(function (r) { return r && String(r.id) === String(id); }), till = Number(row && row.eventDateMs);
  if (!(till > Date.now())) return;
  var b = books[id] || (books[id] = { till: till, of: {} }); b.till = till;
  (picks || []).forEach(function (p) { if (p && p.sportyBook) b.of[bookKey(p)] = p.sportyBook; });
  clearTimeout(keepBooks.t); keepBooks.t = setTimeout(function () { diskPut("books", books); }, 1500);
}

/* the games of a league that are predicted already stand in the list of matches at once, before the schedule of that league has come (shared/match-list.js) */
window.matchListKnown = function (league) {
  var sm = document.getElementById("fixturesTomorrowBtn"), day = new Date(); day.setHours(0, 0, 0, 0); if (sm && sm.classList.contains("active")) day.setDate(day.getDate() + 1); var from = Math.max(Date.now(), day.getTime()), to = new Date(day); to.setDate(to.getDate() + 1);
  return st.rows.filter(function (r) { var t = Number(r.eventDateMs); return r.readyInputs && t > from && t < to.getTime() && normalizeLeagueKey(r.league) === normalizeLeagueKey(league); }).map(function (r) {
    return { value: String(r.eventId), home: r.homeTeam || "", away: r.awayTeam || "", text: formatFixtureTime(new Date(Number(r.eventDateMs)).toISOString()) + " — " + (r.homeTeam || "") + " vs " + (r.awayTeam || "") };
  });
};
/* when a team of a ready game plays another game before it; 0 = not known or none */
function playsFirst(id) { var r = st.rows.find(function (x) { return String(x.id) === String(id); }); return Number(r && r.playsFirst) || 0; }
window.bbReady = { state: st, playsFirst: playsFirst, pull: pull, joined: joined, extra: extra, bookOf: bookOf, keepBooks: keepBooks };
setTimeout(function () { pull(true); }, 3000);
setInterval(function () { if (!document.hidden) pull(false); }, EVERY_MS);
document.addEventListener("visibilitychange", function () { if (!document.hidden) pull(false); });
})();
