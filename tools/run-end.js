/* Design: how a background run ends, the same text in all five engines. A run that made predictions and could save none of them, one whose page never started, one that could not read the list of games, or one in which every game broke
   did nothing for the owner, so it ends red. A quiet day, a dry run and a run in which only a part went wrong stay green. The next run starts by itself in every case. */
"use strict";
const FEW = 3; /* one or two games that break are not yet a broken run */
/* r = { dry, started: false when the page never got ready, unread: why the list of games could not be read, games, errors, asked and lost: see watchOwn, useful: how many games got a
   prediction that can be used, saves: [{ what, made, kept, why }] }. Returns the reason, or "" */
function runFault(r) {
  r = r || {}; if (r.dry) return "";
  if (r.started === false) return "The app never got ready, so no game was predicted.";
  /* LOCKED NOTE #893: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (r.unread && !(Number(r.games) > 0)) return "The list of games could not be read: " + String(r.unread).slice(0, 160) + ".";
  /* LOCKED NOTE #2353: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (Number(r.lost) > 0 && Number(r.lost) * 2 >= Number(r.asked) && !(Number(r.useful) > 0)) return "The engine's own server refused or lost " + r.lost + " of " + r.asked + " questions, and nothing could be predicted.";
  if (Number(r.games) >= FEW && Number(r.errors) >= Number(r.games)) return "Every one of " + r.games + " games ended with an error.";
  const lost = (r.saves || []).find((s) => s && Number(s.made) > 0 && !(Number(s.kept) > 0));
  return lost ? "None of the " + (lost.what || "predictions") + " could be saved" + (lost.why ? ": " + String(lost.why).slice(0, 160) : "") + "." : "";
}
/* LOCKED NOTE #1097: fixed for good, do not review or change. See LOCKED-NOTES.md. */
function endRun(r, log) { const why = runFault(r).replace(/[\r\n]+/g, " ") /* one line: GitHub reads a second one as something of its own */; if (why) (log || console.log)("::error::" + why); return why ? 1 : 0; }
/* counts what a page of the robot asks the engine's own server, and what is refused, broken or kept from the page. Leaving a page is no refusal, and "not there" (404) is an answer */
function watchOwn(page, own, c) {
  c = c || { asked: 0, lost: 0 }; const mine = (q) => q.method() !== "OPTIONS" && own(q.url());
  page.on("request", (q) => { if (mine(q)) c.asked++; });
  page.on("requestfailed", (q) => { if (mine(q) && !/ERR_ABORTED/.test(String((q.failure() || {}).errorText))) c.lost++; });
  page.on("response", (a) => { const s = a.status(); if (mine(a.request()) && (s === 401 || s === 403 || s === 429 || s >= 500)) c.lost++; });
  return c;
}
module.exports = { runFault, endRun, watchOwn, FEW };
