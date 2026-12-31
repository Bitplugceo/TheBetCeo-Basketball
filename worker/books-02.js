/* Split part 2 of 3 of worker/books.js (maximum-split pilot; behaviour unchanged). */
import { PREFIX, SPORT, MARKETS, FULL, FEW, SUPER, PER_RUN, BLOCKED, AHEAD_H, FAR_MIN } from "./books-sport.js";
import { BOOKS, HOUR, LIST_MS, MAX_AGE_MS, MIN, PAUSE0, PAUSE_MAX, ask, boxes, listOf, nextGames, readOf } from "./books-01.js";
export async function round(env, deps, now, name, all) {
  const set = BOOKS[name], B = env.BRAIN_BUCKET, m = all[name] = all[name] && typeof all[name] === "object" ? all[name] : {}, day = new Date(now).toISOString().slice(0, 10);
  if (m.day !== day) { m.day = day; m.reads = 0; m.failed = 0; m.kept = 0; }
  if (Number(m.pausedUntil) > now) return; m.games = m.games && typeof m.games === "object" ? m.games : {};
  const bad = (r, what) => { m.failed++; m.err = what + " " + r.error; m.errAt = now; if (r.refused || (m.row = (Number(m.row) || 0) + 1) >= 3) { m.pauseMs = r.error === "http_403" || r.error === "http_451" ? PAUSE_MAX : Math.min(PAUSE_MAX, m.pauseMs ? m.pauseMs * 2 : PAUSE0); m.pausedUntil = now + m.pauseMs; m.row = 0; return true; } return false; };
  const good = () => { m.row = 0; m.pauseMs = 0; m.okAt = now; };
  if (now - (Number(m.listAt) || 0) >= set.listEveryMs - 30e3) {
    /* a long list comes in pages, one in each run; the games of the last page read end the round */
    if (m.reads >= set.dailyCap) return; m.reads++; const page = Number(m.page) > 1 ? m.page : 1; if (page === 1) m.roundAt = now;
    const r = await listOf[name](deps, now, page); if (!r.error && !r.games) r.error = "no_list";
    if (r.error) { if (bad(r, "list")) return; }
    else {
      good(); for (const id of Object.keys(r.games)) { const g = r.games[id], had = m.games[id]; if (g.at - now <= LIST_MS) m.games[id] = Object.assign(g, { s: now }, had ? { r: had.r, n: had.n, k: had.k } : {}); }
      if (r.more && page < 6) m.page = page + 1;
      else { m.page = 1; m.listAt = now; const old = Object.keys(m.games).filter((id) => m.games[id].at < now - 3 * HOUR || !(m.games[id].s >= m.roundAt) && m.games[id].at > now), gone = old.filter((id) => m.games[id].k); for (const id of old) delete m.games[id];
        /* a game that is over or was taken down is thrown away */
        if (gone.length && B.delete) await B.delete(gone.map((id) => PREFIX + name + "/" + id + ".json")); }
    }
  }
  /* Superbet is asked only for a game Bangbet does not list, shows little of, or has given no answer for in 90 minutes, and in the leagues of SUPER.always */
  const bang = all.bangbet && all.bangbet.games || {}, wanted = name === "superbet" ? (id, g) => { const b = bang[id]; return g.at - now <= 6 * HOUR && (!b || (SUPER.always || []).includes(b.t) || Number(all.bangbet.pausedUntil) > now || Number(b.r) > 0 && !(Number(b.n) >= FULL && now - Number(b.k) <= MAX_AGE_MS)); } : null;
  for (const id of nextGames(m.games, now, set.perRun, wanted)) {
    if (m.reads >= set.dailyCap) return; m.reads++; const g = m.games[id]; g.r = now;
    const r = await readOf[name](deps, id, g); if (r.error === "other_game") { m.failed++; g.n = 0; continue; } /* the game was taken down: no refusal */
    if (r.error) { if (bad(r, "game")) return; continue; }
    good(); g.n = boxes(r.p); g.k = now; m.kept++;
    const kept = await store(B, name, id, g, r, now); if (deps.kept) deps.kept(kept, g);
  }
}
/* one answer is put away. A box that is not in it any more keeps its last line for 90 minutes, without a price: the bookmaker has closed it for the moment */
export const KEY = (name, id) => PREFIX + name + "/" + id + ".json", boxOf = (key) => key.split("|")[0], JSON_TYPE = { httpMetadata: { contentType: "application/json" } };
export async function store(B, name, id, g, r, now) {
  let was = null; try { const o = await B.get(KEY(name, id)); was = o ? JSON.parse(await o.text()) : null; } catch (_e) { was = null; }
  const open = new Set(Object.keys(r.p).map(boxOf)), shut = {}; for (const k of Object.keys(r.shut || {})) if (!open.has(boxOf(k))) shut[k] = now;
  const said = new Set(Object.keys(shut).map(boxOf)), older = (k, at) => { if (at > 0 && now - at <= MAX_AGE_MS && !open.has(boxOf(k)) && !said.has(boxOf(k))) shut[k] = at; };
  if (was && was.v === 1) { for (const k of Object.keys(was.p || {})) older(k, was.at); for (const k of Object.keys(was.shut || {})) older(k, was.shut[k]); }
  const kept = { v: 1, book: name, id, at: now, start: g.at, home: g.h, away: g.a, league: g.l, p: r.p, ...(Object.keys(shut).length ? { shut } : {}) };
  await B.put(KEY(name, id), JSON.stringify(kept), JSON_TYPE); return kept;
}
/* the list of games as the timer last wrote it, held for half a minute */
export let MEM = null; const running = new Map();
export async function booksMeta(env, now = Date.now()) {
  if (MEM && MEM.B === env.BRAIN_BUCKET && now - MEM.at >= 0 && now - MEM.at < 30e3) return MEM.all;
  let all = {}; try { const o = await env.BRAIN_BUCKET.get(PREFIX + "meta.json"); all = o ? JSON.parse(await o.text()) || {} : {}; } catch (_e) { all = {}; }
  MEM = { B: env.BRAIN_BUCKET, at: now, all }; return all;
}
/* Design: a game that is opened gets the lines of this moment. A copy younger than maxAge is good enough; else Bangbet is asked, and Superbet too when Bangbet shows little of the game.
   A bookmaker that refuses here is left alone by everybody for a quarter of an hour. When nobody answers, the copies of the last 90 minutes count. */
export async function booksNow(env, deps, rawId, now = Date.now(), maxAge = MIN) {
  const id = (/^(?:sr:match:)?(\d{1,12})$/.exec(String(rawId || "")) || [])[1]; if (!id || !env || !env.BRAIN_BUCKET) return [];
  const kept = await booksRead(env, id, now), all = await booksMeta(env, now), have = (n) => kept.find((k) => k.book === n);
  let stop = {}; try { const o = await env.BRAIN_BUCKET.get(PREFIX + "stop.json"); stop = o ? JSON.parse(await o.text()) || {} : {}; } catch (_e) { stop = {}; }
  const one = (name) => {
    const g = all[name] && all[name].games && all[name].games[id], old = have(name); if (old && now - old.at < maxAge || now < Number(stop[name]) || now < Number(all[name] && all[name].pausedUntil) || g && g.at <= now) return null;
    if (name === "superbet" && !g) return null; /* it is asked by a number of its own, which only its list knows */
    const k = name + id; if (!running.has(k)) running.set(k, (async () => {
      const r = await readOf[name](deps, id, g || {}); if (r.refused) { stop[name] = now + PAUSE0; await env.BRAIN_BUCKET.put(PREFIX + "stop.json", JSON.stringify(stop), JSON_TYPE); }
      const game = r.g && r.g.at > 0 ? r.g : g; return r.error || !game || !(game.at > now) ? null : store(env.BRAIN_BUCKET, name, id, game, r, now);
    })().catch(() => null).finally(() => running.delete(k)));
    return running.get(k);
  };
  const put = (k) => { if (!k) return; const i = kept.findIndex((x) => x.book === k.book); if (i < 0) kept.push(k); else kept[i] = k; };
  put(await one("bangbet")); const b = have("bangbet"), bg = all.bangbet && all.bangbet.games && all.bangbet.games[id]; if (BOOKS.superbet && !(b && boxes(b.p) >= FULL && !(bg && (SUPER.always || []).includes(bg.t)))) put(await one("superbet"));
  return kept;
}
export async function booksTick(env, deps, now) {
  const B = env && env.BRAIN_BUCKET; if (!B) return { ok: false, error: "no_store" }; now = now || Date.now();
  /* a memory that can not be read is no empty memory: this run asks nobody */
  let all = {}; { const o = await B.get(PREFIX + "meta.json"); if (o) { try { all = JSON.parse(await o.text()) || {}; } catch (_e) { all = {}; } } }
  { const o = await B.get(PREFIX + "stop.json").catch(() => null); let stop = {}; try { stop = o ? JSON.parse(await o.text()) || {} : {}; } catch (_e) { stop = {}; } for (const name of Object.keys(BOOKS)) if (Number(stop[name]) > now && all[name]) all[name].pausedUntil = Math.max(Number(all[name].pausedUntil) || 0, Number(stop[name])); }
  for (const name of Object.keys(BOOKS)) { try { await round(env, deps, now, name, all); } catch (e) { const m = all[name] = all[name] || {}; m.err = String(e && e.message || e).slice(0, 120); m.errAt = now; } }
  all.at = now; await B.put(PREFIX + "meta.json", JSON.stringify(all), { httpMetadata: { contentType: "application/json" } });
  return { ok: true };
}
/* the timer's other work goes first: this reader waits until all of it is done, so it never keeps a line waiting. It takes the place of ctx: const last = booksLast(ctx); ctx = last.ctx; ... last.run(bucket, now) */
export function booksLast(ctx, ask = (u, o) => fetch(u, Object.assign({ signal: AbortSignal.timeout(12000) }, o))) {
  const first = []; return {
    ctx: { waitUntil: (p) => { const q = Promise.resolve(p).catch(() => null); first.push(q); ctx.waitUntil(q); } },
    /* seen: what is done with the answers of this run ([[kept answer, the game in its list], ...]): the line recorder puts them away */
    run: (bucket, now, seen) => ctx.waitUntil(Promise.all(first).then(async () => { const got = []; await booksTick({ BRAIN_BUCKET: bucket }, { fetch: ask, kept: (k, g) => got.push([k, g]) }, now); if (seen && got.length) await seen(got); }).catch((e) => console.log("bookmakers", String(e && e.message || e)))),
  };
}
/* the kept prices of one game, never older than 90 minutes and never of a game that has started */
export async function booksRead(env, id, now) {
  const n = (/^(?:sr:match:)?(\d{1,12})$/.exec(String(id || "")) || [])[1], out = []; if (!n || !env || !env.BRAIN_BUCKET) return out;
  for (const name of Object.keys(BOOKS)) { try { const o = await env.BRAIN_BUCKET.get(PREFIX + name + "/" + n + ".json"), k = o ? JSON.parse(await o.text()) : null; if (k && k.v === 1 && k.p && now - k.at >= -MIN && now - k.at <= MAX_AGE_MS && k.start > now) out.push(k); } catch (_e) { /* the next bookmaker counts */ } }
  return out;
}
/* what the hourly report writes down: times and counts, never a price */
export function booksHealth(all, now) {
  return Object.keys(BOOKS).map((name) => { const m = all && all[name]; if (!m) return name + ": not asked yet";
    const g = Object.values(m.games || {}).filter((x) => x && x.at > now), ago = (t) => (Number(t) > 0 ? Math.round((now - t) / MIN) + " min ago" : "never"), soon = g.filter((x) => x.at - now <= 3 * HOUR), age = soon.filter((x) => x.k).map((x) => (now - x.k) / MIN).sort((a, b) => a - b);
    return name + ": last answer " + ago(m.okAt) + ", " + (m.reads || 0) + " reads today, " + (m.failed || 0) + " failed, " + g.length + " games listed; of the " + soon.length + " that start within 3 h " + age.length + " were read" + (age.length ? ", middle age " + Math.round(age[age.length >> 1]) + " min, oldest " + Math.round(age[age.length - 1]) + " min" : "") + ", " + FULL + " or more boxes in " + soon.filter((x) => x.n >= FULL).length + (Number(m.pausedUntil) > now ? "; paused for " + Math.round((m.pausedUntil - now) / MIN) + " more min" : "") + (m.err ? "; last error " + m.err + " " + ago(m.errAt) : ""); });
}
/* Design (owner's order of 30 Dec 2026): a prediction that has no price of its own gets, for the shadow measurement only, the price of another bookmaker at exactly the same market, line and side,
   with that bookmaker's name and the age of the price. It changes no line and no pick, and no page shows it. Nothing found is said with the reason, never filled in.
   asks: { id: the game, at: when it was predicted, market, part (quarter, period, set), line: as the bookmaker writes it (a handicap from the home side), side: its place in MARKETS, home, away: names when known, put } */
export const SAVED_MS = 30 * MIN, words = (t) => new Set(String(t || "").normalize("NFKD").toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").filter((w) => w.length > 2)), meet = (a, b) => { const x = words(a), y = words(b); return [...x].some((w) => y.has(w)); };
/* the two teams stand the other way round at this bookmaker */
export const crossed = (k, q) => !!(q.home && q.away) && meet(q.home, k.away) && meet(q.away, k.home) && !(meet(q.home, k.home) && meet(q.away, k.away));
