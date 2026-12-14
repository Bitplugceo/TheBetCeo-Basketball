#!/usr/bin/env node
/* BB-CLOUDBET-RAW-DUMP-V1 — read-only diagnostic.

   For the Cloudbet event ids given in BB_DUMP_IDS (comma separated), it writes every
   NON-player market exactly as Cloudbet's Feed API returns it (every submarket, every
   selection with line, price, status and maxStake), and next to it what the deployed
   Worker serves for the same game (/sporty/event). Used to compare the Feed API line by
   line with what cloudbet.com shows on the same game at the same moment.

   Env: CLOUDBET_API_KEY (required), BB_DUMP_IDS (required), BB_WORKER_URL (default from
        index.html), BB_DUMP_OUT (default cloudbet-raw-dump.json). Exit code 0 always. */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const KEY = String(process.env.CLOUDBET_API_KEY || "").trim();
const CB = "https://sports-api.cloudbet.com/pub/v2/odds";
/* ids, or "comp:<competition key>" (e.g. comp:basketball-usa-nba) to dump every event of that
   competition (up to 20) */
const RAW_IDS = String(process.env.BB_DUMP_IDS || "").split(/[\s,]+/).filter(Boolean);
const COMPS = RAW_IDS.filter(s => /^comp:/.test(s)).map(s => s.slice(5));
const IDS = RAW_IDS.filter(s => !/^comp:/.test(s)).map(s => s.replace(/\D/g, "")).filter(Boolean);
const OUT = process.env.BB_DUMP_OUT || "cloudbet-raw-dump.json";

function workerBase() {
  if (process.env.BB_WORKER_URL) return String(process.env.BB_WORKER_URL).replace(/\/+$/, "");
  const m = fs.readFileSync(path.join(ROOT, "index.html"), "utf8").match(/var BB_WORKER_BASE_URL = "([^"]+)"/);
  return m ? m[1].replace(/\/+$/, "") : "";
}
async function getJson(url, headers) {
  try {
    const res = await fetch(url, { headers: headers || { accept: "application/json" } });
    const text = await res.text();
    try { return { status: res.status, body: JSON.parse(text) }; } catch (_e) { return { status: res.status, text: text.slice(0, 300) }; }
  } catch (e) { return { error: String(e && e.message || e) }; }
}
function slim(ev) {
  const out = {};
  Object.keys(ev && ev.markets || {}).sort().forEach(mk => {
    if (/player/.test(mk)) return;
    const subs = ev.markets[mk].submarkets || {};
    out[mk] = {};
    Object.keys(subs).sort().forEach(sk => {
      out[mk][sk] = (subs[sk].selections || []).map(s => [s.outcome, s.params, s.price, s.status, s.maxStake].join(" | "));
    });
  });
  return out;
}

async function main() {
  if (!KEY) { console.log("CLOUDBET_API_KEY missing; dump not run."); return 0; }
  for (const c of COMPS) {
    const r = await getJson(CB + "/competitions/" + encodeURIComponent(c), { "X-API-Key": KEY, accept: "application/json" });
    const evs = (r.body && r.body.events || []).filter(e => e && e.home && e.away).slice(0, 20);
    console.log("competition " + c + ": HTTP " + (r.status || r.error) + ", events " + evs.length);
    evs.forEach(e => { console.log("  " + e.id + " " + (e.home && e.home.name) + " v " + (e.away && e.away.name) + " " + e.cutoffTime + " status " + e.status); IDS.push(String(e.id)); });
  }
  if (!IDS.length) { console.log("BB_DUMP_IDS empty; nothing to dump."); return 0; }
  /* Only the claim NAMES of the API key are printed, never their values. */
  try {
    const p = KEY.split(".")[1]; const d = JSON.parse(Buffer.from(p.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
    console.log("API key claim names: " + Object.keys(d).sort().join(", "));
    ["role", "roles", "scope", "scopes", "aud", "type", "access"].forEach(k => { if (d[k] != null) console.log("  claim " + k + " = " + JSON.stringify(d[k])); });
  } catch (_e) { console.log("API key is not a decodable JWT"); }
  const H = { "X-API-Key": KEY, accept: "application/json" };
  const base = workerBase();
  const dump = [];
  for (const id of IDS) {
    const raw = await getJson(CB + "/events/" + id, H);
    const ev = raw.body || {};
    const w = await getJson(base + "/sporty/event?id=" + id + "&fresh=1");
    const row = {
      id, fetchedAt: new Date().toISOString(), httpStatus: raw.status, error: raw.error || null,
      name: ev.name || ((ev.home && ev.home.name) + " v " + (ev.away && ev.away.name)),
      competition: ev.competition && ev.competition.key, status: ev.status, startTime: ev.startTime || ev.cutoffTime,
      markets: slim(ev),
      worker: w.body ? { ok: w.body.ok, markets: (w.body.markets || []).map(m => [m.id, m.name, m.desc, m.specifier, m.suspended ? "SUSP" : "", (m.outcomes || []).map(o => o.desc + "@" + o.odds).join(" / ")].join(" | ")) } : { error: w.error || w.status }
    };
    dump.push(row);
    console.log("\n==== " + id + " " + row.name + " [" + row.competition + "] status=" + row.status + " start=" + row.startTime);
    Object.keys(row.markets).forEach(mk => {
      if (!/total|handicap|moneyline/.test(mk)) return;
      Object.keys(row.markets[mk]).forEach(sk => {
        const sels = row.markets[mk][sk];
        const en = sels.filter(x => /SELECTION_ENABLED/.test(x)).length;
        console.log("  " + mk + " {" + sk + "} selections=" + sels.length + " enabled=" + en);
        sels.forEach(x => console.log("      " + x));
      });
    });
    console.log("  -- Worker serves:");
    (row.worker.markets || []).forEach(x => console.log("      " + x));
    await new Promise(r => setTimeout(r, 300));
  }
  /* BB-SLATE-PREFETCH-V1 check: one batched Worker request for all the ids (/sporty/events). */
  const t0 = Date.now();
  const b = await getJson(base + "/sporty/events?fresh=1&ids=" + IDS.join(","));
  const bev = b.body && b.body.events || {};
  console.log("\n==== batch /sporty/events: http " + (b.status || b.error) + " · games " + Object.keys(bev).length + "/" + IDS.length + " · missing " + JSON.stringify(b.body && b.body.missing || []) + " · " + (Date.now() - t0) + " ms (Worker reports " + (b.body && b.body.durationMs) + " ms)");
  Object.keys(bev).forEach(k => {
    const one = dump.find(d => "sr:match:" + d.id === k);
    const ms = bev[k].data.markets.length;
    console.log("  " + k + " markets " + ms + " (single-event route served " + (one && one.worker && one.worker.markets ? one.worker.markets.length : "?") + ") quoteAgeMs " + bev[k].quoteAgeMs);
  });
  fs.writeFileSync(OUT, JSON.stringify(dump, null, 1));
  return 0;
}
main().then(c => process.exit(c || 0)).catch(e => { console.error("dump failed: " + (e && e.stack || e)); process.exit(0); });
