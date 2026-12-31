/* Design: Do the lines come, and can the picks that lie ready be booked? 1. Every coming game is asked for at our own server as the app does it: how many boxes it gets, from which of the three
   bookmakers, how old, and how many of them another one confirms, league by league. 2. For every game with a pick: does the server know it, and is the line of the pick there, also in SportyBet's own list.
   Only our own server is asked, never a bookmaker. Only counts are printed: no line, no price and no pick.
     CF_TOKEN=... CF_ACC=... BB_ENGINE_PIN=... node tools/book-check.mjs [days, 2] */
import { createRequire } from "module"; import path from "path"; import { fileURLToPath } from "url"; import { openStore } from "./r2-store.mjs"; import { bookTell } from "../worker/book-log.js"; import { engineUser, newest, readSlate } from "./ready-job.mjs";
const num = (v) => (/(\d{1,12})$/.exec(String(v == null ? "" : v)) || [])[1] || "", add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
/* the number each market has with SportyBet: the line must stand in the market of the pick */
const LINE_NO = { ft: "225", h1: "68", h2: "90", team_a: "227", team_b: "228", h1_team_a: "69", h1_team_b: "70", q1: "236", q2: "236", q3: "236", q4: "236" };
/* what the answer for one game says about the picks of that game */
export function look(row, answer) {
  const d = answer && (answer.data || answer), picks = (row.markets || []).filter((m) => m && /^(OVER|UNDER)\b/i.test(String(m.pick || ""))), out = { picks: picks.length, line: 0, from: !d || !Array.isArray(d.markets) ? "no answer" : String(answer.lead || "a bookmaker"), sporty: 0 };
  if (out.from !== "no answer") for (const m of picks) { const hit = LINE_NO[m.marketKey] && m.line != null && m.line !== "" ? d.markets.concat(d.own || []).filter((x) => (String(x.id) === LINE_NO[m.marketKey]) && (!/^q[1-4]$/.test(m.marketKey) || (/(?:^|[|&])quarternr=(\d)/.exec(String(x.specifier || "")) || [])[1] === m.marketKey[1]) && Number((/(?:^|[|&])total=([\d.]+)(?=[|&]|$)/.exec(String(x.specifier || "")) || [])[1]) === Number(m.line)) : []; if (hit.length) out.line++; if (hit.some((x) => x.sporty === true)) out.sporty++; }
  return out;
}
/* the boxes of one answer: [how many, how many of them only closed] */
export function boxesOf(answer) { const open = new Set(), all = new Set(); for (const m of answer && answer.markets || []) { const k = m.id + "/" + ((/quarternr=(\d)/.exec(String(m.specifier || "")) || [])[1] || ""); all.add(k); if (m.suspended !== true) open.add(k); } return [all.size, all.size - open.size]; }
/* one line for each league: how full its games are */
export function leagueTable(games, answers, now) {
  const by = new Map(); for (const g of games) { const k = [g.__tcat, g.__tn].filter(Boolean).join(" "), x = by.get(k) || { n: 0, got: 0, boxes: [], shut: 0, lead: {}, age: [], sure: 0, near: 0, apart: 0, alone: 0 }, a = answers[num(g.eventId)]; by.set(k, x); x.n++; if (!a) continue; x.got++; const [n, c] = boxesOf(a), f = a.confirm || {}; x.boxes.push(n); x.shut += c; add(x.lead, a.lead || "none"); x.age.push((now - Number(a.quoteFetchedAt)) / 6e4); x.sure += f.same || 0; x.near += f.near || 0; x.apart += f.other || 0; x.alone += f.alone || 0; }
  const mid = (l) => (l.length ? l.sort((a, b) => a - b)[l.length >> 1] : null);
  return [...by].sort((a, b) => b[1].n - a[1].n).map(([k, x]) => k + ": lines for " + x.got + " of " + x.n + " games" + (x.got ? ", boxes " + Math.min(...x.boxes) + "-" + Math.max(...x.boxes) + (x.shut ? " (" + x.shut + " closed)" : "") + ", from " + Object.entries(x.lead).map(([b, n]) => b + " " + n).join(", ") + ", read " + Math.max(0, Math.round(mid(x.age))) + " min ago in the middle; confirmed " + x.sure + ", within a point " + x.near + ", further apart " + x.apart + ", only one shows " + x.alone : ""));
}
/* a game the server does not answer for: which league, when it starts, and what the list has at that hour. No pick and no price */
export function muteLine(b, list, now) {
  const t = Number(b.eventDateMs), at = list.filter((e) => Math.abs(Number(e.estimateStartTime) - t) <= 36e5), words = (v) => new Set(String(v || "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3)), mine = words(b.homeTeam + " " + b.awayTeam);
  const like = at.find((e) => [...words(e.homeTeamName + " " + e.awayTeamName)].some((w) => mine.has(w))), id = num(b.eventId);
  return "No answer for a game of " + (b.leagueName || b.league || b.leagueKey || "?") + " that starts in " + ((t - now) / 36e5).toFixed(1) + " hours, number " + (id ? id.length + " digits" : "missing") + ": the list has " + at.length + " games within an hour of it, " + (like ? "one with a team of the same name: " + [like.__tcat, like.__tn].filter(Boolean).join(" ") + (num(like.eventId) === id ? ", the same number" : ", another number") : "none with a team of the same name") + ".";
}
/* the menu of SportyBet that was read once (parts/19-server/10a-sporty-menu.js): numbers and names, no line and no price */
export function menuLines(menu) { if (!menu) return ["SportyBet's menu: not read yet."]; if (!menu.markets) return ["SportyBet's menu: tried " + menu.tries + " times, " + menu.error + "."]; const l = Object.entries(menu.markets); return ["SportyBet's menu (" + menu.league + "): " + l.length + " markets."].concat(l.map(([id, m]) => "  MENU " + id + " | " + m.name + " | " + m.spec + " | " + m.outcomes.map((o) => o.join("=")).join(", "))); }
async function run() {
  for (const t of bookTell(await openStore().json("bb-books/v1/book-log.json").catch(() => null))) console.log(t);
  for (const t of menuLines(await openStore().json("bb-sb-snapshot/v1/menu.json").catch(() => null))) console.log(t);
  const now = Date.now(), days = Math.max(1, Number(process.argv[2]) || 2), { rows } = await readSlate(openStore(), engineUser(), now, days);
  const games = newest(rows, now).filter((b) => Number(b.eventDateMs) > now && (b.markets || []).some((m) => /^(OVER|UNDER)\b/i.test(String(m && m.pick || ""))));
  const need = createRequire(import.meta.url), base = need("./evidence-job.js").workerBase(), tk = await need("./worker-lock.js").workerLockToken(base), get = async (p) => { const r = await fetch(base + p, { headers: Object.assign({ Accept: "application/json" }, tk ? { "X-Engine-User": engineUser(), "X-Engine-Proxy-Token": tk.token } : {}) }); return r.ok ? r.json() : null; };
  const ask = async (ids) => { const out = {}; for (let i = 0; i < ids.length; i += 15) { const j = await get("/sporty/events?ids=" + ids.slice(i, i + 15).join(",")).catch(() => null); for (const k of Object.keys(j && j.events || {})) out[num(k)] = j.events[k]; } return out; };
  const list = []; for (let i = 1; i <= 8; i++) { const j = await get("/sporty/list?page=" + i).catch(() => null), e = j && j.events || []; if (i === 1) console.log("The list of games: " + (j ? j.totalNum + " games, provider " + j.provider + ", read (min ago) " + JSON.stringify(Object.fromEntries(Object.entries(j.readAt || {}).map(([k, t]) => [k, t ? Math.round((now - t) / 6e4) : null]))) : "no answer")); if (!e.length) break; list.push(...e); if (j.endOfData) break; }
  const coming = list.filter((e) => e.estimateStartTime > now && e.estimateStartTime < now + 30 * 36e5), lines = await ask(coming.map((e) => num(e.eventId)));
  console.log("Lines of the " + coming.length + " games of the next 30 hours:"); for (const l of leagueTable(coming, lines, Date.now())) console.log("  " + l);
  const own = Object.assign({}, lines, await ask(games.map((b) => num(b.eventId)).filter((id) => id && !lines[id]))), T = { from: {}, picks: 0, line: 0, sporty: 0 }, mute = [];
  for (const b of games) { const a = look(b, own[num(b.eventId)]); add(T.from, a.from); T.picks += a.picks; T.line += a.line; T.sporty += a.sporty; if (a.from === "no answer") mute.push(b); }
  /* the lock: every game with picks for the tracker should have one */
  const L = { games: 0, one: 0, none: 0, more: 0 }; for (const b of games) { const l = b.autoTrackedPicks || []; if (!l.length) continue; L.games++; const n = l.filter((p) => p && p.isLock).length; L[n === 1 ? "one" : n ? "more" : "none"]++; }
  console.log("Lock in the picks for the tracker: " + JSON.stringify(L));
  /* the games the server does not answer for: do they stand in the list under another number? */
  const plain = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
  const find = (b) => { const h = plain(b.homeTeam), a = plain(b.awayTeam), off = (e) => Math.abs(Number(e.estimateStartTime) - Number(b.eventDateMs)); return h && a ? list.filter((e) => plain(e.homeTeamName) === h && plain(e.awayTeamName) === a && off(e) < 2 * 36e5).sort((x, y) => off(x) - off(y))[0] : undefined; }, again = mute.filter(find).length;
  for (const b of mute.slice(0, 5)) console.log(muteLine(b, list, now));
  console.log(games.length + " games with a pick, " + T.picks + " picks. Answered by: " + JSON.stringify(T.from) + (mute.length ? " (of the ones without an answer " + again + " stand in the list under another number)" : "") + ". The line of the pick is there for " + T.line + " picks, and in SportyBet's own stored list for " + T.sporty + ".");
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run().catch((e) => { console.log("::error::Booking check: " + (e && e.message || e)); process.exitCode = 1; });
