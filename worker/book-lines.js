/* Design (owner's orders of 30 Dec 2026: "Let's use those 3 alone", "We should confirm all the lines together. Maybe sportybet own is 30 minutes old and the other two can use latest. That's what we will use"):
   one game's lines out of three bookmakers. Every box (a market, or one quarter of it) comes whole from one bookmaker: the one that was read last. Read within the same three minutes, Bangbet goes before
   SportyBet and SportyBet before Superbet. The others confirm it: how many show the same main line is counted. A line never gets the price of another line, moment or bookmaker, nothing older than 90 minutes
   counts, and a box nobody shows stays empty. A box that only stands closed keeps its line, without a price.
   The same file stands in all six engines; what differs between them is in books-sport.js. */
import { MARKETS, NAMES, PART_WORD } from "./books-sport.js"; import { sportyPrices, MAX_AGE_MS, crossed } from "./books.js";
const TIE_MS = 3 * 60e3, ORDER = ["bangbet", "sportybet", "superbet"], TITLE = { bangbet: "Bangbet", sportybet: "SportyBet", superbet: "Superbet" }, NTH = { 1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 5: "5th" };
const boxOf = (key) => key.split("|")[0], lineOf = (key) => { const s = key.split("|")[1]; return s === "" ? null : s.includes(",") ? s : Number(s); }; /* a total and a handicap at once stay together as they are */
/* canonical specifier everywhere: part order, separator and numeric spelling
   (quarternr=01, total=55.50) never change a line's identity */
export const canonSpec = (spec) => String(spec == null ? "" : spec).split(/[|&]/).map((x) => { const i = x.indexOf("="); if (i < 0) return x.trim().toLowerCase(); const k = x.slice(0, i).trim().toLowerCase(), v = x.slice(i + 1).trim(), n = Number(v); return k + "=" + (v !== "" && Number.isFinite(n) ? String(n + 0 || 0) : v); }).filter(Boolean).sort((a, b) => { const rank = (x) => x.startsWith("quarternr=") ? 0 : x.startsWith("total=") ? 1 : x.startsWith("hcp=") ? 2 : 3; return rank(a) - rank(b) || a.localeCompare(b); }).join("|");

/* SportyBet's stored copy of a game as one of the three; own: its own way to write each line, needed for booking; a market with sporty: true is a line SportyBet's list shows too */
export function sportyCopy(ev, at) {
  const own = {}, shut = {}, fav = {}, p = sportyPrices(ev.markets);
  for (const m of Array.isArray(ev.markets) ? ev.markets : []) for (const k of Object.keys(sportyPrices([Object.assign({}, m, { suspended: false, status: 0, outcomes: (m && m.outcomes || []).map((o) => (o ? { id: o.id, odds: 2, isActive: 1 } : o)) })]))) { own[k] = canonSpec(m.specifier); if (Number(m.favourite) === 1 || m.cbMain === true) fav[k] = 1; if (!p[k]) shut[k] = at; }
  return { v: 1, book: "sportybet", at, start: Number(ev.estimateStartTime), home: String(ev.homeTeamName || ""), away: String(ev.awayTeamName || ""), p, shut, own, fav };
}
/* the main line of a box: the pair closest to 50/50 */
export function mainKey(p, keys) {
  let best = null, gap = Infinity; for (const k of keys) { const v = p[k]; if (!v || v.length !== 2) continue; const g = Math.abs(1 / v[0] - 1 / v[1]); if (g < gap - 1e-9) { gap = g; best = k; } } return best || keys[0] || null;
}
const group = (p, ok = () => true) => { const out = {}; for (const k of Object.keys(p || {})) if (ok(k)) (out[boxOf(k)] = out[boxOf(k)] || []).push(k); return out; };
const pickNewest = (list) => { const top = Math.max(...list.map((c) => c.at)); return list.filter((c) => top - c.at <= TIE_MS).sort((a, b) => ORDER.indexOf(a.book) - ORDER.indexOf(b.book))[0]; };
function market(copy, key, prices, main, names, own, paid, table, offered, stale) {
  const [id, part] = boxOf(key).split(":"), [ids, ln, pn, set, words] = MARKETS[id], l = lineOf(key), two = ids[0] === "12" ? ["Over", "Under"] : ids[0] === "74" ? ["Yes", "No"] : [names.home, names.away];
  const text = String(table[id]).replace(/\bQ\b/, part ? (NTH[part] || part + "th") + " " + PART_WORD : "").replace(/\bH\b/, names.home).replace(/\bA\b/, names.away);
  /* the numbers of the outcomes stay what they are everywhere, so a pick can be booked at SportyBet as it stands */
  return { id, name: text, desc: text, specifier: canonSpec(own || [...Object.keys(set || {}).map((k) => k + "=" + set[k]), ...(ln ? [].concat(ln).map((k, i) => k + "=" + String(l).split(",")[i]) : []), part ? pn + "=" + part : ""].filter(Boolean).join("|")), status: paid && !prices ? 2 : 0, favourite: main ? 1 : 0, cbMain: main, suspended: !prices, book: copy.book, at: copy.at, sporty: !!(own && prices), sportyMarket: !!offered, ...(stale && !offered ? { sportyStale: true } : {}),
    outcomes: ids.map((o, i) => ({ id: o, desc: words ? words[i] : ids.length === 3 && ids[1] === "2" ? [names.home, "Draw", names.away][i] : two[i] || "", ...(paid ? { isActive: prices ? 1 : 0, ...(prices ? { paid: prices[i] } : {}) } : { odds: prices ? String(prices[i]) : null, status: 0, isActive: 1 }) })) };
}
/* copies: what is kept of one game, each { book, at, p, shut, own }. paid: the page shows no price, so it goes along under the name "paid", for the engine only. table: which markets, with their names. Returns { markets, books, confirm, lead, at } or null when nobody has a line of the last 90 minutes */
export function joinLines(copies, names, now, paid = false, table = NAMES, opts = {}) {
  const fit = (copies || []).filter((c) => c && c.p && ORDER.includes(c.book) && now - c.at >= -60e3 && now - c.at <= (opts.catalogueOnly && c.book === "sportybet" ? (Number(c.start) > now && Number(c.start) - now <= 6 * 3600e3 ? 4 : 8) * 3600e3 : MAX_AGE_MS)), first = names && names.home && names.away ? names : fit.find((c) => c.home) || {};
  /* a bookmaker that writes the two teams the other way round than the app does would put a handicap on the wrong team: it is left out, whichever it is */
  const good = fit.filter((c) => !(c.home && c.away && crossed(c, first))), served = (k) => Object.prototype.hasOwnProperty.call(table, boxOf(k).split(":")[0]);
  const open = good.map((c) => ({ c, g: group(c.p, served) })), shut = good.map((c) => ({ c, g: group(c.shut, (k) => served(k) && now - c.shut[k] <= MAX_AGE_MS) }));
  /* SportyBet catalogue check (owner 1 Jan 2027, LOCKED #103 market-level gate): whether SportyBet
     offers a market/line is catalogue knowledge. Its window aligns the snapshot keep: a game starting
     within 6 hours keeps its page 4 hours, a far game 8 hours. It must not die with the 90-minute
     line-freshness window, or a tomorrow game SportyBet plainly offers reads "Not offered". A catalogue
     copy older than its keep window is stale, said apart from not-offered. */
  const keepMs = (c) => (Number(c.start) > now && Number(c.start) - now <= 6 * 3600e3 ? 4 : 8) * 3600e3;
  const sportyCopies = (copies || []).filter((c) => c && c.book === "sportybet" && c.own && !(c.home && c.away && crossed(c, first)));
  const catalogue = sportyCopies.filter((c) => now - c.at >= -60e3 && now - c.at <= keepMs(c)).sort((a, b) => a.at - b.at);
  const catalogueStale = !catalogue.length && sportyCopies.some((c) => now - c.at > keepMs(c));
  const own = {}; for (const c of catalogue) for (const k of Object.keys(c.own || {})) own[k] = canonSpec(c.own[k]);
  const fav = Object.assign({}, ...catalogue.map((c) => c.fav || {}));
  const catP = Object.assign({}, ...catalogue.map((c) => c.p || {}));
  const offeredBoxes = new Set(Object.keys(own).filter(served).map(boxOf));
  /* SportyBet's favourite is the main line, authoritative over Bangbet's price-closest main */
  const mainOf = (keys, p) => keys.find((k) => fav[k]) || mainKey(p, keys);
  const boxes = new Set([...open, ...shut].flatMap((x) => Object.keys(x.g))), markets = [], confirm = { boxes: 0, same: 0, near: 0, other: 0, alone: 0, closed: 0 }, count = {};
  for (const box of [...boxes].sort((a, b) => a.localeCompare(b, "en", { numeric: true }))) {
    const has = open.filter((x) => x.g[box]); confirm.boxes++;
    if (!has.length) { /* closed everywhere: the line of the one that showed it last */
      const c = pickNewest(shut.filter((x) => x.g[box]).map((x) => ({ book: x.c.book, at: Math.max(...x.g[box].map((k) => x.c.shut[k])), keys: x.g[box] }))), main = c.keys.find((k) => fav[k]) || c.keys[Math.floor((c.keys.length - 1) / 2)]; confirm.closed++;
      for (const k of c.keys) markets.push(market(c, k, null, k === main, names, own[k], paid, table, offeredBoxes.has(box), catalogueStale)); continue;
    }
    const top = pickNewest(has.map((x) => x.c)), mine = has.find((x) => x.c === top).g[box].slice(), others = has.filter((x) => x.c !== top).map((x) => [x.c.book, lineOf(mainKey(x.c.p, x.g[box]))]);
    const srcOf = {}; for (const k of Object.keys(fav)) if (boxOf(k) === box && served(k) && !mine.includes(k) && catP[k]) { mine.push(k); srcOf[k] = catalogue.filter((c) => c.p && c.p[k]).pop() || top; }
    const main = mainOf(mine, top.p);
    count[top.book] = (count[top.book] || 0) + 1; const at = lineOf(main);
    if (!others.length) confirm.alone++; else if (others.some(([, l]) => l === at)) confirm.same++; else if (others.some(([, l]) => Math.abs(l - at) <= 1)) confirm.near++; else confirm.other++;
    for (const k of mine) { const m = market(srcOf[k] || top, k, top.p[k] || catP[k], k === main, names, own[k], paid, table, offeredBoxes.has(box), catalogueStale); if (k === main && others.length) m.others = Object.fromEntries(others); markets.push(m); }
  }
  if (!markets.length) return null;
  const lead = Object.keys(count).sort((a, b) => count[b] - count[a] || ORDER.indexOf(a) - ORDER.indexOf(b))[0] || markets[0].book;
  return { markets, confirm, lead, leadName: TITLE[lead], at: good.find((c) => c.book === lead).at, books: Object.fromEntries(good.map((c) => [c.book, { at: c.at, ageMs: Math.max(0, now - c.at), boxes: Object.keys(group(c.p, served)).length, leads: count[c.book] || 0 }])) };
}
/* the games of the three as one list, each game once: [{ id, at, home, away, hi, ai, t: league number, tn, c: country number, cn, ut }]. sporty: SportyBet's stored games */
export function joinGames(all, sporty, now) {
  const out = new Map(), num = (v) => (/(\d+)$/.exec(String(v == null ? "" : v)) || [])[1] || "";
  for (const e of sporty || []) { const id = num(e && e.eventId); if (!id || !(e.estimateStartTime > now)) continue; const cat = e.sport && e.sport.category || {}; out.set(id, { id, at: Number(e.estimateStartTime), home: e.homeTeamName, away: e.awayTeamName, hi: num(e.homeTeamId), ai: num(e.awayTeamId), t: num(e.__tid), tn: String(e.__tn || ""), c: num(cat.id), cn: String(e.__tcat || cat.name || ""), from: "sportybet" }); }
  const G = all && all.bangbet && all.bangbet.games || {};
  for (const id of Object.keys(G)) { const g = G[id]; if (!(g.at > now) || !g.h || !g.a) continue; const had = out.get(id), i = g.l.indexOf(" - ");
    /* the newer list knows the start; SportyBet's own words for country and league stay */
    if (had) { if (Number(g.s) > 0) had.at = g.at; had.hi = had.hi || g.hi || ""; had.ai = had.ai || g.ai || ""; had.from = "both"; continue; }
    out.set(id, { id, at: g.at, home: g.h, away: g.a, hi: g.hi || "", ai: g.ai || "", t: g.t || "", tn: i > 0 ? g.l.slice(i + 3) : g.l, c: g.c || "", cn: i > 0 ? g.l.slice(0, i) : "", from: "bangbet" }); }
  return [...out.values()].sort((a, b) => a.at - b.at || Number(a.id) - Number(b.id));
}
