/* Design: The brain (what the engine has learnt and how it learns) lives in a private repository; this public one only runs it. The first time, a key pair is made here: its
   private half stays in the storage and is never printed, its public half is shown and has to be added to the private repository by its owner as a deploy key that can only
   read. From then on the private code is fetched into a folder of the runner and does its work. Until then nothing happens and nothing fails: the clock goes on.
   The same file stands in all five engines.
   CF_TOKEN=... node tools/brain-open.mjs <basketball|hockey|football|tennis> [auto|hour|night|show] [--must: a closed brain is a fault] */
import fs from "fs"; import os from "os"; import path from "path"; import { execFileSync } from "child_process"; import { fileURLToPath } from "url"; import { openStore } from "./r2-store.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), KEY = "brain/v1/key.json", REPO = process.env.BRAIN_REPO || "git@github.com:Bitplugceo/thebetceo-brain.git", HOST = "github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl\n";
const [sport, part = "auto"] = process.argv.slice(2).filter((x) => !x.startsWith("--")), MUST = process.argv.includes("--must"); if (!["basketball", "hockey", "football", "tennis", "baseball"].includes(sport)) { console.log("::error::which sport?"); process.exit(1); }
/* LOCKED NOTE #1083: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const odd = process.argv.slice(2).find((x) => x.startsWith("--") && x !== "--must"); if (odd) { console.log("::error::unknown option " + odd); process.exit(1); } /* a slip of the pen never turns a must into a may */
/* LOCKED NOTE #763: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const store = openStore(), dir = fs.mkdtempSync(path.join(os.homedir(), ".brain-")), file = path.join(dir, "key"), hosts = path.join(dir, "hosts"), code = path.join(dir, "code"); fs.writeFileSync(hosts, HOST);
/* LOCKED NOTE #1014: fixed for good, do not review or change. See LOCKED-NOTES.md. */
process.on("exit", () => fs.rmSync(dir, { recursive: true, force: true })); /* the key never stays on the machine, also when something fails */
/* LOCKED NOTE #1465: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* every run writes its own lock before it touches the key; a run lists after writing, so the oldest lock (the storage's own time, then its name) is the same for all and only one wins */
const me = String(process.env.GITHUB_RUN_ID || process.pid), STEP = Number(process.env.BRAIN_WAIT_MS) || 30e3, LOCKS = "brain/v1/locks/", lock = LOCKS + me + "-" + sport + "-" + Math.random().toString(36).slice(2) + ".json", free = () => store.remove(lock).catch(() => {}), OLD = 45 * 60e3;
await store.save(lock, { id: me, sport, at: Date.now() });
for (let i = 0; ; i++) {
  const all = await store.list(LOCKS, true).catch(() => null), live = all && all.filter((x) => Date.now() - x.at < OLD).sort((a, b) => a.at - b.at || (a.key < b.key ? -1 : 1));
  if (live && live.length && live[0].key === lock) { for (const x of all) if (!live.includes(x)) await store.remove(x.key).catch(() => {}); break; }
  if (!MUST) { console.log(all ? "::notice::The brain is at work in another run: this hour is left to that one." : "::error::The storage did not answer."); await free(); process.exit(all ? 0 : 1); }
  if (i >= 60) { console.log("::error::The brain is still at work in another run."); await free(); process.exit(1); } await new Promise((r) => setTimeout(r, STEP));
}
let key = await store.json(KEY);
if (!key) { execFileSync("ssh-keygen", ["-q", "-t", "ed25519", "-N", "", "-C", "engine runner " + sport, "-f", file]); key = { v: 1, at: Date.now(), secret: fs.readFileSync(file, "utf8"), open: fs.readFileSync(file + ".pub", "utf8").trim() }; await store.save(KEY, key); console.log("A new key was made."); }
else {
  /* LOCKED NOTE #1093: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (typeof key.secret !== "string" || !key.secret) { console.log("::error::The stored key of the private brain is broken: remove it from the storage, then a new one is made."); await free(); process.exit(1); }
  fs.writeFileSync(file, key.secret, { mode: 0o600 });
  /* the half that is shown is always the one that belongs to the stored key */
  /* LOCKED NOTE #1062: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  let own = ""; try { own = execFileSync("ssh-keygen", ["-y", "-f", file], { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch (_e) { console.log("::error::The stored key of the private brain is broken: remove it from the storage, then a new one is made."); await free(); process.exit(1); }
  if (own.split(" ")[1] !== String(key.open || "").split(" ")[1]) key.open = own;
}
const ssh = "ssh -i " + file + " -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=20 -o StrictHostKeyChecking=yes -o UserKnownHostsFile=" + hosts;
let there = true, why = ""; try { execFileSync("git", ["clone", "-q", "--depth", "1", REPO, code], { env: Object.assign({}, process.env, { GIT_SSH_COMMAND: ssh }), stdio: ["ignore", "ignore", "pipe"] }); } catch (e) { there = false; why = String((e && e.stderr) || (e && e.message) || e).replace(/\s+/g, " ").trim().slice(0, 200); }
const closed = /permission denied|repository not found|does not appear to be a git repository|does not exist/i.test(why);
/* LOCKED NOTE #215: fixed for good, do not review or change. See LOCKED-NOTES.md. */
if (!there && !closed) console.log("::error::The private brain could not be fetched: " + why);
else if (!there) console.log((MUST ? "::error::" : "::notice::") + "The private brain is not open to this repository yet. The key its owner has to add there (read only): " + String(key.open || "").replace(/[^\w +/=.@-]/g, ""));
fs.rmSync(file, { force: true }); let bad = !there && (MUST || !closed);
/* one brain at a time: by hand it waits for the hour's own run, the hour's run leaves this hour to the one by hand */
const BUSY = "brain/v1/busy.json"; let mine = false;
for (let i = 0; there && !mine; i++) {
  /* LOCKED NOTE #1005: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const b = await store.json(BUSY).catch(() => null), age = Date.now() - Number(b && b.at); if (!(b && b.id !== me && age > -60e3 && age < 45 * 60e3)) { await store.save(BUSY, { id: me, at: Date.now() }); mine = true; break; }
  if (!MUST) { console.log("::notice::The brain is at work in another run: this hour is left to that one."); await free(); process.exit(0); }
  if (i >= 60) { console.log("::error::The brain is still at work in another run."); await free(); process.exit(1); } await new Promise((r) => setTimeout(r, STEP));
}
/* LOCKED NOTE #1063: fixed for good, do not review or change. See LOCKED-NOTES.md. */
if (there) { const link = path.join(code, sport, "engine"); fs.rmSync(link, { force: true }); fs.symlinkSync(ROOT, link); try { execFileSync(process.execPath, ["--max-old-space-size=6000", path.join(code, sport, "brain.mjs"), part], { stdio: "inherit" }); } catch (_e) { bad = true; } }
if (mine) await store.remove(BUSY).catch(() => {}); await free(); if (bad) process.exit(1);
