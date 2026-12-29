/* Design: Can the picks that lie ready be booked? For every game of today and tomorrow with a pick: is its SportyBet number known, does our server hand out its lines, is the line of the pick among
   them, and do they come from SportyBet itself or only from Cloudbet. Our own server is asked (its store and Cloudbet), never SportyBet. Only totals are printed: no team, no line and no pick.
     CF_TOKEN=... CF_ACC=... BB_ENGINE_PIN=... node tools/book-check.mjs [days, 2] */
import { createRequire } from "module"; import path from "path"; import { fileURLToPath } from "url"; import { openStore } from "./r2-store.mjs"; import { engineUser, newest, readSlate } from "./ready-job.mjs";
const num = (v) => (/(\d{1,12})$/.exec(String(v == null ? "" : v)) || [])[1] || "", add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
/* LOCKED NOTE #389: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* the number each market has with SportyBet: the line must stand in the market of the pick */
const LINE_NO = { ft: "225", h1: "68", h2: "90", team_a: "227", team_b: "228", h1_team_a: "69", h1_team_b: "70", q1: "236", q2: "236", q3: "236", q4: "236" };
/* what the answer for one game says about the picks of that game */
export function look(row, answer, viaNumber) {
  const d = answer && (answer.data || answer), picks = (row.markets || []).filter((m) => m && /^(OVER|UNDER)\b/i.test(String(m.pick || ""))), out = { picks: picks.length, line: 0, from: !d || !Array.isArray(d.markets) ? "no answer" : /snapshot/i.test(String(answer.provider || d.provider || "")) ? "SportyBet" : "Cloudbet", viaNumber };
  /* LOCKED NOTE #640: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (out.from !== "no answer") for (const m of picks) if (LINE_NO[m.marketKey] && m.line != null && m.line !== "" && d.markets.some((x) => (String(x.id) === LINE_NO[m.marketKey]) && (!/^q[1-4]$/.test(m.marketKey) || (/(?:^|[|&])quarternr=(\d)/.exec(String(x.specifier || "")) || [])[1] === m.marketKey[1]) && Number((/(?:^|[|&])total=([\d.]+)(?=[|&]|$)/.exec(String(x.specifier || "")) || [])[1]) === Number(m.line))) out.line++;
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
  /* the games our server does not answer for: which numbers do they carry, and does another one work? */
  const mute = games.filter((b) => look(b, own[num(b.eventId)]).from === "no answer"), W = { n: mute.length, cloudbetNumber: 0, cloudbetWorks: 0, cloudbetWithNumber: 0, kind: {}, now: {}, oldNumber: {}, snap: {}, inList: 0, made: {}, start: {} };
  const cb = await ask(mute.map((b) => num((b.fixtureMeta || {}).cloudbetEventId)).filter(Boolean)), st = await get("/sporty/snapshot-status").catch(() => null);
  const plain = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, ""), list = []; for (let i = 1; i <= 8; i++) { const j = await get("/sporty/list?page=" + i + "&pageSize=100").catch(() => null), e = j && (j.events || (j.data && j.data.tournaments || []).flatMap((t) => t.events || [])) || []; if (!e.length) break; list.push(...e); }
  /* LOCKED NOTE #213: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* LOCKED NOTE #2313: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const find = (b) => { const h = plain(b.homeTeam), a = plain(b.awayTeam), off = (e) => Math.abs(Number(e.estimateStartTime) - Number(b.eventDateMs)); return h && a ? list.filter((e) => plain(e.homeTeamName) === h && plain(e.awayTeamName) === a && off(e) < 2 * 36e5).sort((x, y) => off(x) - off(y))[0] : undefined; }, again = await ask(mute.map(find).filter(Boolean).map((e) => num(e.eventId))), store = openStore(), read = async (k) => { try { return (await store.json(k)) || {}; } catch (_e) { return {}; } }, names = await read("bb-names/v1/names.json"), snap = (await read("bb-sb-snapshot/v1/snap.json")).events || [];
  console.log("names job: " + Object.keys(names.games || {}).length + " games, SportyBet's list: " + snap.length);
  for (const b of mute) { const f = b.fixtureMeta || {}, c = num(f.cloudbetEventId); if (c) W.cloudbetNumber++; const a = c && cb[c], d = a && (a.data || a); if (a) W.cloudbetWorks++; if (a && num(a.sbEventId || d.sbEventId)) W.cloudbetWithNumber++;
    const hit = find(b); if (hit) { W.inList++;
      const e = again[num(hit.eventId)], d = e && (e.data || e); add(W.now, (hit.provider === "sportybet-snapshot" ? "SportyBet entry" : "Cloudbet entry") + ", " + (hit.sbEventId ? "with" : "without") + " number, " + look(b, e).from + (num(e && e.sbEventId || d && d.sbEventId) ? " with number" : "") + ", lines " + look(b, e).line + "/" + look(b, e).picks); }
    const id = num(b.eventId), inNames = Object.entries(names.games || {}).find(([k, g]) => k === id || String(g && g[0]) === id); add(W.oldNumber, id.length + " digits from " + id.slice(0, 2) + (inNames ? inNames[0] === id ? ", a Cloudbet number the names job knows" : ", a SportyBet number the names job knows" : ", unknown to the names job"));
    const same = snap.filter((e) => Math.abs(Number(e.estimateStartTime) - Number(b.eventDateMs)) < 2 * 36e5), tok = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, "").split(" ").filter((w) => w.length > 3), near = same.filter((e) => tok(b.homeTeam).some((w) => tok(e.homeTeamName).includes(w)) && tok(b.awayTeam).some((w) => tok(e.awayTeamName).includes(w)));
    add(W.snap, near.length ? near.some((e) => num(e.eventId) === id) ? "same number" : "other number" : same.some((e) => num(e.eventId) === id) ? "number there, other names" : "not in SportyBet's list");
    add(W.made, Math.round((now - Number(b.capturedAtMs)) / 36e5) + "h"); add(W.start, "in " + Math.round((Number(b.eventDateMs) - now) / 36e5) + "h"); }
  console.log("No answer: " + JSON.stringify(W) + "; games in the list now " + list.length + "; stored SportyBet lines: " + JSON.stringify(st && st.snapshot ? { ageMin: Math.round(st.snapshot.ageMs / 6e4), n: st.snapshot.n } : st).slice(0, 200));
  console.log(games.length + " games with a pick, " + T.picks + " picks. SportyBet number: " + JSON.stringify(T.known) + ". Asked by the app's number: " + JSON.stringify(T.own) + ", line there for " + T.line + " picks. Asked by the SportyBet number: " + JSON.stringify(T.sb) + ", line there for " + T.sbLine + " picks. No number in: " + JSON.stringify(T.leagues));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run().catch((e) => { console.log("::error::Booking check: " + (e && e.message || e)); process.exitCode = 1; });
