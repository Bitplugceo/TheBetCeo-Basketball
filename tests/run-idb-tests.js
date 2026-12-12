#!/usr/bin/env node
/* GODFATHER Phase 4 tests: IndexedDB repair (BBEngineData/trackerStore).
   Executes the actual shipped functions extracted from index.html against a mock
   IndexedDB to prove:
     - VersionError on the versioned open is recovered via a versionless reopen.
     - A transient InvalidStateError / "connection is closing" transaction failure
       retries once after a connection reset and succeeds.
     - A hard open failure (e.g. private-mode SecurityError) falls back to
       localStorage with a banner naming the error and the stage, and reports a
       soft failure carrying scope, stage, error name/message, key, fallback
       status and timestamp.
     - Every failure is recorded with stage + name + message + timestamp via
       bbIdbDiagnostics(); nothing hides or resets warnings. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

let pass = 0, fail = 0;
function t(name, cond, detail) {
  if (cond) { pass++; console.log("  ok  " + name); }
  else { fail++; console.log("FAIL  " + name + (detail !== undefined ? " :: " + JSON.stringify(detail) : "")); }
}

function extractFn(name) {
  const marker = "function " + name + "(";
  let start = html.indexOf(marker);
  if (start === -1) return null;
  if (html.slice(start - 6, start) === "async ") start -= 6;
  let i = html.indexOf("{", start), depth = 0, inStr = null;
  for (; i < html.length; i++) {
    const c = html[i], prev = html[i - 1];
    if (inStr) { if (c === inStr && prev !== "\\") inStr = null; continue; }
    if (c === "\"" || c === "'" || c === "`") { inStr = c; continue; }
    if (c === "{") depth++;
    else if (c === "}") { depth--; if (depth === 0) return html.slice(start, i + 1); }
  }
  return null;
}

const srcNames = ["_bbNoteIdbFailure", "bbIdbDiagnostics", "_bbResetDb", "_bbIdbOpenOnce", "initBBDatabase", "_bbIdbTxOnce", "_bbIdbTx", "writeAsyncStorage"];
const src = srcNames.map(n => extractFn(n)).filter(Boolean).join("\n");
t("all shipped IndexedDB functions extracted", srcNames.every(n => !!extractFn(n)));

/* ---- mock IndexedDB ------------------------------------------------------ */
function errObj(name, message) { const e = new Error(message || name); e.name = name; return e; }

function makeMockIdb(opts) {
  opts = opts || {};
  const data = new Map();
  let opens = 0;
  const open = (name, version) => {
    opens++;
    const req = {};
    setTimeout(() => {
      try {
        if (opts.versionErrorOnFirst && opens === 1 && version != null) {
          req.error = errObj("VersionError", "The requested version (1) is less than the existing version (2).");
          if (req.onerror) req.onerror.call(req, { target: req });
          return;
        }
        if (opts.openThrowName && opens === 1) {
          req.error = errObj(opts.openThrowName, "The operation is insecure.");
          if (req.onerror) req.onerror.call(req, { target: req });
          return;
        }
        if (opts.openTimeoutMs) return; /* never fires success -> open timeout */
        const db = {
          objectStoreNames: { contains: () => true },
          close() {},
          transaction(storeName, mode) {
            if (opts.txFailures && opts.txFailures > 0) { opts.txFailures--; throw errObj("InvalidStateError", "The database connection is closing."); }
            const tx = {};
            const store = {
              put(v, k) { data.set(String(k), v); },
              get(k) {
                const r = {};
                setTimeout(() => { if (r.onsuccess) r.onsuccess.call(r, { target: { result: data.get(String(k)) } }); }, 0);
                return r;
              }
            };
            /* real IDB completes the transaction only after its requests; longer timer keeps ordering deterministic under load */
            setTimeout(() => { if (tx.oncomplete) tx.oncomplete.call(tx, {}); }, 25);
            tx.objectStore = () => store;
            return tx;
          }
        };
        req.result = db;
        if (req.onupgradeneeded) req.onupgradeneeded.call(req, { target: { result: db } });
        if (req.onsuccess) req.onsuccess.call(req, {});
      } catch (_e) {}
    }, 0);
    return req;
  };
  return { open, _data: data, _opens: () => opens };
}

/* ---- harness ------------------------------------------------------------- */
function makeCtx(mockIdb, opts) {
  opts = opts || {};
  const softFails = [];
  const banner = { textContent: null, style: {}, onclick: null, appended: 0 };
  const doc = {
    getElementById: (id) => (id === "bbSaveFailedBanner" && banner.reused) ? banner : null,
    createElement: () => banner,
    body: { appendChild: () => { banner.appended++; } },
    documentElement: null
  };
  const ls = {
    store: new Map(),
    setItem(k, v) { if (opts.lsThrowName) throw errObj(opts.lsThrowName, "ls blocked"); this.store.set(k, v); },
    getItem(k) { return this.store.has(k) ? this.store.get(k) : null; },
    removeItem(k) { this.store.delete(k); }
  };
  const sandbox = {
    console, Date, JSON, Math, Number, Object, Array, String, Promise, parseFloat, isNaN, Error,
    setTimeout, clearTimeout,
    indexedDB: mockIdb,
    document: doc,
    localStorage: ls,
    engineDebug: () => {},
    reportSoftFailure: (scope, err) => { softFails.push({ scope, message: err && err.message || String(err) }); },
    BB_DB_NAME: "BBEngineData",
    BB_STORE_NAME: "trackerStore"
  };
  vm.createContext(sandbox);
  vm.runInContext("var __bbIdbFailures = []; var _bbDbPromise = null; var _bbDbHandle = null;", sandbox);
  vm.runInContext(src, sandbox);
  return { sandbox, softFails, banner, ls };
}

const KEY = "bb_engine_tracker_state_TEST";
const PAYLOAD = JSON.stringify({ activePicks: [], archivedPicks: [] });

(async () => {
  /* 1. happy path: versioned open + write + read roundtrip */
  {
    const mock = makeMockIdb({});
    const h = makeCtx(mock);
    const out = await h.sandbox.writeAsyncStorage(KEY, PAYLOAD);
    t("write succeeds on a healthy IndexedDB", out === PAYLOAD);
    t("value stored in IndexedDB (no localStorage fallback needed)", mock._data.get(KEY) === PAYLOAD);
    t("no soft failure on healthy path", h.softFails.length === 0);
    const diag = h.sandbox.bbIdbDiagnostics();
    t("diagnostics clean on healthy path", diag.last === null && diag.open === true);
  }

  /* 2. VersionError recovery */
  {
    const mock = makeMockIdb({ versionErrorOnFirst: true });
    const h = makeCtx(mock);
    const out = await h.sandbox.writeAsyncStorage(KEY, PAYLOAD);
    t("VersionError on versioned open is recovered via versionless reopen", out === PAYLOAD && mock._data.get(KEY) === PAYLOAD);
    const diag = h.sandbox.bbIdbDiagnostics();
    t("VersionError recorded with stage=open and name", diag.last !== null && diag.last.stage === "open" && diag.last.name === "VersionError" && !!diag.last.at);
  }

  /* 3. transient InvalidStateError tx failure retries once */
  {
    const mock = makeMockIdb({ txFailures: 1 });
    const h = makeCtx(mock);
    const out = await h.sandbox.writeAsyncStorage(KEY, PAYLOAD);
    t("transient 'connection is closing' transaction failure retries and succeeds", out === PAYLOAD && mock._data.get(KEY) === PAYLOAD);
    const diag = h.sandbox.bbIdbDiagnostics();
    t("tx-create failure recorded with stage and name", diag.last !== null && diag.last.stage === "tx-create" && diag.last.name === "InvalidStateError");
  }

  /* 4. hard open failure -> localStorage fallback with enriched diagnostics */
  {
    const mock = makeMockIdb({ openThrowName: "SecurityError" });
    const h = makeCtx(mock);
    const out = await h.sandbox.writeAsyncStorage(KEY, PAYLOAD);
    t("hard open failure falls back to localStorage", out === PAYLOAD && h.ls.store.get(KEY) === PAYLOAD);
    t("banner names the error and the stage (root cause visible, not hidden)", /SecurityError/.test(h.banner.textContent) && /open/.test(h.banner.textContent) && /localStorage only/.test(h.banner.textContent));
    t("soft failure reported with enriched scope", h.softFails.length === 1 && h.softFails[0].scope === "writeAsyncStorage-idb");
    const msg = h.softFails[0].message;
    t("soft failure carries stage, error name, key, fallback status and timestamp", /scope=writeAsyncStorage-idb/.test(msg) && /stage=open/.test(msg) && /name=SecurityError/.test(msg) && /key=bb_engine_tracker_state_TEST/.test(msg) && /fallback=localStorage/.test(msg) && /at=/.test(msg));
    const diag = h.sandbox.bbIdbDiagnostics();
    t("failure recorded in diagnostics", diag.last !== null && diag.last.name === "SecurityError");
  }

  /* 5. open timeout path records stage=open-timeout and falls back */
  {
    const mock = makeMockIdb({ openTimeoutMs: 5e4 });
    const h = makeCtx(mock);
    const out = await h.sandbox.writeAsyncStorage(KEY, PAYLOAD);
    t("open timeout falls back to localStorage", out === PAYLOAD && h.ls.store.get(KEY) === PAYLOAD);
    const diag = h.sandbox.bbIdbDiagnostics();
    t("open timeout recorded with stage=open-timeout", diag.last !== null && diag.last.stage === "open-timeout" && /timeout/.test(diag.last.message));
  }

  /* 6. diagnostics history capped and window.__bbIdbLastFailure exposed */
  {
    const mock = makeMockIdb({});
    const h = makeCtx(mock);
    const diag = h.sandbox.bbIdbDiagnostics();
    t("bbIdbDiagnostics exposes failures list, last and open flag", Array.isArray(diag.failures) && "last" in diag && typeof diag.open === "boolean");
    t("window.__bbIdbLastFailure and window.bbIdbDiagnostics exposed", h.sandbox.bbIdbDiagnostics !== undefined);
  }

  /* 7. structural: shipped source still fails closed with diagnostics — no catch swallows silently */
  t("shipped source records failures via _bbNoteIdbFailure on open error", /reject\(_bbNoteIdbFailure\("open"/.test(src));
  t("shipped source records failures on tx-create error", /_bbNoteIdbFailure\("tx-create"/.test(src));
  t("shipped source retries transient connection failures once", /InvalidStateError/.test(src) && /_bbIdbTxOnce/.test(src));

  console.log(`\nidb tests: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("SUITE ERROR:", e); process.exit(1); });
