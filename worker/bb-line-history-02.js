/* Split part 2 of 2 of worker/bb-line-history.js (maximum-split pilot; behaviour unchanged). */
import { HOUR, JSON_FILE, LH_BOOKS, LH_PREFIX, LH_SCORES_MS, lhPackBook, lhPackScores, lhPackSporty } from "./bb-line-history-01.js";

/* One timer run: the SportyBet page the snapshot has just read is saved, and the score list when it is due. */
export async function lhTick(env, deps, now) {
  const B = env && env.BRAIN_BUCKET; if (!B) return { ok: false, why: "no_store" };
  const save = (src, at, text) => B.put(LH_PREFIX + "raw/" + src + "-" + at + ".json", text, JSON_FILE), out = await lhScores(B, deps, now, save);
  if (deps.page) {
    const pack = lhPackSporty(deps.page.body, deps.page.page, deps.page.at); out.page = pack.g.length;
    if (pack.g.length) await save("sb", pack.at, JSON.stringify(pack)); else out.ok = false;
  }
  return out;
}
/* what the timer has just read at the other two bookmakers: one piece for each of them */
export async function lhBooks(env, list, now) {
  const B = env && env.BRAIN_BUCKET, out = {}; if (!B || !list || !list.length) return out;
  for (const book of Object.keys(LH_BOOKS)) { const pack = lhPackBook(book, list, now); if (pack.g.length) { await B.put(LH_PREFIX + "raw/" + pack.src + "-" + now + ".json", JSON.stringify(pack), JSON_FILE); out[pack.src] = pack.g.length; } }
  return out;
}
export async function lhScores(B, deps, now, save) {
  const key = LH_PREFIX + "state.json", task = "sr";
  /* its own notes could not be read once: nothing is asked or written this time */
  let st = {}, text0 = null; try { const o = await B.get(key); text0 = o ? await o.text() : ""; } catch (_e) { return { ok: false, task: null, why: "notes_not_read" }; }
  try { st = JSON.parse(text0 || "{}"); } catch (_e) { st = {}; } if (!st || typeof st !== "object" || Array.isArray(st)) st = {}; const at = Number(st.last && st.last.sr) || 0;
  if (Math.floor(now / LH_SCORES_MS) <= Math.floor(at / LH_SCORES_MS)) return { ok: true, task: null, why: "not_due" };
  const today = new Date(now).toISOString().slice(0, 10), s = Object.assign({}, st.sr); st = { last: { sr: now }, sr: s };
  if (s.day !== today) Object.assign(s, { before: s.day ? [s.day, s.tries, s.oks] : undefined, day: today, tries: 0, oks: 0, err: undefined, errAt: undefined /* a fault of yesterday is none of today */ });
  /* written before the work: a run that is cut off shows as a try without a success, and is not repeated at once */
  s.tries = (Number(s.tries) || 0) + 1; s.oks = Number(s.oks) || 0; await B.put(key, JSON.stringify(st), JSON_FILE);
  let n = null, why = null;
  try {
    s.turn = ((Number(s.turn) || 0) + 1) % 4;
    const day = new Date(now - (s.turn === 0 ? 0 : s.turn === 3 ? 2 : 1) * 24 * HOUR).toISOString().slice(0, 10), js = await deps.scores(day);
    const doc = js && Array.isArray(js.doc) && js.doc[0], sport = doc && doc.data && doc.data.sport;
    if (!js) why = "no_answer"; else if (!sport || !Array.isArray(sport.realcategories)) why = "unexpected_answer"; else { const pack = lhPackScores(js, day, now); n = pack.g.length; if (n) await save("sr", now, JSON.stringify(pack)); }
  } catch (e) { n = null; why = String(e && e.message || e).slice(0, 120); }
  if (n) { s.okAt = now; s.n = n; }
  if (n !== null) s.oks++; else { s.err = why; s.errAt = now; }
  await B.put(key, JSON.stringify(st), JSON_FILE);
  return { ok: n !== null, task, n, why };
}
