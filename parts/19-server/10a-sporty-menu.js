/* PART of new-worker.js. */
/* Design (owner's order of 30 Dec 2026: handicap and total together, assists, free throws and the 2-points made as normal predictions with their lines and prices): the list that SportyBet is
   read for holds ten markets only. To know under which number it keeps the others, ONE game is read in full, ONE time, in the place of a reading of the list that was due: no request is added,
   the pauses and the daily cap count for it too. Only the names, numbers and outcomes are kept, never a line or a price. An answer that fails is tried again after 6 hours, five times at most. */
var BB_MENU_KEY = "bb-sb-snapshot/v1/menu.json", BB_MENU_TRIES = 5, BB_MENU_WAIT = 6 * 3600e3;
function bbMenuOf(d) {
  const out = {}, put = function (s) { let t = String(s == null ? "" : s).slice(0, 120); [[d.homeTeamName, "{home}"], [d.awayTeamName, "{away}"]].forEach(function (x) { if (x[0]) t = t.split(String(x[0])).join(x[1]); }); return t; };
  for (const m of Array.isArray(d && d.markets) ? d.markets : []) {
    if (!m || m.id == null) continue; const k = String(m.id), o = out[k] || (out[k] = { name: put(m.name || m.desc), spec: String(m.specifier || "").slice(0, 120), n: 0, outcomes: [] }); o.n++;
    if (!o.outcomes.length) o.outcomes = (Array.isArray(m.outcomes) ? m.outcomes : []).slice(0, 12).map(function (x) { return [String(x && x.id), put(x && x.desc)]; });
  }
  return out;
}
/* the game with the longest menu of the next 36 hours */
function bbMenuGame(events, now) { return (events || []).filter(function (e) { return e && e.estimateStartTime > now + 36e5 && e.estimateStartTime < now + 36 * 36e5; }).sort(function (a, b) { return (Number(b.totalMarketSize) || 0) - (Number(a.totalMarketSize) || 0); })[0] || null; }
/* true: this turn went to the menu, the list waits for the next one */
async function bbMenuTick(env, now, ask) {
  const B = env && env.BRAIN_BUCKET; if (!B) return false;
  const menu = (await bbReadJson(B, BB_MENU_KEY)) || { v: 1, tries: 0, at: 0 }; if (menu.markets || menu.tries >= BB_MENU_TRIES || now - menu.at < BB_MENU_WAIT) return false;
  const metaKey = BBS.BBS_PREFIX + "meta.json", meta = (await bbReadJson(B, metaKey)) || {};
  if (meta.lastErr || !(now - Number(meta.lastOkAt) < 36e5) || Number(meta.dayCount) >= BBS.BBS_DAILY_CAP) return false;
  const snap = await bbReadJson(B, BBS.BBS_PREFIX + "snap.json"); if (!snap || !BBS.bbsDue(snap, meta, now).due) return false;
  const g = bbMenuGame(snap.events, now); if (!g) return false;
  let out; try { out = await ask(BB_SPORTY_BASE + "event?eventId=" + encodeURIComponent(g.eventId) + "&productId=3", meta.liftedAt ? BB_TENNIS_READ_HEADERS : BB_SPORTY_HEADERS); } catch (e) { out = { status: 0, text: "", error: String(e && e.message || e) }; }
  if (out && (out.gate === "cooldown" || out.gate === "busy" || out.gate === "unavailable")) return false; /* nothing was asked */
  const p = sbParseUpstream(out); meta.lastAt = now; meta.dayCount = (Number(meta.dayCount) || 0) + 1;
  if (p.rateLimited) { meta.pauseMs = BBS.BBS_PAUSE0_MS; meta.pausedUntil = now + meta.pauseMs; meta.limitedTotal = (meta.limitedTotal || 0) + 1; meta.lastLimitAt = now; }
  meta.log = (meta.log || []).slice(-119); meta.log.push({ at: now, page: "menu", status: out && out.status, biz: p.biz });
  let d = null; try { d = JSON.parse(out.text).data; } catch (_e) { d = null; } const markets = bbMenuOf(d || {}), got = Object.keys(markets).length;
  await B.put(BB_MENU_KEY, JSON.stringify({ v: 1, at: now, tries: menu.tries + 1, league: g.__tn || "", error: got ? null : "http " + (out && out.status) + (p.biz != null ? ", code " + p.biz : ""), markets: got ? markets : null }), { httpMetadata: { contentType: "application/json" } });
  await B.put(metaKey, JSON.stringify(meta), { httpMetadata: { contentType: "application/json" } }); return true;
}
