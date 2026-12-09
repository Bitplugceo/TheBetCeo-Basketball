const SB_BASE = "https://www.sportybet.com/api/ng/factsCenter/";
const LIST_PATH = "pcUpcomingEvents?sportId=sr%3Asport%3A2&marketId=219&pageSize=100&pageNum=1";
const EVENT_PATH = (id) => "event?eventId=" + encodeURIComponent(id) + "&productId=3";
const BACKOFF_MINUTES = [15, 30, 60, 120, 240];
const HISTORY_CAP = 300;
const EVENT_ID_RE = /sr:match:\d+/g;

const DEFAULT_STATE = {
  startedAt: 0,
  ticks: 0,
  fetches: 0,
  listOk: 0,
  listRl: 0,
  eventOk: 0,
  eventRl: 0,
  httpErr: 0,
  fetchErr: 0,
  firstFetchAt: 0,
  firstOkAt: 0,
  firstRlAt: 0,
  lastRlAt: 0,
  firstEventRlAt: 0,
  lastEventRlAt: 0,
  okStreak: 0,
  bestOkStreak: 0,
  backoffUntil: 0,
  backoffLevel: 0,
  lastEvent: null,
  history: []
};

function jsonPayload(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" }
  });
}

function errPayload(err, phase) {
  return jsonPayload({
    probeError: true,
    phase: phase,
    name: err && err.name || "Error",
    message: String(err && err.message || err).slice(0, 500),
    stack: String(err && err.stack || "").slice(0, 1200)
  });
}

export class ProbeState {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.s = Object.assign({}, DEFAULT_STATE);
    this.s.history = [];
    this.storageError = null;
    this.ready = state.storage.get("s").then((stored) => {
      if (stored && typeof stored === "object") {
        this.s = Object.assign({}, DEFAULT_STATE, stored);
        if (!Array.isArray(this.s.history)) this.s.history = [];
      }
    }).catch((e) => {
      this.storageError = String(e && e.message || e).slice(0, 300);
    });
  }

  fetch(request) {
    return this.handle(request);
  }

  async persist() {
    if (this.storageError) return;
    await this.state.storage.put("s", this.s);
  }

  async handle(request) {
    try {
      const url = new URL(request.url);
      if (url.pathname === "/tick") {
        await this.ready;
        const entries = await this.runTick();
        await this.persist();
        return jsonPayload({ ok: true, entries });
      }
      if (url.pathname === "/status") {
        await this.ready;
        const alarmMs = Number(this.env && this.env.PROBE_ALARM_MS) || 0;
        if (alarmMs) {
          const current = await this.state.storage.getAlarm();
          if (current == null) await this.state.storage.setAlarm(Date.now() + 1000);
        }
        const payload = this.statusPayload();
        if (this.storageError) payload.storageError = this.storageError;
        if (alarmMs) payload.alarm = { armed: true, intervalSec: Math.round(alarmMs / 1000) };
        return jsonPayload(payload);
      }
      return new Response("not found\n", { status: 404 });
    } catch (e) {
      return errPayload(e, "do_handle");
    }
  }

  pushHistory(entry) {
    entry.at = Date.now();
    this.s.history.push(entry);
    if (this.s.history.length > HISTORY_CAP) this.s.history.splice(0, this.s.history.length - HISTORY_CAP);
    this.s.lastEvent = entry.kind + ":" + entry.event;
  }

  async runTick() {
    const perTick = Math.max(1, Number(this.env && this.env.PROBE_PER_TICK) || 1);
    const entries = [];
    for (let i = 0; i < perTick; i++) {
      if (this.s.backoffUntil > Date.now()) break;
      if (i > 0) await new Promise((resolve) => setTimeout(resolve, Math.round(60000 / perTick)));
      const cycleEntries = await this.runCycle();
      entries.push(...cycleEntries);
    }
    this.s.ticks++;
    return entries;
  }

  async alarm() {
    try {
      await this.ready;
      await this.runTick();
      await this.persist();
    } catch (e) {
      console.error("probe alarm failed:", String(e && e.message || e));
    }
    const interval = Math.max(5000, Number(this.env && this.env.PROBE_ALARM_MS) || 0);
    if (interval) {
      try {
        await this.state.storage.setAlarm(Date.now() + interval);
      } catch (e) {
        console.error("probe rearm failed:", String(e && e.message || e));
      }
    }
  }

  async runCycle() {
    const now = Date.now();
    if (!this.s.startedAt) this.s.startedAt = now;

    if (now < this.s.backoffUntil) {
      const entry = { kind: "skip", event: "backoff_skip", remainingMin: Math.ceil((this.s.backoffUntil - now) / 60000) };
      this.pushHistory(entry);
      return [entry];
    }

    const entries = [];
    const listEntry = await this.fetchOne("list", SB_BASE + LIST_PATH);
    entries.push(listEntry);

    let eventIds = Array.isArray(listEntry.eventIdsSample) ? listEntry.eventIdsSample : [];
    const eventsWanted = Math.max(0, Number(this.env && this.env.PROBE_EVENTS_PER_TICK) || 0);
    if (eventsWanted > 0 && eventIds.length > 0 && this.s.backoffUntil <= Date.now()) {
      for (let i = 0; i < Math.min(eventsWanted, eventIds.length); i++) {
        if (this.s.backoffUntil > Date.now()) break;
        await new Promise((resolve) => setTimeout(resolve, 2000));
        entries.push(await this.fetchOne("event", SB_BASE + EVENT_PATH(eventIds[i])));
      }
    }
    for (const entry of entries) this.pushHistory(entry);
    return entries;
  }

  async fetchOne(kind, url) {
    const now = Date.now();
    this.s.fetches++;
    if (!this.s.firstFetchAt) this.s.firstFetchAt = now;

    const entry = { kind: kind, event: "fetch" };
    const t0 = Date.now();
    try {
      const res = await fetch(url, {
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

      if (kind === "list") {
        const seen = new Set();
        const ids = [];
        for (const m of text.match(EVENT_ID_RE) || []) {
          if (!seen.has(m)) {
            seen.add(m);
            ids.push(m);
          }
          if (ids.length >= 20) break;
        }
        entry.eventIdsSample = ids;
      }

      const rateLimited = res.status === 429 || biz === 19411 || /rate limit exceeded/i.test(text.slice(0, 300));
      if (rateLimited) {
        entry.event = "19411";
        if (kind === "event") {
          this.s.eventRl++;
          if (!this.s.firstEventRlAt) this.s.firstEventRlAt = now;
          this.s.lastEventRlAt = now;
        } else {
          this.s.listRl++;
        }
        if (!this.s.firstRlAt) this.s.firstRlAt = now;
        this.s.lastRlAt = now;
        this.s.okStreak = 0;
        const level = Math.min(this.s.backoffLevel, BACKOFF_MINUTES.length - 1);
        const minutes = BACKOFF_MINUTES[level];
        this.s.backoffUntil = now + minutes * 60000;
        this.s.backoffLevel++;
        entry.backoffMin = minutes;
      } else if (res.status >= 200 && res.status < 300 && biz === 10000) {
        entry.event = "ok";
        if (kind === "event") {
          this.s.eventOk++;
        } else {
          this.s.listOk++;
        }
        if (!this.s.firstOkAt) this.s.firstOkAt = now;
        this.s.okStreak++;
        if (this.s.okStreak > this.s.bestOkStreak) this.s.bestOkStreak = this.s.okStreak;
        this.s.backoffLevel = 0;
        this.s.backoffUntil = 0;
      } else {
        entry.event = "http_error";
        this.s.httpErr++;
        this.s.okStreak = 0;
      }
    } catch (e) {
      entry.event = "fetch_error";
      entry.error = String((e && e.message) || e).slice(0, 200);
      entry.durationMs = Date.now() - t0;
      this.s.fetchErr++;
      this.s.okStreak = 0;
    }
    return entry;
  }

  statusPayload() {
    const s = this.s;
    const now = Date.now();
    return {
      worker: (this.env && this.env.PROBE_LABEL) || "thebetceo-sporty-probe",
      statusOk: true,
      now,
      startedAt: s.startedAt || null,
      uptimeMin: s.startedAt ? Math.round((now - s.startedAt) / 60000) : 0,
      ticks: s.ticks,
      fetches: s.fetches,
      listOk: s.listOk,
      listRl: s.listRl,
      eventOk: s.eventOk,
      eventRl: s.eventRl,
      httpErr: s.httpErr,
      fetchErr: s.fetchErr,
      okStreak: s.okStreak,
      bestOkStreak: s.bestOkStreak,
      firstFetchAt: s.firstFetchAt || null,
      firstOkAt: s.firstOkAt || null,
      firstRlAt: s.firstRlAt || null,
      lastRlAt: s.lastRlAt || null,
      firstEventRlAt: s.firstEventRlAt || null,
      lastEventRlAt: s.lastEventRlAt || null,
      minutesToFirst19411: s.firstFetchAt && s.firstRlAt ? Math.round((s.firstRlAt - s.firstFetchAt) / 60000) : null,
      minutesToFirstEvent19411: s.firstFetchAt && s.firstEventRlAt ? Math.round((s.firstEventRlAt - s.firstFetchAt) / 60000) : null,
      backoff: {
        active: now < s.backoffUntil,
        until: s.backoffUntil || null,
        remainingMin: s.backoffUntil ? Math.max(0, Math.ceil((s.backoffUntil - now) / 60000)) : 0,
        level: s.backoffLevel
      },
      lastEvent: s.lastEvent,
      history: (s.history || []).slice(-60)
    };
  }
}

export default {
  async scheduled(controller, env, ctx) {
    try {
      const id = env.PROBE.idFromName("singleton");
      const stub = env.PROBE.get(id);
      ctx.waitUntil(stub.fetch("https://probe.internal/tick").then(() => undefined).catch((e) => {
        console.error("probe tick failed:", String(e && e.message || e));
      }));
    } catch (e) {
      console.error("probe scheduled failed:", String(e && e.message || e));
    }
  },
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      if (url.pathname === "/probe/status") {
        const id = env.PROBE.idFromName("singleton");
        const res = await env.PROBE.get(id).fetch("https://probe.internal/status");
        const body = await res.text();
        return new Response(body, {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" }
        });
      }
      return new Response("not found\n", { status: 404 });
    } catch (e) {
      return errPayload(e, "worker_fetch");
    }
  }
}
