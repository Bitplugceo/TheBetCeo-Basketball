/* Owner's order of 30 December 2026: every game that is predicted already gets its newest line and, when the line moved, a new prediction, not once an hour but every ten minutes. The hourly job
   waited idle for the next hour; now it uses that time. This starts one command again every ten minutes until the hour is nearly over, one after the other, never two at once. A look that fails is told
   and the next one still comes; when not one look went well the step is red.
     node tools/every-ten.mjs START -- COMMAND [WORDS...]     START: the second at which this run of the job began
   Nothing starts later than 52 minutes after START, and a look that hangs is ended after 12 minutes, so the next hour begins on time. */
import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url"; import fs from "node:fs";
export const EVERY_S = 600, LAST_S = 52 * 60, HANG_S = 720;
/* when the next look starts, in seconds, or null when this hour has no room for it. begun: when the last one started */
export const nextAt = (start, begun, now, every = EVERY_S, last = LAST_S) => { const at = Math.max(begun + every, now); return at - start > last ? null : at; };
export async function loop(start, look, { now = () => Math.floor(Date.now() / 1000), wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), every = EVERY_S, last = LAST_S, say = console.log } = {}) {
  let good = 0, bad = 0, begun = now();
  for (;;) { const at = nextAt(start, begun, now(), every, last); if (at === null) break; if (at > now()) await wait(at - now()); begun = now(); say("look " + (good + bad + 1) + " of this hour, " + new Date(begun * 1000).toISOString().slice(11, 16) + " UTC"); const code = await look(); if (code === 0) good++; else { bad++; say("::warning::this look at the lines failed (" + code + "); the next one comes in ten minutes"); } }
  say("Looks at the lines this hour, after the first: " + good + " good, " + bad + " failed."); return bad && !good ? 1 : 0;
}
export const run = (cmd, hang = HANG_S) => new Promise((done) => { const c = spawn(cmd[0], cmd.slice(1), { stdio: "inherit", detached: true /* its own group, so what it started ends with it */ }), t = setTimeout(() => { try { process.kill(-c.pid, "SIGKILL"); } catch (_e) { c.kill("SIGKILL"); } }, hang * 1000); c.on("error", (e) => { clearTimeout(t); done(e.code || "not started"); }); c.on("exit", (code, sig) => { clearTimeout(t); done(sig ? "ended after " + hang + " seconds" : code); }); });
if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const start = Number(process.argv[2]), cmd = process.argv.slice(4); if (!(start > 1e9) || process.argv[3] !== "--" || !cmd.length) { console.error("say: node tools/every-ten.mjs START -- COMMAND"); process.exit(2); }
  process.exit(await loop(start, () => run(cmd)));
}
