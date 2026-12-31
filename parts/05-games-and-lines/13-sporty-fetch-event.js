/* PART of index.html. */
var _bbSpLiveCheckCache = {}, _bbSpLiveCheckInflight = {};
var BB_SP_LIVE_CHECK_TTL = 30 * 1e3;
/* LOCKED INPUT bbSportyLiveCheckEvent: owner order, do not change. */
async function bbSportyLiveCheckEvent(baseUrl, eventId, opts) {
var eventKey = String(eventId || "").trim();
if (!eventKey) throw new Error("Line feed event identity is missing; no detail request was sent");
var key = String(baseUrl || "") + "|" + eventKey;
var hit = _bbSpLiveCheckCache[key];
if (hit && bbYounger(hit.at, BB_SP_LIVE_CHECK_TTL) && hit.js) return hit.js; /* a copy from the future is old */
var running = _bbSpLiveCheckInflight[key];
if (running) return running;
var task = bbSportyJson(String(baseUrl || "") + "/sporty/event?id=" + encodeURIComponent(eventKey), opts).then(function(js) {
_bbSpLiveCheckCache[key] = { at: Date.now(), js: js };
return js;
});
_bbSpLiveCheckInflight[key] = task;
var _done = function() { if (_bbSpLiveCheckInflight[key] === task) delete _bbSpLiveCheckInflight[key]; };
task.then(_done, _done);
return task;
}
/* END LOCKED INPUT */
var BB_SLATE_PREFETCH_BATCH = 15, BB_SLATE_PREFETCH_MIN_GAP_MS = 55e3, BB_SLATE_PREFETCH_HORIZON_MS = 48 * 36e5, BB_SLATE_PREFETCH_DAILY_CAP = 300;
/* LOCKED INPUT bbSlatePrefetchBudget: owner order, do not change. */
let bbSlateUsed = { day: "", used: 0 };
function bbSlatePrefetchBudget(add) {
/* Design: the count is kept in the page too, so the limit holds when the phone's storage is full or damaged. */
var day = new Date().toISOString().slice(0, 10), k = "BB_SLATE_PREFETCH_BUDGET", o = {};
try {
o = JSON.parse(localStorage.getItem(k) || "{}") || {};
} catch (_b) {}
var used = Math.max(o.day === day ? Number(o.used) || 0 : 0, bbSlateUsed.day === day ? bbSlateUsed.used : 0) + (Number(add) || 0);
bbSlateUsed = { day: day, used: used };
try {
localStorage.setItem(k, JSON.stringify(bbSlateUsed));
} catch (_w) { if (o.day !== day) return 0; }
return BB_SLATE_PREFETCH_DAILY_CAP - used;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportySlateIds: owner order, do not change. */
function bbSportySlateIds(sel) {
var out = [], seen = {}, now = Date.now();
Array.prototype.forEach.call(sel && sel.options || [], function(o) {
if (!o || !o.value || !o.dataset) return;
var raw = String(o.dataset.cloudbetEventId || o.dataset.srMatchId || o.dataset.sportyEventId || ""), m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(raw);
if (!m || seen[m[1]]) return;
var ts0 = Number(o.dataset.eventTimestamp), ts = (ts0 > 1e11 ? ts0 : ts0 * 1e3) || Date.parse(o.dataset.eventDate || "");
if (Number.isFinite(ts) && (ts < now - 3e5 || ts - now > BB_SLATE_PREFETCH_HORIZON_MS)) return;
seen[m[1]] = 1;
out.push("sr:match:" + m[1]);
});
return out;
}
/* END LOCKED INPUT */
