/* BB-LEARNER-COMPLETION-V3: the Evidence Engine job's dry run (BB_EVIDENCE_DRY=1) runs the complete learner and writes
   NOTHING. The real job script is started against a local mock Worker that records every request; the dry run must send
   no write, leave the stored registry exactly as it was, and report the decisions it would have made. A normal run on the
   same mock must store the report with compare-and-swap (to prove the mock would have seen a write). Nothing leaves
   this machine. Run: node tests/bb-evidence-dryrun.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url);
import http from "http";
import { spawn } from "child_process";
const E = require("../shared/bb-evidence-engine.js");
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const DAY = 864e5, T0 = Date.now() - 120 * DAY; /* the job runs at the real clock: history ends ~20 days ago */
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const r = rng(5), batches = {};
for (let i = 0; i < 300; i++) {
  const ev = T0 + i * 8 * 3600e3, edge = 2 + r() * 8, win = r() < (edge >= 6 ? 0.66 : 0.4);
  batches["b" + i] = { id: "b" + i, league: "l1", eventId: String(7000 + i), eventIdVerified: true, eventIdentityVerified: true, competitionId: "c1", eventDateMs: ev, capturedAtMs: ev - 7200e3, teamAName: "A" + i, teamBName: "B" + i,
    markets: [{ marketKey: "ft", line: 100, side: "OVER", edge: edge, baseThreshold: 4, decision: edge >= 4 ? "PLAY" : "NO PLAY", gateClass: edge >= 4 ? "PLAY" : "THRESHOLD_BLOCK", result: win ? "WIN" : "LOSS", actualValue: win ? 110 : 90, features: { bbBufV: "BB-BUFFER-LINE-V1", bbBufSteps: 0 } }] };
}
const registry = { v: 2, updatedAtMs: T0 + 50 * DAY, entries: { "threshold:l1|ft": { key: "threshold:l1|ft", kind: "threshold", scope: "l1|ft", v: 2, champion: null,
  challenger: { version: 1, fingerprint: E.settingFp("threshold", "l1|ft", { value: 6 }), value: 6, sinceMs: T0 + 95 * DAY }, championHistory: [], rejected: [], history: [], nextVersion: 2, canaryShare: 0.2, defaultValue: 4 } } };

function mock(extra) {
  const log = [], state = Object.assign({ registry: JSON.stringify(registry) }, extra);
  const srv = http.createServer((req, res) => {
    let body = []; req.on("data", (c) => body.push(c)); req.on("end", () => {
      const u = new URL(req.url, "http://x"); log.push(req.method + " " + u.pathname);
      const json = (o, code) => { res.writeHead(code || 200, { "Content-Type": "application/json" }); res.end(typeof o === "string" ? o : JSON.stringify(o)); };
      if (/^\/lock\/v1\/(unlock|check)$/.test(u.pathname)) return json({ ok: true, configured: true, token: "t", exp: 4102444800000 });
      if (u.pathname === "/learn-sync/v1/batches" && u.searchParams.get("list")) return json({ ok: true, ids: Object.keys(batches), up: state.keepBase ? Object.fromEntries(Object.keys(batches).map((id) => [id, 1000])) : {} });
      if (u.pathname === "/learn-sync/v1/batches") return json({ ok: true, rows: u.searchParams.get("ids").split(",").map((id) => ({ batch: batches[id] })) });
      if (u.pathname === "/cloud-sync" && state.picks) return json({ ok: true, state: { activePicks: [], archivedPicks: state.picks } });
      if (u.pathname === "/evidence/v1/base" && state.keepBase) { if (req.method === "POST") { state.base = Buffer.concat(body); return json({ ok: true, stored: true }); } if (state.base) { res.writeHead(200); return res.end(state.base); } }
      if (u.pathname === "/evidence/v1/base") return req.method === "GET" ? json({ ok: true, base: null }, 404) : json({ ok: true, stored: true });
      if (u.pathname === "/evidence/v1/promotions") return json('{"ok":true,"v":1,"promotions":' + state.registry + "}");
      if (u.pathname === "/evidence/v1/report" && req.method === "POST") {
        const rep = JSON.parse(Buffer.concat(body).toString());
        if (rep.promotions) state.registry = JSON.stringify(rep.promotions);
        return json({ ok: true, stored: true, bytes: 1, historyKey: "h", registryBase: req.headers["x-registry-base"] });
      }
      json({ ok: false, error: "unknown" }, 404);
    });
  });
  return new Promise((res) => srv.listen(0, "127.0.0.1", () => res({ srv, log, state, url: "http://127.0.0.1:" + srv.address().port })));
}
function runJob(url, env) {
  return new Promise((res) => {
    const p = spawn(process.execPath, [new URL("../tools/evidence-job.js", import.meta.url).pathname], { env: Object.assign({}, process.env, { BB_WORKER_URL: url, BB_ENGINE_USER: "TEST_USER_KEY", BB_ENGINE_PIN: "0000", BB_EVIDENCE_OUT: "" }, env) });
    let out = ""; p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (out += d)); p.on("close", (code) => res({ code, out }));
  });
}
{
  const m = await mock();
  const dry = await runJob(m.url, { BB_EVIDENCE_DRY: "1" });
  ok(dry.code === 0, "dry run exits 0: " + dry.out.slice(-400));
  ok(m.log.every((x) => /^GET /.test(x) || x === "POST /lock/v1/unlock"), "dry run sent only reads: " + JSON.stringify(m.log.filter((x) => !/^GET /.test(x))));
  ok(m.state.registry === JSON.stringify(registry), "the stored registry is byte-for-byte unchanged after the dry run");
  const line = dry.out.split("\n").find((l) => l.startsWith("DRY RUN SUMMARY ")), sum = line ? JSON.parse(line.slice(16)) : null;
  ok(sum && sum.writesSent === 0 && sum.storedRegistryUnchanged === true && sum.deterministic === true, "summary proves no writes, unchanged registry, same decisions on the same evidence");
  ok(sum && sum.live.some((x) => x.key === "threshold:l1|ft" && x.challenger && x.challenger.monitor && x.challenger.monitor.harm), "the summary shows the live canary's monitoring calculation: " + JSON.stringify(sum && sum.live));
  ok(sum && sum.coverage && sum.coverage.gateVerifiedSettledEvents === 300, "all 300 gate-verified settled games were read");
  const labs = Object.fromEntries(dry.out.split("\n").filter((l) => l.startsWith("HONEST LAB ")).map((l) => [l.split(" ")[2], l.slice(l.indexOf(" ", 11) + 1)]));
  ok(labs.finished === "300" && labs.games === "300" && JSON.parse(labs.byMarket).ft.n === 300 && JSON.parse(labs.ways)["per market and league"].all.n === 300, "the lab of the honest chance reads the same games: " + JSON.stringify(labs).slice(0, 300));
  ok(!/"A\d+"|"B\d+"|l1|7\d{3}"/.test(Object.values(labs).join(" ")), "the lab prints totals only: no team, league or game");
  const live = await runJob(m.url, {});
  ok(live.code === 0 && m.log.includes("POST /evidence/v1/report"), "a normal run on the same mock does write (so the dry-run check is meaningful)");
  m.srv.close();
}
{ /* a result saved without its number: read from the pick in the record, else looked up once in the tracker, and kept in the base */
  const { pickRecordId } = require("../tools/evidence-job.js"), H = 3600e3;
  const old = (k, i, tp) => { const id = pickRecordId({ pickId: k }), ev = T0 + i * DAY; batches[id] = { id, source: "legacy-tracker-import", league: "l1", eventId: "9" + i, eventIdVerified: true, eventIdentityVerified: true, competitionId: "c1", eventDateMs: ev, capturedAtMs: ev - 2 * H, teamAName: "OA" + i, teamBName: "OB" + i, sourceSnapshots: tp ? { legacyTrackedPick: tp } : {},
    markets: [{ marketKey: "team_a", line: 108.5, side: "OVER", pick: "OVER", projection: 112, edge: 3.5, decision: "PLAY", result: "WIN", actualValue: null }] }; return id; };
  const p = (k, score) => ({ pickId: k, homeId: "1", awayId: "2", actualScore: score, scoreOrientation: "id" });
  const ids = [old("k1", 1, p("k1", "114 - 98")), old("k2", 2, null), old("k3", 3, null)];
  const m = await mock({ keepBase: true, picks: [p("k2", "120 - 90")] });
  const one = await runJob(m.url, { BB_EVIDENCE_VERIFY: "1" });
  ok(one.code === 0 && /looked up in the tracker \(1 picks\): 1 found, 0 refused, 1 have no score saved/.test(one.out) && /VERIFY records: 303 identical, 0 different/.test(one.out), "first run looks the missing numbers up and a fresh download compares equal: " + one.out.split("\n").filter((l) => /tracker|VERIFY|failed/.test(l)).join(" | "));
  ok(/Results with their number: 302 of 303 \(99\.7%\), 2 of them read back/.test(one.out), "the log says how many results have their number: " + (one.out.split("\n").find((l) => /Results with/.test(l)) || ""));
  const asked = m.log.filter((x) => x === "GET /cloud-sync").length; delete batches[ids[1]];
  const two = await runJob(m.url, {});
  ok(two.code === 0 && m.log.filter((x) => x === "GET /cloud-sync").length === asked && /Results with their number: 302 of 303/.test(two.out), "the next run keeps the numbers, also for a record deleted since, and does not ask the tracker again: " + two.out.slice(-300));
  m.srv.close(); ids.forEach((id) => delete batches[id]);
}
{ /* the guard itself: a write attempted during a dry run is refused before it leaves */
  process.env.BB_EVIDENCE_DRY = "1";
  const JOB = require("../tools/evidence-job.js");
  let refused = false; try { await JOB.guardedFetch("http://127.0.0.1:9/evidence/v1/report", { method: "POST" }); } catch (e) { refused = /dry run: refused/.test(e.message); }
  ok(refused, "guardedFetch refuses a POST in a dry run");
  delete process.env.BB_EVIDENCE_DRY;
}
console.log(`bb evidence-dryrun tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
