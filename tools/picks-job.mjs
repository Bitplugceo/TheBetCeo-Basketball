/* Design (the owner's question of 24 Dec 2026): why do tracked picks turn to NO PLAY, and does every pick that is still open pass the one rule (shared/one-rule.js)? Reads the synced tracker and the
   newest prediction of each game and counts. It only reads, and prints only totals: no team, no line and no pick.
     CF_TOKEN=... CF_ACC=... node tools/picks-job.mjs */
import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { openStore } from "./r2-store.mjs"; import { engineUser, newest, readSlate } from "./ready-job.mjs"; import { reasonOf } from "./slate-report.mjs";
const need = createRequire(import.meta.url), BB = need("../shared/bb-compact.js"); need("../shared/one-rule.js"); const RULE = globalThis.engineRule;
const bare = (v) => String(v || "").replace(/^.*?(\d+)$/, "$1"), low = (v) => String(v || "").toLowerCase(), add = (o, k) => { o[k] = (o[k] || 0) + 1; };
/* what the one rule says about one market of a prediction, counted again from the hits saved with it: "" = the form backs it and the meetings are not against it, null = nothing saved */
const parts = (m) => { const f = (m && m.features) || {}, s = (m && m.sevenTen) || {}; return { form: s.form || (f.formWindowDiagnostics && f.formWindowDiagnostics.form) || null, met: s.h2h || f.h2hFinalGate || null }; };
export function ruleOf(m) {
  const { form, met } = parts(m); if (!form || !(form.A || form.B)) return null;
  const back = [form.A, form.B].filter(Boolean).every((t) => Number(t.decided) >= RULE.MIN && Number(t.hits) >= RULE.need(t.decided)), n = Number(met && met.decided) || 0;
  return RULE.agree({ status: n >= 2 && (Number(met.hits) || 0) < RULE.need(n) ? "FAIL" : "PASS", decided: n }, { status: back ? "PASS" : "FAIL" });
}
/* the side of a pick, in the words of the tracker or of the prediction */
const sideOf = (p) => { const s = low(p && p.side).trim(), t = low(p && (p.pick || p.predictionText)).trim(), m = /^(over|under|home|away)\b/.exec(s) || /^(over|under|home|away)\b/.exec(t); return m ? m[1] : /^team[ _]a\b/.test(s) || /^team a\b/.test(t) ? "home" : /^team[ _]b\b/.test(s) || /^team b\b/.test(t) ? "away" : ""; };
export function judge(picks, rows, now) {
  const byId = new Map(), out = { on: 0, off: 0, onWhy: {}, offWhy: {}, old: 0, met: {}, line: {} };
  for (const b of rows) { const f = b.fixtureMeta || {}; for (const id of [b.eventId, b.rawEventId, f.eventId, f.cloudbetEventId].map(bare)) { const o = id && byId.get(id); if (id && (!o || Number(b.capturedAtMs) > Number(o.capturedAtMs))) byId.set(id, b); } }
  for (const p of picks) {
    if (!p || p.lean || p.isShadow === true || low(p.resultStatus || "pending") !== "pending" || !(Date.parse(p.eventDate) > now)) continue;
    const b = [p.eventId, p.sportyEventId].map(bare).filter(Boolean).map((i) => byId.get(i)).find(Boolean), m = b && (b.markets || []).find((x) => x && low(x.marketKey) === low(p.marketKey)), plays = m && BB.pickOf(m);
    if (p.nowOff === true) { out.off++; const why = m ? (plays ? "the newest answer plays, on another side or line" : reasonOf(m, b)[0]) : "no newer prediction"; add(out.offWhy, /FORM_FAIL|RECENT FORM/.test(why) ? "60% rule: recent form" : /H#H_SUPPORT_FAIL/.test(why) ? "60% rule: meetings" : why); continue; }
    out.on++; if (!m) { add(out.onWhy, "no newer prediction to compare"); continue; }
    if (b.rule !== BB.RULE) { out.old++; add(out.onWhy, "waits to be predicted again under the rule"); continue; }
    /* LOCKED NOTE #699: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (plays && sideOf(p) && sideOf(m) && sideOf(p) !== sideOf(m)) { add(out.onWhy, "the newest answer plays the other side, the page will follow with NO PLAY"); continue; }
    const r = ruleOf(m), met = parts(m).met; add(out.onWhy, !plays ? "the newest answer is NO PLAY, the page will follow" : r === null ? "plays under the rule, no counts saved" : r === "" ? "plays, and passes the rule when counted again" : "PLAYS BUT FAILS THE RULE: " + r);
    if (plays && r === "") { add(out.met, !met ? "form; the meetings are not saved" : Number(met.decided) >= 2 ? "meetings and form" : "form alone (fewer than two meetings that decide)"); }
    const d = (Number(p.lineAtPick != null ? p.lineAtPick : p.line) - Number(m.line)) * (/^(under|home)$/.test(low(p.side)) ? 1 : -1); if (plays) add(out.line, !(Math.abs(d) > 1e-6) ? "on the line that was counted" : d > 0 ? "on an easier line since" : "on a harder line since");
  }
  return out;
}
async function run() {
  const store = openStore(), now = Date.now(), user = engineUser(), pre = "kv/tk3:" + user + ":", man = await store.json(pre + "m"); if (!man) throw new Error("no synced tracker");
  const parts = await Promise.all(Object.keys(man.chunks || {}).filter((k) => k.startsWith("a:")).map((k) => store.json(pre + "c:" + k))), dead = new Set((man.tomb || []).map(String)), picks = parts.flatMap((x) => x || []).filter((p) => !dead.has(String(p.pickId)) && !dead.has(String(p.signature))), { rows } = await readSlate(store, user, now, 4), r = judge(picks, newest(rows, now), now);
  if (parts.length && parts.every((x) => !x)) throw new Error("no part of the tracker could be read");
  const say = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => n + "x " + k).join(" | ") || "none";
  console.log("Picks in the active parts of the tracker: " + picks.length + " (tracker last saved " + man.updatedAt + "). Games still to start: " + newest(rows, now).length + ".");
  console.log("Open picks: " + r.on + ": " + say(r.onWhy)); console.log("  backed by: " + say(r.met)); console.log("  the line now: " + say(r.line)); console.log("Turned to NO PLAY: " + r.off + ": " + say(r.offWhy));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run().catch((e) => { console.log("::error::Picks: " + (e && e.message || e)); process.exitCode = 1; });
