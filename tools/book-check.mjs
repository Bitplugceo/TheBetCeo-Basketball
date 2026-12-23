/* Design: Can the picks that lie ready be booked? For every game of today and tomorrow with a pick: is its SportyBet number known, does our server hand out its lines, is the line of the pick among
   them, and do they come from SportyBet itself or only from Cloudbet. Our own server is asked (its store and Cloudbet), never SportyBet. Only totals are printed: no team, no line and no pick.
     CF_TOKEN=... CF_ACC=... BB_ENGINE_PIN=... node tools/book-check.mjs [days, 2] */
import { createRequire } from "module"; import path from "path"; import { fileURLToPath } from "url"; import { openStore } from "./r2-store.mjs"; import { engineUser, newest, readSlate } from "./ready-job.mjs";
const num = (v) => (/(\d{1,12})$/.exec(String(v == null ? "" : v)) || [])[1] || "", add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
/* what the answer for one game says about the picks of that game */
export function look(row, answer, viaNumber) {
  const d = answer && (answer.data || answer), picks = (row.markets || []).filter((m) => m && /^(OVER|UNDER)\b/i.test(String(m.pick || ""))), out = { picks: picks.length, line: 0, from: !d || !Array.isArray(d.markets) ? "no answer" : /snapshot/i.test(String(answer.provider || d.provider || "")) ? "SportyBet" : "Cloudbet", viaNumber };
  if (out.from !== "no answer") for (const m of picks) if (d.markets.some((x) => new RegExp("(^|\\|)total=" + String(m.line).replace(".", "\\.") + "(\\||$)").test(String(x.specifier || "")))) out.line++;
  return out;
}
async function run() {
  const now = Date.now(), days = Math.max(1, Number(process.argv[2]) || 2), { rows } = await readSlate(openStore(), engineUser(), now, days);
  const games = newest(rows, now).filter((b) => Number(b.eventDateMs) > now && (b.markets || []).some((m) => /^(OVER|UNDER)\b/i.test(String(m && m.pick || ""))));
  const need = createRequire(import.meta.url), base = need("./evidence-job.js").workerBase(), tk = await need("./worker-lock.js").workerLockToken(base), get = async (p) => { const r = await fetch(base + p, { headers: Object.assign({ Accept: "application/json" }, tk ? { "X-Engine-User": engineUser(), "X-Engine-Proxy-Token": tk.token } : {}) }); return r.ok ? r.json() : null; };
  const ask = async (ids) => { const out = {}; for (let i = 0; i < ids.length; i += 15) { const j = await get("/sporty/events?ids=" + ids.slice(i, i + 15).join(",")).catch(() => null); for (const k of Object.keys(j && j.events || {})) out[num(k)] = j.events[k]; } return out; };
  const own = await ask(games.map((b) => num(b.eventId)).filter(Boolean)), sbOf = (b) => { const f = b.fixtureMeta || {}, a = own[num(b.eventId)], d = a && (a.data || a); return { saved: num(f.sportyEventId || f.sportyMatchId || f.srMatchId || f.sr_match_id), found: num(a && a.sbEventId || d && d.sbEventId) }; };
  const T = { known: {}, own: {}, sb: {}, leagues: {}, picks: 0, line: 0, sbLine: 0 }, nums = [];
  for (const b of games) { const s = sbOf(b); add(T.known, s.found && s.saved ? s.found === s.saved ? "both" : "differ" : s.found ? "found now" : s.saved ? "only saved" : "none"); if (!s.found && !s.saved) add(T.leagues, b.league); if (s.found || s.saved) nums.push(s.found || s.saved); }
  const sb = await ask(nums);
  for (const b of games) { const s = sbOf(b), a = look(b, own[num(b.eventId)]), n = s.found || s.saved, c = look(b, n ? sb[n] : null); add(T.own, a.from); add(T.sb, n ? c.from : "no number"); T.picks += a.picks; T.line += a.line; T.sbLine += c.line; }
  /* the lock: every game with picks for the tracker should have one */
  const L = { games: 0, one: 0, none: 0, more: 0 }; for (const b of games) { const l = b.autoTrackedPicks || []; if (!l.length) continue; L.games++; const n = l.filter((p) => p && p.isLock).length; L[n === 1 ? "one" : n ? "more" : "none"]++; }
  console.log("Lock in the picks for the tracker: " + JSON.stringify(L));
  console.log(games.length + " games with a pick, " + T.picks + " picks. SportyBet number: " + JSON.stringify(T.known) + ". Asked by the app's number: " + JSON.stringify(T.own) + ", line there for " + T.line + " picks. Asked by the SportyBet number: " + JSON.stringify(T.sb) + ", line there for " + T.sbLine + " picks. No number in: " + JSON.stringify(T.leagues));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run().catch((e) => { console.log("::error::Booking check: " + (e && e.message || e)); process.exitCode = 1; });
