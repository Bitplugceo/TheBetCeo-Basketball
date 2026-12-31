/* PART of new-worker.js. */
var SB_ESPN_LEAGUE_SLUGS = {
  nba: "nba",
  wnba: "wnba",
  wnba_pre: "wnba",
  usa_nba_preseason: "nba",
  ncaa: "mens-college-basketball",
  ncaaw: "womens-college-basketball",
  nba_gl: "nba-development",
  nba_summer: "nba-summer-las-vegas",
  acb: "acb",
  ausnbl: "nbl",
  lba: "lba"
};
function sbSettleEspnSlug(lg) {
  const k = String(lg || "").toLowerCase().trim();
  if (!k || k === "euroleague" || k === "eurocup" || k === "korea_kbl") return null;
  return SB_ESPN_LEAGUE_SLUGS[k] || null;
}
__name(sbSettleEspnSlug, "sbSettleEspnSlug");
function sbSettleNewState() {
  return {
    phase: "idle",
    scanIds: [],
    scanCursor: 0,
    queue: [],
    dead: {},
    counts: {},
    startedAt: null,
    finishedAt: null,
    lastScanAt: 0,
    lastTickAt: 0,
    lastTickOutcome: null,
    lastError: null,
    nextAlarmAt: 0
  };
}
__name(sbSettleNewState, "sbSettleNewState");
/* the notes of a running job, put right where they are broken */
function sbSoundState(st, lists, cursors, phases) {
  if (!st || typeof st !== "object") return st;
  const plain = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  st.counts = plain(st.counts);
  for (const k of Object.keys(lists)) if (st[k] !== undefined || k === "queue") st[k] = (Array.isArray(st[k]) ? st[k] : []).filter(lists[k]);
  for (const k of Object.keys(cursors)) { const n = Math.floor(Number(st[k])), len = (st[cursors[k]] || []).length; st[k] = Number.isFinite(n) ? Math.min(Math.max(0, n), len) : 0; }
  if (st.dead !== undefined) st.dead = plain(st.dead);
  if (phases.indexOf(st.phase) < 0) st.phase = "idle";
  return st;
}
function sbRepSoundState(st) { const word = (x) => typeof x === "string" && x; return sbSoundState(st, { queue: word }, { idxCursor: "queue", repCursor: "queue" }, ["idle", "index", "repair", "done"]); }
function sbSettleSoundState(st) { const word = (x) => typeof x === "string" && x; return sbSoundState(st, { queue: (x) => x && typeof x === "object" && x.i, scanIds: word, openNext: word, openIds: word }, { scanCursor: "scanIds" }, ["idle", "scan", "fetch", "done"]); }
function sbSettleBatchCandidate(batch, now) {
  try {
    const eid = batch && batch.eventId != null ? String(batch.eventId) : "";
    if (!/^\d{1,14}$/.test(eid)) return null;
    const lg = String((batch && batch.league) || "").toLowerCase().trim();
    if (!lg) return null;
    const ko = Number(batch && batch.eventDateMs);
    if (!(ko > 0) || ko >= now - SB_SETTLE_GRACE_MS) return null;
    const mkts = Array.isArray(batch && batch.markets) ? batch.markets : [];
    let unresolved = 0, manual = 0;
    for (const m of mkts) {
      if (!m || typeof m !== "object" || m.result) continue;
      unresolved++;
      if (m.manualSettlement || String(m.settlementSource || "").toLowerCase() === "manual") manual++;
    }
    if (!unresolved) return null;
    if (manual >= unresolved) return null;
    return { i: eid, l: lg, k: ko, a: 0, h: String(batch.teamAName || "").slice(0, 40), w: String(batch.teamBName || "").slice(0, 40), b: String(batch.id || "") };
  } catch (_e) {
    return null;
  }
}
__name(sbSettleBatchCandidate, "sbSettleBatchCandidate");
/* the game in the answer: its number, its teams and its start */
function sbSettleGame(source, p) {
  if (!p || typeof p !== "object") return null;
  if (source === "sportradar") { const t = p.teams || {}, nm = (x) => [x && x.name, x && x.mediumname].filter(Boolean).join(" "); return { id: p._id, names: [nm(t.home), nm(t.away)], at: 1000 * Number(p._dt && p._dt.uts) || 0, scores: p.result ? [p.result.home, p.result.away] : [] }; }
  const cs = Array.isArray(p.competitors) ? p.competitors.slice(0, 2) : [];
  return { id: p.id, names: cs.map((c) => { const t = c && c.team || {}; return [t.displayName, t.location, t.name, t.shortDisplayName].filter(Boolean).join(" "); }), at: Date.parse(p.date || "") || 0, scores: cs.map((c) => c && c.score) };
}
function sbSettleWholeScore(v) { return (typeof v === "number" || typeof v === "string" && /^\d+$/.test(v.trim())) && Number.isInteger(Number(v)) && Number(v) >= 0; }
function sbSettleSameGame(q, source, payload) {
  const g = sbSettleGame(source, payload);
  if (!g || g.id != null && g.id !== "" && String(g.id) !== String(q.i)) return false;
  const words = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !/^(basket|basketball|club|women|team|the)$/.test(w));
  const theirs = g.names.map(words), hit = [q.h, q.w].map(words).map((mine) => mine.some((a) => theirs.some((t) => t.some((b) => a === b || a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a))))));
  const known = q.h && q.w && words(q.h).length && words(q.w).length && theirs.length === 2 && theirs.every((t) => t.length);
  if (known && !hit[0] && !hit[1]) return false;
  /* a game that was put off keeps its number and its teams */
  return !(g.at > 0 && Number(q.k) > 0 && Math.abs(g.at - Number(q.k)) > 36 * 3600000 && !(known && hit[0] && hit[1]));
}
function sbSettleStillOpen(batch, now) {
  const ko = Number(batch && batch.eventDateMs);
  if (!(ko > 0) || ko < now - 10 * 86400000) return false;
  return (Array.isArray(batch.markets) ? batch.markets : []).some(function (m) { return m && typeof m === "object" && !m.result; });
}
__name(sbSettleStillOpen, "sbSettleStillOpen");
