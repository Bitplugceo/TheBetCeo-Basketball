/* Split part 3 of 3 of worker/books.js (maximum-split pilot; behaviour unchanged). */
import { PREFIX, SPORT, MARKETS, FULL, FEW, SUPER, PER_RUN, BLOCKED, AHEAD_H, FAR_MIN } from "./books-sport.js";
import { MAX_AGE_MS, MIN, line, own, price } from "./books-01.js";
import { SAVED_MS, booksRead, crossed, round } from "./books-02.js";
export function shadowPrice(kept, q, now) {
  const none = (reason) => ({ v: 1, status: "PRICE_MISSING", reason }), line = q.line === null || q.line === undefined || q.line === "" ? NaN : Number(q.line), set = MARKETS[q.market]; if (!set || !(q.side >= 0 && q.side < set[0].length)) return none("MARKET_NOT_LISTED");
  if (set[1] && !Number.isFinite(line)) return none("NO_LINE"); if (!Array.isArray(kept) || !kept.length) return none("NO_OTHER_BOOK");
  const key = q.market + (q.part ? ":" + q.part : "") + "|" + (set[1] ? line + 0 || 0 : ""), good = (x) => typeof x === "number" && x > 1 && x < 1000; let why = "LINE_NOT_LISTED";
  for (const k of kept) {
    if (!(now - k.at <= MAX_AGE_MS)) { why = "TOO_OLD"; continue; } if (crossed(k, q)) { why = "TEAM_ORDER_UNKNOWN"; continue; }
    const row = Object.prototype.hasOwnProperty.call(k.p, key) ? k.p[key] : null; if (!Array.isArray(row) || !good(row[q.side])) continue;
    return { v: 1, status: "PRICED", reason: null, book: k.book, market: key, line: set[1] ? line + 0 || 0 : null, price: row[q.side], oppositePrice: row.length === 2 && good(row[1 - q.side]) ? row[1 - q.side] : null, quoteAt: k.at, ageMs: Math.max(0, now - k.at) };
  }
  return none(why);
}
export async function shadowPrices(bucket, asks, now = Date.now()) {
  try {
    /* a prediction that is saved long after it was made would get a price of another moment: it gets none */
    const late = (q) => !(q.at > 0) || Math.abs(now - q.at) > SAVED_MS, ids = [...new Set((asks || []).filter((q) => !late(q)).map((q) => String(q.id)))].slice(0, 60), kept = new Map();
    for (let i = 0; i < ids.length; i += 10) await Promise.all(ids.slice(i, i + 10).map(async (id) => { kept.set(id, await booksRead({ BRAIN_BUCKET: bucket }, id, now)); }));
    for (const q of asks || []) q.put(late(q) ? { v: 1, status: "PRICE_MISSING", reason: "SAVED_LATE" } : kept.has(String(q.id)) ? shadowPrice(kept.get(String(q.id)), q, now) : { v: 1, status: "PRICE_MISSING", reason: "NOT_LOOKED" });
  } catch (_e) { /* saving the prediction comes first */ }
}
/* for the log: how many predictions had a price of their own, how many one of another bookmaker, and why the rest had none. Counts only. rows: { paid, shadowPrice } */
export function shadowTell(rows) {
  const L = (rows || []).filter((x) => x && (Number(x.paid) > 1 || x.shadowPrice)), own = L.filter((x) => Number(x.paid) > 1).length, by = {}, why = {}, ages = []; for (const x of L) { if (Number(x.paid) > 1) continue; const s = x.shadowPrice; if (s.status === "PRICED") { by[s.book] = (by[s.book] || 0) + 1; ages.push(s.ageMs / MIN); } else why[s.reason] = (why[s.reason] || 0) + 1; }
  const n = ages.length, list = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + " " + v).join(", ") || "none"; ages.sort((a, b) => a - b);
  return "Prices (shadow): of " + L.length + " predictions " + own + " had their own bookmaker's price, " + n + " got one of another bookmaker at exactly the same line (" + list(by) + (n ? "; middle age " + Math.round(ages[n >> 1]) + " min, oldest " + Math.round(ages[n - 1]) + " min" : "") + "), " + (L.length - own - n) + " have none (" + list(why) + ").";
}
