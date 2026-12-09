const SB_BASE = "https://www.sportybet.com/api/ng/factsCenter/";
const LIST_PATH = "pcUpcomingEvents?sportId=sr%3Asport%3A2&marketId=219&pageSize=100&pageNum=1";
const BACKOFF_MINUTES = [15, 30, 60, 120, 240];
const HISTORY_CAP = 300;

const state = {
  startedAt: 0,
  ticks: 0,
  fetches: 0,
  ok: 0,
  rl19411: 0,
  httpErr: 0,
  fetchErr: 0,
  firstFetchAt: 0,
  firstOkAt: 0,
  firstRlAt: 0,
  lastRlAt: 0,
  okStreak: 0,
  bestOkStreak: 0,
  backoffUntil: 0,
  backoffLevel: 0,
  lastEvent: null,
  history: []
};

function pushHistory(entry) {
  entry.at = Date.now();
  state.history.push(entry);
  if (state.history.length > HISTORY_CAP) state.history.splice(0, state.history.length - HISTORY_CAP);
  state.lastEvent = entry.event;
}

async function probeTick(env) {
  const now = Date.now();
  state.ticks++;
  if (!state.startedAt) state.startedAt = now;

  if (now < state.backoffUntil) {
    pushHistory({ event: "backoff_skip", remainingMin: Math.ceil((state.backoffUntil - now) / 60000) });
    return;
  }

  const everyTicks = Math.max(1, Number(env && env.PROBE_EVERY_TICKS) || 1);
  if (everyTicks > 1 && state.ticks % everyTicks !== 0) {
    pushHistory({ event: "gap_skip" });
    return;
  }

  state.fetches++;
  if (!state.firstFetchAt) state.firstFetchAt = now;

  const entry = { event: "fetch" };
  const t0 = Date.now();
  try {
    const res = await fetch(SB_BASE + LIST_PATH, {
      headers: {
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.3 Mobile/15E148 Safari/604.1",
        "Accept": "application/json, text/plain, */*"
      },
      cf: { cacheTtl: 0, cacheEverything: false }
    });
    const text = await res.text();
    entry.httpStatus = res.status;
    entry.durationMs = Date.now() - t0;
    entry.dataLen = text.length;

    let biz = null;
    try {
      const j = JSON.parse(text);
      biz = j && j.bizCode != null ? Number(j.bizCode) : null;
      entry.bizCode = biz;
    } catch (_e) {
      entry.parseError = true;
    }

    if (res.status === 429 || biz === 19411 || /rate limit exceeded/i.test(text.slice(0, 300))) {
      entry.event = "19411";
      state.rl19411++;
      if (!state.firstRlAt) state.firstRlAt = now;
      state.lastRlAt = now;
      state.okStreak = 0;
      const level = Math.min(state.backoffLevel, BACKOFF_MINUTES.length - 1);
      const minutes = BACKOFF_MINUTES[level];
      state.backoffUntil = now + minutes * 60000;
      state.backoffLevel++;
      entry.backoffMin = minutes;
    } else if (res.status >= 200 && res.status < 300 && biz === 10000) {
      entry.event = "ok";
      state.ok++;
      if (!state.firstOkAt) state.firstOkAt = now;
      state.okStreak++;
      if (state.okStreak > state.bestOkStreak) state.bestOkStreak = state.okStreak;
      state.backoffLevel = 0;
      state.backoffUntil = 0;
    } else {
      entry.event = "http_error";
      state.httpErr++;
      state.okStreak = 0;
    }
  } catch (e) {
    entry.event = "fetch_error";
    entry.error = String((e && e.message) || e).slice(0, 200);
    entry.durationMs = Date.now() - t0;
    state.fetchErr++;
    state.okStreak = 0;
  }
  pushHistory(entry);
}

function statusPayload() {
  const now = Date.now();
  return {
    ok: true,
    worker: "thebetceo-sporty-probe",
    now,
    startedAt: state.startedAt || null,
    uptimeMin: state.startedAt ? Math.round((now - state.startedAt) / 60000) : 0,
    ticks: state.ticks,
    fetches: state.fetches,
    ok: state.ok,
    rl19411: state.rl19411,
    httpErr: state.httpErr,
    fetchErr: state.fetchErr,
    okStreak: state.okStreak,
    bestOkStreak: state.bestOkStreak,
    firstFetchAt: state.firstFetchAt || null,
    firstOkAt: state.firstOkAt || null,
    firstRlAt: state.firstRlAt || null,
    lastRlAt: state.lastRlAt || null,
    minutesToFirst19411: state.firstFetchAt && state.firstRlAt ? Math.round((state.firstRlAt - state.firstFetchAt) / 60000) : null,
    fetchesToFirst19411: state.firstRlAt ? state.fetches : null,
    backoff: {
      active: now < state.backoffUntil,
      until: state.backoffUntil || null,
      remainingMin: state.backoffUntil ? Math.max(0, Math.ceil((state.backoffUntil - now) / 60000)) : 0,
      level: state.backoffLevel
    },
    lastEvent: state.lastEvent,
    history: state.history.slice(-60)
  };
}

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(probeTick(env));
  },
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/probe/status") {
      return new Response(JSON.stringify(statusPayload()), {
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" }
      });
    }
    return new Response("not found\n", { status: 404 });
  }
};
