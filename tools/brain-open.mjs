/* Design: The brain (what the engine has learnt and how it learns) lives in a private repository; this public one only runs it. The first time, a key pair
   is made here: its private half stays in the storage, its public half is printed and has to be added to the private repository as a deploy key. From then
   on the private code is put into the folder brain/ of the runner. Nothing of it is printed. CF_TOKEN=... CF_ACC=... node tools/brain-open.mjs */
import fs from "fs"; import os from "os"; import path from "path"; import { execFileSync } from "child_process"; import { openStore } from "./r2-store.mjs";
const KEY = "brain/v1/key.json", REPO = "git@github.com:Bitplugceo/thebetceo-brain.git", HOST = "github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl\n";
const store = openStore(), dir = fs.mkdtempSync(path.join(os.homedir(), ".brain-")), file = path.join(dir, "key"), hosts = path.join(dir, "hosts"); fs.writeFileSync(hosts, HOST);
let key = await store.json(KEY);
if (!key) { execFileSync("ssh-keygen", ["-q", "-t", "ed25519", "-N", "", "-C", "engine runner", "-f", file]); key = { v: 1, at: Date.now(), secret: fs.readFileSync(file, "utf8"), open: fs.readFileSync(file + ".pub", "utf8").trim() }; await store.save(KEY, key); console.log("A new key was made."); }
else fs.writeFileSync(file, key.secret, { mode: 0o600 });
const ssh = "ssh -i " + file + " -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=" + hosts;
try { execFileSync("git", ["clone", "-q", "--depth", "1", REPO, "brain"], { env: Object.assign({}, process.env, { GIT_SSH_COMMAND: ssh }), stdio: ["ignore", "ignore", "pipe"] }); }
catch (e) { console.log("::error::The private repository did not open (" + String(e.stderr || e.message).trim().split("\n").pop().slice(0, 160) + "). Its deploy key has to be: " + key.open); process.exit(1); }
/* the private code finds the engine beside it, and may write its reports back */
execFileSync("git", ["-C", "brain", "config", "core.sshCommand", ssh]); fs.symlinkSync(process.cwd(), "brain/basketball/engine"); console.log("The private code is here.");
