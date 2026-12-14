#!/usr/bin/env node
/* BB-CLOUDBET-LINES-AUDIT-V1 — live audit of the whole Cloudbet market-line pipeline.

   For every upcoming basketball game Cloudbet lists (all competitions), it compares
     (1) Cloudbet's RAW markets (pub/v2/odds/events/<id>, needs CLOUDBET_API_KEY),
     (2) what the DEPLOYED Worker serves for that game (/sporty/event?id=<id>),
     (3) what the REAL app picks for every engine field (index.html loaded headless,
         its own bbSportyResolveField / handicap resolver run on the Worker response),
   and reports every field that stays empty although Cloudbet lists it, and every
   picked line that is not the balanced ("mid") line of Cloudbet's ladder.

   Env: CLOUDBET_API_KEY (required), BB_WORKER_URL (default from index.html),
        BB_AUDIT_MAX_EVENTS (default 150), BB_AUDIT_HORIZON_H (default 36),
        BB_AUDIT_OUT (optional JSON path). Exit code 0 always (it is a report). */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");

const KEY = String(process.env.CLOUDBET_API_KEY || "").trim();
const CB = "https://sports-api.cloudbet.com/pub/v2/odds";
const MAX_EVENTS = Number(process.env.BB_AUDIT_MAX_EVENTS) || 150;
const HORIZON_MS = (Number(process.env.BB_AUDIT_HORIZON_H) || 36) * 3600000;

function workerBase() {
  if (process.env.BB_WORKER_URL) return String(process.env.BB_WORKER_URL).replace(/\/+$/, "");
  const m = fs.readFileSync(path.join(ROOT, "index.html"), "utf8").match(/var BB_WORKER_BASE_URL = "([^"]+)"/);
  return m ? m[1].replace(/\/+$/, "") : "";
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function cb(pathname) {
  for (let a = 0; a < 3; a++) {
    const res = await fetch(CB + pathname, { headers: { "X-API-Key": KEY, accept: "application/json" } });
    if (res.status === 429) { await sleep(2000 * (a + 1)); continue; }
    if (!res.ok) return { error: "http_" + res.status };
    return res.json();
  }
  return { error: "rate_limited" };
}
function kv(s) { const o = {}; String(s || "").split("&").forEach(p => { const i = p.indexOf("="); if (i > 0) o[p.slice(0, i)] = p.slice(i + 1); }); return o; }

/* Raw ladders per engine field, straight from Cloudbet selections. */
const FIELD_SOURCES = {
  ftMarket: { keys: ["basketball.totals"], periods: null },
  h1Market: { keys: ["basketball.total_period_first_half"], periods: null },
  h2Market: { keys: ["basketball.2nd_half_total", "basketball.total_period_second_half"], periods: null, firstKeyWins: true },
  teamAMarket: { keys: ["basketball.team_totals"], team: "home", periods: ["ft", "ot", null] },
  teamBMarket: { keys: ["basketball.team_totals"], team: "away", periods: ["ft", "ot", null] },
  h1TeamAMarket: { keys: ["basketball.1st_half_team_total"], team: "home" },
  h1TeamBMarket: { keys: ["basketball.1st_half_team_total"], team: "away" },
  q1Market: { keys: ["basketball.quarter_totals"], periods: ["q1"] },
  q2Market: { keys: ["basketball.quarter_totals"], periods: ["q2"] },
  q3Market: { keys: ["basketball.quarter_totals"], periods: ["q3"] },
  q4Market: { keys: ["basketball.quarter_totals"], periods: ["q4"] }
};
function rawLadder(ev, field) {
  const src = FIELD_SOURCES[field];
  const lines = {}, subsSeen = [], order = [];
  const keys = src.firstKeyWins ? [src.keys.find(k => ev.markets && ev.markets[k]) || src.keys[0]] : src.keys;
  keys.forEach(mk => {
    const m = ev.markets && ev.markets[mk];
    if (!m || !m.submarkets) return;
    Object.keys(m.submarkets).forEach(sub => {
      const sp = kv(sub);
      subsSeen.push(mk + "{" + sub + "}");
      if (src.periods && src.periods.indexOf(sp.period || null) < 0 && !(src.periods.indexOf(null) >= 0 && !sp.period)) return;
      const sels = m.submarkets[sub].selections || [];
      const anyEnabled = sels.some(x => x && (!x.status || x.status === "SELECTION_ENABLED"));
      sels.forEach(s => {
        /* listed = enabled, or disabled when the submarket has no enabled line (BB-CB-SUSPENDED-LINES-V1) */
        if (anyEnabled ? (s.status && s.status !== "SELECTION_ENABLED") : s.status !== "SELECTION_DISABLED") return;
        const p = kv(s.params);
        if (src.team) {
          const t = String(p.team || sp.team || "").toLowerCase();
          if (t && t !== src.team && t !== String(ev[src.team] && ev[src.team].key || "").toLowerCase()) return;
          if (!t) return;
        }
        const total = Number(p.total);
        if (!Number.isFinite(total)) return;
        if (!lines[total]) order.push(total);
        const L = lines[total] = lines[total] || {};
        if (s.outcome === "over") L.over = Number(s.price);
        if (s.outcome === "under") L.under = Number(s.price);
      });
    });
  });
  const priced = Object.keys(lines).map(Number).filter(t => lines[t].over > 1 && lines[t].under > 1).sort((a, b) => a - b);
  /* BB-MIDRANGE-MAIN-LINE-V1 (owner's rule, [AUDIT-LOCKED #222] in index.html): the main line is
     the middle of the listed range, (lowest + highest) / 2, as a .5 line; open lines are used when
     any exist (the Worker then serves only those), otherwise every listed (paused) line. */
  const listed = order.filter(t => lines[t].over !== undefined && lines[t].under !== undefined).sort((a, b) => a - b);
  const pool = priced.length ? priced : listed;
  let mid = null;
  if (pool.length) {
    const m = (pool[0] + pool[pool.length - 1]) / 2;
    mid = Math.abs(m * 2 - Math.round(m * 2)) < 1e-9 && !Number.isInteger(m) ? m : Math.floor(m + 1e-9) + 0.5;
  }
  return { priced: listed, pricedOnly: priced, mid, lines, subsSeen };
}

/* BB-WHOLE-TO-HALF-V1 (owner's design choice, AUDIT-LOCKED #211): a whole-number Cloudbet main
   line (167) is shown and used as the .5 line above it (167.5), so that is the expected value. */
function halfRule(x) { return Number.isInteger(x) ? x + 0.5 : x; }
async function main() {
  if (!KEY) { console.log("CLOUDBET_API_KEY missing; audit not run."); return 0; }
  const base = workerBase();
  const sport = await cb("/sports/basketball");
  const comps = [];
  (sport.categories || []).forEach(c => (c.competitions || []).forEach(k => { if (Number(k.eventCount) > 0) comps.push({ key: k.key, name: k.name, cat: c.name, n: k.eventCount }); }));
  console.log("Cloudbet basketball competitions with events: " + comps.length);
  const now = Date.now(), events = [];
  for (const c of comps) {
    const d = await cb("/competitions/" + encodeURIComponent(c.key));
    (d.events || []).forEach(e => {
      const t = Date.parse(e.cutoffTime || e.startTime || "");
      if (e.status && !/TRADING/.test(e.status)) return;
      if (!(t > now && t - now < HORIZON_MS)) return;
      events.push({ id: e.id, comp: c.key, compName: c.cat + " · " + c.name, home: e.home && e.home.name, away: e.away && e.away.name, start: e.cutoffTime });
    });
    await sleep(120);
  }
  events.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const sample = events.slice(0, MAX_EVENTS);
  console.log("Upcoming events within the horizon: " + events.length + " · audited: " + sample.length);

  /* BB_AUDIT_LOCAL_WORKER=1: run the SHIPPED Worker mapping (new-worker.js cbMapMarkets) on the
     raw Cloudbet event here instead of calling the deployed Worker, so a full audit of every game
     costs 0 Worker requests. Same code as production; only the HTTP hop is skipped. */
  const LOCAL = process.env.BB_AUDIT_LOCAL_WORKER === "1";
  let localMap = null;
  if (LOCAL) {
    const vm = require("vm");
    const wsrc = fs.readFileSync(path.join(ROOT, "new-worker.js"), "utf8");
    const grab = name => { const i = wsrc.indexOf("function " + name + "("); let j = wsrc.indexOf("{", i), d = 0, k = j; for (; k < wsrc.length; k++) { const c = wsrc[k]; if (c === "{") d++; else if (c === "}") { d--; if (!d) break; } } return wsrc.slice(i, k + 1); };
    const gv = name => { const i = wsrc.indexOf("var " + name + " = "); let j = wsrc.indexOf("{", i), d = 0, k = j; for (; k < wsrc.length; k++) { const c = wsrc[k]; if (c === "{") d++; else if (c === "}") { d--; if (!d) break; } } return wsrc.slice(i, k + 1) + ";"; };
    const ctx = {}; vm.createContext(ctx);
    vm.runInContext(gv("CB_MARKET_MAP") + "\n" + ["cbParseKv", "cbNum", "cbLineNum", "cbResolveTeamSide", "cbOutcome", "cbMapMarkets"].map(grab).join("\n"), ctx);
    localMap = ctx.cbMapMarkets;
  }
  let workerRequests = 0;
  const raws = [], served = [];
  for (const e of sample) {
    const raw = await cb("/events/" + e.id);
    raws.push(raw);
    let w = null;
    if (LOCAL) {
      w = raw && !raw.error ? { ok: true, local: true, data: { homeTeamName: raw.home && raw.home.name || "", awayTeamName: raw.away && raw.away.name || "", markets: localMap(raw) } } : null;
    } else {
      workerRequests++;
      try { const r = await fetch(base + "/sporty/event?id=" + e.id + "&fresh=1"); w = await r.json(); } catch (_e) { w = null; }
    }
    served.push(w);
    await sleep(LOCAL ? 60 : 150);
  }
  console.log("Mode: " + (LOCAL ? "local Worker mapping (shipped new-worker.js)" : "deployed Worker") + " · Worker requests used: " + workerRequests);

  /* run the real app's resolver */
  const { chromium } = require("playwright");
  const { serve } = require("./shadow-slate-job.js");
  const srv = await serve();
  const browser = await chromium.launch(process.env.BB_CHROMIUM_PATH ? { executablePath: process.env.BB_CHROMIUM_PATH } : {});
  const page = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
  await page.goto("http://127.0.0.1:" + srv.address().port + "/index.html?bbShadowSlate=1&dryRun=1&leagues=__none__", { waitUntil: "load", timeout: 180000 });
  await page.waitForFunction(() => typeof bbSportyResolveField === "function" && Array.isArray(BB_SPORTY_FIELDS), null, { timeout: 120000 });
  const picks = await page.evaluate(list => list.map(w => {
    if (!w || !w.data) return null;
    const d = w.data, out = {}, ctx = {};
    BB_SPORTY_FIELDS.forEach(f => {
      const r = bbSportyResolveField(d.markets || [], f, d.homeTeamName, d.awayTeamName, NaN, ctx);
      if (r && f[2] === "FT total") ctx.ft = Number(r.line);
      if (r && f[2] === "1H total") ctx.h1 = Number(r.line);
      out[f[1]] = r ? { line: r.line, over: r.over, under: r.under, mid: r.mid } : null;
    });
    try {
      const hc = bbSportyResolveHandicapLine(d.markets || [], d.homeTeamName, d.awayTeamName, NaN);
      out.hcpMarket = hc && Number.isFinite(Number(hc.line)) ? { line: Number(hc.line) } : null;
    } catch (_h) { out.hcpMarket = null; }
    return out;
  }), served);
  await browser.close();
  srv.close();

  const fields = Object.keys(FIELD_SOURCES);
  const stats = {}; fields.forEach(f => { stats[f] = { listed: 0, filled: 0, missingButListed: 0, notMid: 0, examplesMissing: [], examplesNotMid: [] }; });
  const report = [];
  sample.forEach((e, i) => {
    const raw = raws[i], w = served[i], p = picks[i];
    const row = { id: e.id, comp: e.compName, game: e.home + " v " + e.away, start: e.start, workerOk: !!(w && w.ok), fields: {} };
    if (!raw || raw.error) { row.rawError = raw && raw.error; report.push(row); return; }
    fields.forEach(f => {
      const L = rawLadder(raw, f), got = p && p[f];
      const s = stats[f];
      if (L.priced.length) s.listed++;
      if (got) s.filled++;
      if (L.priced.length && !got) {
        s.missingButListed++;
        if (s.examplesMissing.length < 6) s.examplesMissing.push({ game: row.game, comp: e.compName, id: e.id, rawLines: L.priced.length, rawMid: L.mid, rawSubs: L.subsSeen.slice(0, 6), workerMarketIds: (w && w.data && w.data.markets || []).map(m => m.id + ":" + m.specifier).filter((x, k, a) => a.indexOf(x) === k).slice(0, 30), workerOk: !!(w && w.ok), workerError: w && w.error || null });
      }
      if (got && L.mid != null && Number(got.line) !== halfRule(L.mid)) {
        s.notMid++;
        if (s.examplesNotMid.length < 6) s.examplesNotMid.push({ game: row.game, id: e.id, picked: got.line, pickedPrices: [got.over, got.under], rawMid: L.mid, midPrices: L.lines[L.mid] ? [L.lines[L.mid].over, L.lines[L.mid].under] : [null, null], ladder: L.priced });
      }
      row.fields[f] = { picked: got ? got.line : null, rawMid: L.mid == null ? null : halfRule(L.mid), rawLines: L.priced.length };
    });
    /* FT spread: listed = basketball.handicap has at least one home/away pair (paused or priced). */
    {
      const hs = stats.__hcp = stats.__hcp || { listed: 0, filled: 0, missingButListed: 0, notMain: 0, examples: [] };
      const sm = raw.markets && raw.markets["basketball.handicap"];
      let first = null, listed = false;
      Object.keys(sm && sm.submarkets || {}).forEach(sub => {
        const sels = sm.submarkets[sub].selections || [];
        const anyEnabled = sels.some(x => x && (!x.status || x.status === "SELECTION_ENABLED"));
        const byLine = {}, order = [];
        sels.forEach(x => { if (anyEnabled && x.status && x.status !== "SELECTION_ENABLED") return; const h = kv(x.params).handicap; if (h == null) return; if (!byLine[h]) { byLine[h] = {}; order.push(h); } byLine[h][x.outcome] = 1; });
        order.forEach(h => { if (byLine[h].home && byLine[h].away) { listed = true; if (first == null) first = Number(h); } });
      });
      const got = p && p.hcpMarket;
      if (listed) hs.listed++;
      if (got) hs.filled++;
      if (listed && !got) { hs.missingButListed++; if (hs.examples.length < 6) hs.examples.push({ game: row.game, id: e.id, first }); }
      if (got && first != null && Number(got.line) !== halfRule(first)) { hs.notMain++; if (hs.examples.length < 6) hs.examples.push({ game: row.game, id: e.id, picked: got.line, first }); }
      row.fields.hcpMarket = { picked: got ? got.line : null, cloudbetFirst: first == null ? null : halfRule(first) };
    }
    row.unknownMarketKeys = (w && w.marketKeyDiagnostic && w.marketKeyDiagnostic.unknown) || [];
    report.push(row);
  });
  const hs = stats.__hcp || { listed: 0, filled: 0, missingButListed: 0, examples: [] };
  delete stats.__hcp;
  console.log("\nFT spread       listed " + hs.listed + "  filled " + hs.filled + "  MISSING-but-listed " + hs.missingButListed + "  not-Cloudbet-main " + (hs.notMain || 0) + (hs.examples.length ? "  " + JSON.stringify(hs.examples) : ""));
  console.log("\nField           listed  filled  MISSING-but-listed  NOT-mid");
  fields.forEach(f => { const s = stats[f]; console.log(f.padEnd(15) + String(s.listed).padStart(7) + String(s.filled).padStart(8) + String(s.missingButListed).padStart(20) + String(s.notMid).padStart(9)); });
  fields.forEach(f => {
    const s = stats[f];
    if (s.examplesMissing.length) console.log("\n[" + f + "] missing although Cloudbet lists it:\n" + s.examplesMissing.map(x => "  " + JSON.stringify(x)).join("\n"));
    if (s.examplesNotMid.length) console.log("\n[" + f + "] picked line is not the balanced line:\n" + s.examplesNotMid.map(x => "  " + JSON.stringify(x)).join("\n"));
  });
  /* Per league: games, and listed/filled/missing/not-mid summed over every market field + spread. */
  const byLeague = {};
  report.forEach(r => {
    const L = byLeague[r.comp] = byLeague[r.comp] || { games: 0, listed: 0, filled: 0, missing: 0, notMid: 0, markets: {} };
    L.games++;
    Object.keys(r.fields || {}).forEach(f => {
      const x = r.fields[f];
      const listed = f === "hcpMarket" ? x.cloudbetFirst != null : x.rawLines > 0;
      const filled = x.picked != null;
      const notMid = f === "hcpMarket" ? (filled && listed && Number(x.picked) !== x.cloudbetFirst) : (filled && x.rawMid != null && Number(x.picked) !== x.rawMid);
      if (listed) { L.listed++; L.markets[f] = (L.markets[f] || 0) + 1; }
      if (filled && listed) L.filled++;
      if (listed && !filled) L.missing++;
      if (notMid) L.notMid++;
    });
  });
  const issues = [];
  report.forEach(r => Object.keys(r.fields || {}).forEach(f => {
    const x = r.fields[f];
    const listed = f === "hcpMarket" ? x.cloudbetFirst != null : x.rawLines > 0;
    const exp = f === "hcpMarket" ? x.cloudbetFirst : x.rawMid;
    if (listed && x.picked == null) issues.push(["MISSING", r.comp, r.game, r.id, f, "cloudbet " + exp]);
    else if (listed && exp != null && Number(x.picked) !== exp) issues.push(["NOT-MID", r.comp, r.game, r.id, f, "engine " + x.picked + " vs cloudbet " + exp]);
  }));
  console.log("\nEvery issue (" + issues.length + "):");
  issues.slice(0, 300).forEach(x => console.log("  " + x.join(" | ")));
  console.log("\nPer league (all markets incl. FT spread): games | listed | filled | missing | not-mid");
  Object.keys(byLeague).sort().forEach(k => { const L = byLeague[k]; console.log("  " + k + " | " + L.games + " | " + L.listed + " | " + L.filled + " | " + L.missing + " | " + L.notMid); });
  /* FT-total availability diagnosis: key present? selections enabled/disabled? */
  const ftDiag = { events: 0, keyPresent: 0, enabledLines: 0, onlyDisabled: 0, teamTotalsButNoFt: 0, statuses: {}, periods: {}, examples: [] };
  raws.forEach((raw, i) => {
    if (!raw || raw.error) return;
    ftDiag.events++;
    const tm = raw.markets && raw.markets["basketball.totals"];
    const hasTeam = !!(raw.markets && raw.markets["basketball.team_totals"]);
    if (tm) {
      ftDiag.keyPresent++;
      let en = 0, dis = 0;
      Object.keys(tm.submarkets || {}).forEach(sub => {
        const per = kv(sub).period || "(none)";
        ftDiag.periods[per] = (ftDiag.periods[per] || 0) + 1;
        (tm.submarkets[sub].selections || []).forEach(sel => { const st = sel.status || "(none)"; ftDiag.statuses[st] = (ftDiag.statuses[st] || 0) + 1; if (st === "SELECTION_ENABLED" || st === "(none)") en++; else dis++; });
      });
      if (en) ftDiag.enabledLines++; else if (dis) ftDiag.onlyDisabled++;
      if (!en && dis && (ftDiag.disabledSamples = ftDiag.disabledSamples || []).length < 3) {
        const sub0 = Object.keys(tm.submarkets || {})[0];
        ftDiag.disabledSamples.push({ game: sample[i].home + " v " + sample[i].away, start: sample[i].start, eventStatus: raw.status, sub: sub0, selections: (tm.submarkets[sub0].selections || []).slice(0, 4) });
      }
    }
    if (hasTeam && !(tm && Object.keys(tm.submarkets || {}).length)) {
      ftDiag.teamTotalsButNoFt++;
      if (ftDiag.examples.length < 8) ftDiag.examples.push({ game: sample[i].home + " v " + sample[i].away, comp: sample[i].compName, start: sample[i].start, keys: Object.keys(raw.markets || {}).sort() });
    }
  });
  console.log("\nFT total diagnosis: " + JSON.stringify(ftDiag, null, 1));
  const unknown = {}; report.forEach(r => (r.unknownMarketKeys || []).forEach(k => { unknown[k] = (unknown[k] || 0) + 1; }));
  if (Object.keys(unknown).length) console.log("\nUnclassified Cloudbet market keys seen: " + JSON.stringify(unknown));
  const workerFails = report.filter(r => !r.workerOk).length;
  console.log("\nWorker /sporty/event failures: " + workerFails + " of " + report.length);
  if (process.env.BB_AUDIT_OUT) fs.writeFileSync(process.env.BB_AUDIT_OUT, JSON.stringify({ stats, byLeague, report }, null, 2));
  return 0;
}
main().then(c => process.exit(c || 0)).catch(e => { console.error("audit failed: " + (e && e.stack || e)); process.exit(0); });
