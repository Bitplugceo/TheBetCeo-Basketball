/* the same text in the engines that have it: worker/book-log.js */
/* Design (owner's order of 31 Dec 2026: "fix this booking"): SportyBet refuses a whole slip and does not say for which leg. What it answered is kept, so the cause can be seen instead of guessed: when, its number and words, how many legs, and
   for each leg the number of its market with + when SportyBet's own list shows that line and - when it does not, where the engine knows that. No game, no pick, no price and no code. The last 120 answers; nothing waits for it and nothing stops by it. */
export const KEEP = 120;
const text = (v) => String(v == null ? "" : v).replace(/\d{5,}/g, "#").slice(0, 90);
export function bookEntry(selections, answer, now) {
  const a = answer || {}, ok = a.ok === true, legs = (Array.isArray(selections) ? selections : []).slice(0, 50).map((s) => String(s && s.marketId || "?").slice(0, 12) + (s && s.own === true ? "+" : s && s.own === false ? "-" : ""));
  return { at: now, ok, n: legs.length, biz: a.bizCode == null ? null : Number(a.bizCode), say: ok ? "" : text(a.error || a.message || a.reason), legs };
}
export async function bookNote(bucket, key, selections, answer, now = Date.now()) {
  try {
    if (!bucket || !Array.isArray(selections) || !selections.length) return false; let had = null; try { const o = await bucket.get(key); had = o ? JSON.parse(await o.text()) : null; } catch (_e) { had = null; }
    const list = (had && Array.isArray(had.list) ? had.list : []).concat(bookEntry(selections, answer, now)).slice(-KEEP);
    await bucket.put(key, JSON.stringify({ v: 1, list }), { httpMetadata: { contentType: "application/json" } }); return true;
  } catch (_n) { return false; }
}
/* for the report: the answers in words, and how the legs of taken slips differ from those of a refused slip of one, where the leg is known */
export function bookTell(log, now = Date.now()) {
  const L = (log && Array.isArray(log.list) ? log.list : []).filter((e) => now - e.at < 3 * 864e5); if (!L.length) return ["SportyBet bookings: none in the last three days."];
  const say = {}, one = {}; for (const e of L) { const k = e.ok ? "taken" : "refused (" + (e.biz == null ? "no number" : e.biz) + ", " + (e.say || "no words") + ")"; say[k] = (say[k] || 0) + 1; for (const m of e.ok ? e.legs : e.n === 1 ? e.legs : []) { const o = one[m] = one[m] || [0, 0]; o[e.ok ? 0 : 1]++; } }
  return ["SportyBet bookings of the last three days: " + L.length + " questions, " + Object.keys(say).map((k) => say[k] + " " + k).join("; ") + ".", "By market (+ its own list shows the line), taken / refused alone: " + Object.keys(one).sort().map((k) => k + " " + one[k].join("/")).join(", ") + ".",
    "The last ones: " + L.slice(-8).map((e) => new Date(e.at).toISOString().slice(5, 16) + " " + (e.ok ? "taken" : "refused") + " " + e.legs.join(" ")).join(" | ")];
}
