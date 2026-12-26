/* Checks for the fixes made from the owner's list of 2,475 issues ("Audit issue N" in LOCKED-NOTES.md). Made-up data only, nothing is sent anywhere. */
/* LOCKED NOTE #793 (LOCKED #793): issue 1, no zoom on a tap. */
/* LOCKED NOTE #792 (LOCKED #792): issue 78, a training started by hand. */
/* LOCKED NOTE #791 (LOCKED #791): issue 77, an empty entry in the learner's storage. */
/* LOCKED NOTE #790 (LOCKED #790): issue 76, predictions made while the learner's storage opens. */
/* LOCKED NOTE #789 (LOCKED #789): issue 70, a slow storage does not cost the saved tracker. */
/* LOCKED NOTE #788 (LOCKED #788): issue 58, one tracker refresh at a time. */
/* LOCKED NOTE #787 (LOCKED #787): issue 53, the full details of a pick are sent later. */
/* LOCKED NOTE #786 (LOCKED #786): issue 50, a bet that was given back is no result. */
/* LOCKED NOTE #785 (LOCKED #785): issue 48, a live check that was put aside. */
/* LOCKED NOTE #784 (LOCKED #784): issue 46, a team search that fails. */
/* LOCKED NOTE #783 (LOCKED #783): issue 45, an empty entry in the pick list. */
/* LOCKED NOTE #782 (LOCKED #782): issue 44, a pick with a number as date. */
/* LOCKED NOTE #781 (LOCKED #781): issue 43, no line is not line 0. */
/* LOCKED NOTE #780 (LOCKED #780): issue 39, emptying the team box stops the search. */
/* LOCKED NOTE #779 (LOCKED #779): issue 35, a line range of zero. */
/* LOCKED NOTE #778 (LOCKED #778): issue 33, a pick that was taken back. */
/* LOCKED NOTE #777 (LOCKED #777): issue 29, a save that was given up. */
/* LOCKED NOTE #776 (LOCKED #776): issue 13, the battery of Engine Health. */
/* LOCKED NOTE #775 (LOCKED #775): issue 12, the big table on a phone. */
/* LOCKED NOTE #774 (LOCKED #774): issue 9, only text goes back from a backup. */
/* LOCKED NOTE #773 (LOCKED #773): issue 8, a backup holds only its own engine. */
/* LOCKED NOTE #772 (LOCKED #772): issue 2, a day that does not exist. */
import fs from "node:fs";
const file = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const html = file("index.html");
let good = 0, bad = 0;
const ok = (what, cond) => { cond ? good++ : bad++; if (!cond) console.log("FAIL " + what); };
const same = (what, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); ok(what + (a === b ? "" : " (got " + a + ", wanted " + b + ")"), a === b); };
/* the text of a function as it stands in the page (n: the how-manieth of that name) */
function text(name, n = 0) {
  const re = new RegExp("(?:async\\s+)?function\\s+" + name + "\\s*\\(", "g"); let m; for (let i = 0; i <= n; i++) m = re.exec(html);
  if (!m) throw new Error("no function " + name);
  for (let i = html.indexOf("}", m.index); i > 0; i = html.indexOf("}", i + 1)) { const t = html.slice(m.index, i + 1); try { new Function("return (" + t + "\n)"); return t; } catch (_e) { if (i - m.index > 90000) break; } }
  throw new Error("no end of function " + name);
}
/* the functions, with stand-ins for what they use */
function use(names, stand = {}) { return new Function(...Object.keys(stand), names.map((n) => text(n)).join("\n") + "\nreturn {" + names.join(",") + "};")(...Object.values(stand)); }
/* a page with boxes that are made when they are asked for */
function boxes(start = {}) { const m = new Map(); const el = (id) => { if (!m.has(id)) m.set(id, { id, value: start[id] ?? "", textContent: "", innerHTML: "", style: {}, dataset: {}, isConnected: true, classList: { add() {}, remove() {}, toggle() {} }, parentElement: { style: {} }, children: [], appendChild(c) { this.children.push(c); }, addEventListener() {}, remove() { m.delete(id); } }); return m.get(id); }; return { getElementById: el, createElement: () => ({ dataset: {}, style: {}, addEventListener() {} }), querySelectorAll: () => [], body: { classList: { add() {}, remove() {} } }, all: m }; }
const has = (t, f = html) => f.includes(t);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* the battery is an inline element: without "block" its width is ignored; the big table is small on a phone */
{ const css = html;
  ok("the battery fill is a block", /\.engine-battery-fill \{\s*display: block;/.test(css));
  const at = css.indexOf(".tracker-analytics-table.tracker-gods-eye-table {"); ok("the phone size of the big table wins over the common one", at > 0 && /max-width: 560px/.test(css.slice(css.lastIndexOf("@media", at), at)) && /font-size: 8\.5px/.test(css.slice(at, at + 200))); }
ok("no zoom on a tap", /<meta[^>]*maximum-scale=1/.test(html));

/* dates that do not exist */
{ const { bbToDate12: d, safeParseDate: s } = use(["bbToDate12", "safeParseDate"]);
  ok("31 February is no date, with and without an hour", d("2026-02-31") === null && d("2026-02-31T10:00:00Z") === null && s("2026-02-31T10:00:00Z") === 0 && s("2026-02-31") === 0);
  ok("a real date is read as before", d("2028-02-29T10:00:00Z").getTime() === Date.UTC(2028, 1, 29, 10) && s("2028-02-29T10:00:00Z") === Date.UTC(2028, 1, 29, 10) && s(1767225600) === 1767225600000);
  const { getTrackerPickStamp: st } = use(["safeParseDate", "getTrackerPickStamp"]);
  same("a pick with a number as date has its place in the row", [st({ createdAt: 1767225600000 }), st({ createdAt: "2026-01-01T00:00:00Z" }), st({})], [1767225600000, Date.UTC(2026, 0, 1), 0]);
  const { getPendingActivePickCount: n } = use(["safeParseDate", "getPendingActivePickCount"], { bbTrackerStatusCategory: (p) => (p ? "pending" : "unknown") });
  ok("an empty entry does not stop the count", n({ activePicks: [null, { eventDate: Date.now() + 1000 }] }) >= 1); }
/* no line is not line 0 */
{ const { trackedLineSegment: l } = use(["bbStrictFinite", "trackedLineSegment"]);
  same("an empty line is no line", [l({ openLine: "", line: 5.5 }), l({ openLine: false, line: 5.5 }), l({ line: [] }), l(null), l({ line: 0 }), l({ openLine: 6.5, line: 5.5 }), l({ line: "5.50" })], ["5.5", "5.5", "noline", "noline", "0", "6.5", "5.5"]); }
/* a pick that was taken back shows nothing of the old one */
{ const { forcePickNoPlayWithNote: f } = use(["forcePickNoPlayWithNote"]); const p = f({ pick: "Over 5.5", predictionText: "Over 5.5", confidence: "A", confidenceGrade: "A", confidenceDisplay: "A", isLock: true }, "why");
  same("a pick that was taken back keeps no grade and no old text", [p.pick, p.predictionText, p.confidence, p.confidenceGrade, p.confidenceDisplay, p.isLock, p.whyPick], ["NO PLAY", "NO PLAY", null, null, null, false, "why"]); }
ok("a line of 0 or less is named for what it is", has('"Market range endpoints must be greater than zero"') && !has("endpoints are not finite numbers"));
/* the backup file */
{ const skip = new Function("return " + /var OTHER_ENGINE = (\/.*\/);/.exec(html)[1])();
  ok("a backup of one engine holds nothing of another one", ["FB_A", "BKARCH_1", "AF_X", "TN_X", "BZ_X"].every((k) => skip.test(k)) && skip.test("BB_PHONE_ROOM_V1") && !skip.test("BB_TRACKED_PICKS"));
  ok("a value that is no text is refused when a backup is put back", /if \(typeof data\.ls\[k\] !== "string"\) \{\s*fails\+\+;\s*return;/.test(html)); }
/* searching a team */
{ const doc = boxes(), log = []; let give; const S = { document: doc, normalizeTeamName: (x) => String(x).toLowerCase(), g_lastFetchedTeams: { A: "", B: "" }, clearAutoFill() {}, setStatusText() {}, setFetchAuditIssues() {}, resetResultsTable() {}, selectedTeamIds: {}, validateFetchSection() {}, closeDrop: (id) => { doc.getElementById(id).style.display = "none"; }, isAutoFetchLeague: () => true, isEspnAutoFetchLeague: () => true, g_teamSearchControllers: {}, fetchLeagueTeamCatalog: () => new Promise((yes, no) => { give = { yes, no }; }), highlight: (x) => x, selectTeam() {}, console: { error: (x) => log.push(x) }, activeDropTeam: "" };
  const { onTeamInput: f } = use(["onTeamInput"], S), box = doc.getElementById("teamAName"), drop = doc.getElementById("dropA"); doc.getElementById("leagueSelect").value = "x";
  box.value = "abc"; const first = f("A"), g1 = give; box.value = ""; await f("A"); g1.yes([{ name: "abc", id: 1 }]); await first;
  ok("an emptied box stays closed when the old search comes in", drop.style.display === "none");
  drop.style.display = "block"; box.value = "abd"; const second = f("A"); give.no(new Error("down")); await second;
  ok("a search that fails closes the names of the search before", drop.style.display === "none" && log.length === 1); }
/* bets that were given back */
{ const rows = [{ eventId: "g1", league: "l", marketKey: "ft", resultStatus: "push", actualScore: "VOID", s: 9 }, { eventId: "g1", league: "l", marketKey: "team_a", resultStatus: "win", s: 1 }];
  const { buildBestPickOnlyShadowExperiment: f } = use(["buildBestPickOnlyShadowExperiment"], { TableView: { isVoid: (p) => /^void$/i.test(String(p.actualScore || "")) }, getBestPickShadowSortScore: (p) => p.s, getTrackedPickEdgeAbsPoints: () => 0, buildSettledPickRecord: (l) => ({ wins: l.filter((p) => p.resultStatus === "win").length, n: l.length }) });
  same("a bet that was given back does not take the place of a real one", f(rows).rows.map((r) => [r.wins, r.n]), [[1, 1], [1, 1]]);
  const t = text("rebuildTrackerStats"); ok("nor a place in the last 30", /_settledForDivergence = all\.filter\([\s\S]{0,140}!TableView\.isVoid\(p\)/.test(t) && /_settledSorted = _settledForDivergence\.slice\(\)/.test(t)); }
/* one refresh at a time, also when the first one is slow */
{ const t = text("refreshTrackerInBackground"); let run = 0, most = 0, now = 0; const W = {}; const slow = async () => { run++; most = Math.max(most, run); await wait(60); run--; };
  const quick = t.replace(/25e3|25000/, "10").replace(/9e4|90000/, "10").replace(/3e4|30000/, "10");
  const make = new Function("window", "slow", "wait", "let g_trackerDeleteInFlight=false,g_manualSettleInFlight=false,g_refreshTrackedPicksInFlight=false;const g_trackerState={activePicks:[]},g_liveGameStatus=new Map();function queueTrackerFollowupRefresh(){} function hydrateTrackedPicks(){return Promise.resolve();} const refreshTrackedPickResults=slow; function forceTrackerSaveNow(){return Promise.resolve();} function engineDebug(){} function scheduleLiveClockPoll(){} function renderTrackedPicks(){}\n" + quick + "\nreturn { f: refreshTrackerInBackground, busy: () => g_refreshTrackedPicksInFlight };");
  const o = make(W, slow, wait); await o.f(); ok("the refresh is still busy while its slow work runs", o.busy() === true); await o.f(); await wait(80); ok("no second refresh ran beside it", most === 1 && o.busy() === false); }
/* the learner: nothing is lost when its storage does not open */
{ const t = text("bbALInit"); ok("what was caught while the storage opened stays in the row until it is written", (t.match(/bbALPendingWrites\.forEach\(b => \{ const ix/g) || []).length === 2 && (t.match(/bbALPendingWrites\.splice\(0\)/g) || []).length === 1);
  ok("an empty entry of the storage is left out at every way in", (t.match(/\.filter\(b => b && b\.id && !bbALGone\.has/g) || []).length === 3); }
{ const calls = []; const o = new Function("calls", "setTimeout", "clearTimeout", "let bbALLastTrainingTimer=null,bbALTrainingNextForce=false;const g_bbAL={};function bbALSaveMeta(){} function bbALTrainAll(f){calls.push(f);return Promise.resolve();}\n" + text("bbALScheduleTraining", 0) + "\nreturn bbALScheduleTraining;")(calls, (f) => { calls.next = f; return 1; }, () => {});
  o(true); o(); calls.next(); o(); calls.next(); same("a training asked for by hand is not lost when it is planned again", calls.slice(), [true, false]);
  ok("nor when another one runs", (html.match(/bbALTrainingRerunForce = bbALTrainingRerunForce \|\| !!force;/g) || []).length === 2); }
/* the saved copy of the tracker */
{ const t = text("bbTk3CacheRead"), run = async (err, rec) => { let gone = 0; const tx = async (mode, w) => { if (mode === "readwrite") { gone++; return null; } if (err) throw new Error(err); return rec; };
    const f = new Function("tx", "const _bbIdbTx=tx,g_bbTk3Stats={};function bbTk3CacheKey(){return 'k';} function getTrackerUserKey(){return 'me';} function trackerDebug(){}\n" + t + "\nreturn bbTk3CacheRead;")(tx); const r = await f(); return [r, gone]; };
  same("a slow storage does not cost the saved copy", await run("IndexedDB readonly timeout"), [null, 0]); same("a damaged copy is thrown away", await run("", { v: 1, user: "me", chunks: { "a:1": { rev: 1, text: "{" } } }), [null, 1]); }
{ const t = text("_bbIdbTxOnce"); ok("a save that was given up is really stopped", t.indexOf("let tx;") < t.indexOf("setTimeout") && /if \(tx\) tx\.abort\(\)/.test(t)); }
console.log(good + " passed, " + bad + " failed"); process.exit(bad ? 1 : 0);
