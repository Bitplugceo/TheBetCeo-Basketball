/* PART of new-worker.js. */
/* Design (owner's order of 30 Dec 2026): the kept prices of one game from SportyBet's stored copy, then Bangbet, then Superbet, each with the bookmaker's name and the time it was read.
   They come over an address of their own, so the lines never wait for them and never change. Only prices of at most 90 minutes are handed out; no bookmaker is asked here. */
async function bbExtraPrices(request, url, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  const n = /^(?:sr:match:)?0*\d{1,12}$/.test(String(url.searchParams.get("id") || "").trim()) ? bbCbNum(url.searchParams.get("id")) : ""; if (!n) return bbSportyJson({ ok: false, error: "bad_id" }, 400, BB_SPORTY_CORS);
  const now = Date.now(), home = String(url.searchParams.get("h") || "").slice(0, 80), away = String(url.searchParams.get("a") || "").slice(0, 80);
  /* the number is SportyBet's own when a game of Cloudbet belongs to it; else it is Cloudbet's and the list of names knows the other */
  let sr = await sridCloudbetIdFor(env, n).catch(function () { return ""; }) ? n : "";
  if (!sr) { const M = await sridMapLoad(env).catch(function () { return null; }), k = M && sridMapGet(M, n); sr = k ? bbCbNum(k) : ""; }
  if (!sr) { const r = bbRealIds(await cbNamesLoad(env).catch(function () { return null; }), n); sr = r ? r.sr : ""; }
  const out = [], add = function (book, at, h, a, p) {
    const team = function (x, y) { return srmTeamScore(x, { name: y }, srmWomen(x)); }, straight = Math.min(team(home, h), team(away, a)), crossed = Math.min(team(home, a), team(away, h));
    if (Object.keys(p).length) out.push({ book: book, at: at, order: straight >= 0.65 && straight > crossed ? "same" : crossed >= 0.65 && crossed > straight ? "crossed" : "unknown", p: p });
  };
  if (sr) {
    const snap = await BBS.bbsEventResponse(env, "sr:match:" + sr).catch(function () { return null; }), d = snap && snap.status === 200 && snap.body.data;
    if (d && snap.ageMs <= BOOKS.MAX_AGE_MS && Number(d.estimateStartTime) > now) add("sportybet", now - snap.ageMs, d.homeTeamName, d.awayTeamName, BOOKS.sportyPrices(snap.body.markets));
    for (const k of await BOOKS.booksRead(env, sr, now)) add(k.book, k.at, k.home, k.away, k.p);
  }
  return bbSportyJson({ ok: true, at: now, known: !!sr, books: out }, 200, BB_SPORTY_CORS);
}
