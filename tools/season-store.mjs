/* Design: Past seasons for the backtest. Every finished game of the leagues the app knows, from the summer of 2022 on, with the score of each period:
   one file per competition. A finished season is read once and never again; a running one is read again each day. A season list names its own season
   only, so the older ones are found through the last games of its teams and their earlier meetings.
     bb-seasons/v1/index.json        what is stored, per competition and season
     bb-seasons/v1/ut/<id>.json.gz   { v, ut, name, country, games: [row, ...] in order of time, next: [coming game, ...] }
   A row: [game, start (s), home, away, home's periods, away's periods, home's final, away's final, 1 neutral + 2 overtime, season]
   A coming game, up to eight days ahead: [game, start (s), home, away, home's name, away's name, 1 neutral, season] */
export const SS_PREFIX = "bb-seasons/v1/", SINCE = Date.UTC(2022, 6, 1) / 1000;
const SR = process.env.SR_BASE || "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/", HOUR = 3600;
const whole = (x) => x != null && String(x).trim() !== "" && Number.isInteger(Number(x)) && Number(x) >= 0;

/* a finished game with all its periods, or null: a walkover, an abandoned game or a score that does not add up is left out */
export function packGame(m, sid) {
  if (!m || !m.teams || !m.teams.home || !m.teams.away || m.postponed || m.canceled || m.cancelled || m.walkover || m.retired || m.disqualified) return null;
  /* LOCKED NOTE #817: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* the numbers under 100 are games that have not ended */
  if (m.status && m.status._id != null && Number(m.status._id) < 100) return null;
  const n = Number(m.numberofperiods) === 2 ? 2 : 4, p = m.periods || {}, r = m.result || {}, h = [], a = [], t = Number(m.time && m.time.uts), hi = Number(m.teams.home.uid), ai = Number(m.teams.away.uid);
  /* LOCKED NOTE #1016: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (!whole(r.home) || !whole(r.away) || !(t > 0) || t > Date.now() / 1000 + 86400 /* played tomorrow: a wrong clock */ || !(hi > 0) || !(ai > 0) || hi === ai) return null;
  for (let i = 1; i <= n; i++) { const x = p["p" + i]; if (!x || !whole(x.home) || !whole(x.away)) return null; h.push(Number(x.home)); a.push(Number(x.away)); }
  const sum = (v) => v.reduce((x, y) => x + y, 0), H = sum(h), A = sum(a), fh = Number(r.home), fa = Number(r.away), over = fh !== H || fa !== A;
  /* LOCKED NOTE #2321: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (fh === fa || H < 20 || A < 20 || fh < H || fa < A || over && H !== A || !over && H === A && r.period === "ot") return null;
  return [Number(m._id), t, hi, ai, h, a, fh, fa, (m.neutralground === true ? 1 : 0) | (over ? 2 : 0), Number(sid)];
}

/* a game still to come, or null */
export function packNext(m, sid, now) {
  if (!m || !m.teams || !m.teams.home || !m.teams.away || m.postponed || m.canceled || m.cancelled || m.walkover) return null;
  const t = Number(m.time && m.time.uts), h = Number(m.teams.home.uid), a = Number(m.teams.away.uid); if (!(t > now / 1000 - 6 * HOUR && t < now / 1000 + 8 * 24 * HOUR) || !(h > 0) || !(a > 0) || h === a) return null;
  return [Number(m._id), t, h, a, String(m.teams.home.name || ""), String(m.teams.away.name || ""), m.neutralground === true ? 1 : 0, Number(sid)];
}

/* the source, asked politely: a few at the same time, two more tries after an error, and an end when it refuses */
export function source(opt = {}) {
  const get = opt.fetch || fetch, wait = opt.wait || ((ms) => new Promise((f) => setTimeout(f, ms))), count = { asked: 0, failed: 0, silent: 0, bytes: 0, refused: 0 };
  const ask = async (path) => {
    let said = false;
    for (let i = 0; i < 3; i++) {
      if (count.refused >= 5) throw new Error("the source refuses this machine");
      if (i) await wait(1500 * i);
      count.asked++;
      try {
        const r = await get(SR + path, { signal: AbortSignal.timeout(30000) }); if (r.status === 403 || r.status === 429) { count.refused++; continue; }
        /* LOCKED NOTE #832: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (!r.ok) continue; count.refused = 0; const t = await r.text(); count.bytes += t.length; const d = JSON.parse(t).doc[0]; if (d.event === "exception") { said = true; break; } return d;
      } catch (_e) { /* asked again */ }
    }
    count.failed++; if (!said) count.silent++; return null;
  };
  return { ask, count };
}

export async function readSeason(ask, sid, now = Date.now()) {
  const first = await ask("stats_season_fixtures2/" + sid); if (!first || !first.data) return null;
  /* LOCKED NOTE #956: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const d = first.data, list = (x) => (Array.isArray(x) ? x : Object.values(x || {})), matches = list(d.matches), said = Number(first._pages) || 1, pages = Math.min(40, said); let all = said <= pages; /* a season of which a part was not read is never called whole */
  for (let p = 2; p <= pages; p++) { const more = await ask("stats_season_fixtures2/" + sid + "/" + p); if (!more || !more.data) { all = false; break; } matches.push(...list(more.data.matches)); }
  const ids = new Set(), games = [], next = []; let last = 0;
  for (const m of matches) { if (!m || ids.has(m._id)) continue; ids.add(m._id); const g = packGame(m, sid); last = Math.max(last, Number(m.time && m.time.uts) || 0); if (g) games.push(g); else { const n = packNext(m, sid, now); if (n) next.push(n); } }
  return { sid: String(sid), ut: Number(d._utid) || 0, name: String(d.name || ""), end: Math.max(last, Number(d.end && d.end.uts) || 0), listed: ids.size, all, next, games: games.sort((x, y) => x[1] - y[1] || x[0] - y[0]) };
}

/* the pairs of teams that met most often, and the teams with most games */
export function rivals(games) {
  const pairs = new Map(), teams = new Map(); for (const g of games) { const k = Math.min(g[2], g[3]) + "/" + Math.max(g[2], g[3]); pairs.set(k, (pairs.get(k) || 0) + 1); teams.set(g[2], (teams.get(g[2]) || 0) + 1); teams.set(g[3], (teams.get(g[3]) || 0) + 1); }
  const top = (m) => [...m].sort((x, y) => y[1] - x[1] || (String(x[0]) < String(y[0]) ? -1 : 1)).map((x) => x[0]); return { pairs: top(pairs), teams: top(teams) };
}
export async function olderSeasons(ask, s) {
  /* LOCKED NOTE #211: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const r = rivals(s.games), found = Object.assign(new Map(), { lost: 0 }), look = [...r.teams.slice(0, 2).map((t) => "stats_team_lastx/" + t + "/200"), ...r.pairs.slice(0, 2).map((p) => "stats_team_versus/" + p)];
  for (const path of look) { const d = await ask(path), m = d && d.data && d.data.matches; if (!d) found.lost++; for (const g of Array.isArray(m) ? m : Object.values(m || {})) { const t = Number(g && g.time && g.time.uts) || 0; if (g && Number(g._utid) === s.ut && g._seasonid && t >= SINCE) found.set(String(g._seasonid), Math.max(found.get(String(g._seasonid)) || 0, t)); } }
  return found;
}

/* One competition: its known seasons are read, then the older ones they lead to (only the first time). Gives the new file and what to note down. */
export async function fill(ask, ut, known, note, file, now) {
  const have = (note && note.seasons) || {}, seasons = new Map(), tried = new Set(), tries = ((note && note.tries) || 0) + 1; let lost = 0;
  const read = async (ids) => { for (const sid of ids.map(String)) { if (tried.has(sid) || (have[sid] && have[sid].done && note.older)) continue; tried.add(sid); const s = await readSeason(ask, sid, now); if (!s) lost++; if (s && s.ut === Number(ut) && s.end >= SINCE) seasons.set(sid, s); } };
  await read([...known, ...Object.keys(have)]);
  if (!(note && note.older)) for (let round = 0, asked = new Set(); round < 4; round++) {
    const from = [...seasons.values()].filter((s) => s.games.length >= 10 && !asked.has(s.sid)).sort((x, y) => x.end - y.end)[0]; if (!from) break;
    asked.add(from.sid); const before = seasons.size, found = await olderSeasons(ask, from); lost += found.lost; await read([...found.keys()]); if (seasons.size === before) break;
  }
  if (!seasons.size) return null;
  /* LOCKED NOTE #210: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const whole = (sid) => seasons.has(String(sid)) && seasons.get(String(sid)).all, old = new Map(((file && file.games) || []).filter((g) => !whole(g[9])).map((g) => [g[0], g])), out = { name: (file && file.name) || "", older: !!(note && note.older) || !lost || tries >= 5, tries, at: now, games: 0, seasons: Object.assign({}, have) };
  for (const s of [...seasons.values()].sort((x, y) => x.end - y.end)) {
    for (const g of s.games) if (g[1] >= SINCE) old.set(g[0], g);
    out.name = s.name.replace(/\s*\d\d(\d\d)?([/-]\d\d(\d\d)?)?\s*$/, "") || out.name;
    out.seasons[s.sid] = { name: s.name, games: s.games.length, listed: s.listed, done: s.all && now / 1000 > s.end + 14 * 24 * HOUR, at: now };
  }
  const games = [...old.values()].sort((x, y) => x[1] - y[1] || x[0] - y[0]); out.games = games.length;
  const coming = new Map(((file && file.next) || []).filter((g) => !whole(g[7]) && !old.has(g[0]) && g[1] > now / 1000 - 6 * HOUR).map((g) => [g[0], g])); for (const s of seasons.values()) for (const g of s.next) coming.set(g[0], g);
  const next = [...coming.values()].sort((x, y) => x[1] - y[1] || x[0] - y[0]);
  return { file: { v: 1, ut: Number(ut), name: out.name, games, next }, note: out };
}
