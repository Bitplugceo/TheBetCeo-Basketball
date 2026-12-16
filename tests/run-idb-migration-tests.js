#!/usr/bin/env node
/* GODFATHER IndexedDB schema-migration tests.
   Simulates a device whose IndexedDB persists across page reloads (databases keep
   their version, stores and data between contexts), then executes the ACTUAL
   shipped production write/read path (writeAsyncStorage/readAsyncStorage/
   initBBDatabase/_bbIdbTx) from index.html against it. Proves:
     - The production failure mode (an empty v1 database with no trackerStore,
       exactly what the old versionless retirement open created) is repaired by a
       safe in-place schema migration: store created, version upgraded, no data lost.
     - Pre-existing stores and their records survive the migration untouched.
     - Tracker records persist and read back after a simulated page reload.
     - VersionError on a newer existing database recovers without data loss.
     - VersionError + missing store migrates in one flow.
     - The shipped diagnostics prober (idbOpenKnown) never creates databases.
     - The retirement script's open can no longer create a schema-less database. */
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

const fnNames = ["_bbNoteIdbFailure", "bbIdbDiagnostics", "_bbResetDb", "_bbIdbOpenOnce", "initBBDatabase", "_bbIdbTxOnce", "_bbIdbTx", "writeAsyncStorage", "readAsyncStorage", "idbOpenKnown"];
const src = fnNames.map(n => extractFn(n)).filter(Boolean).join("\n");
t("all shipped IndexedDB functions extracted", fnNames.every(n => !!extractFn(n)));

function errObj(name, message) { const e = new Error(message || name); e.name = name; return e; }

/* A device whose databases survive between contexts (like a real phone). */
function makeDeviceIdb() {
  const databases = new Map();
  const makeHandle = (db) => ({
    version: db.version,
    objectStoreNames: { contains: (n) => db.stores.has(n) },
    close() {},
    createObjectStore(n) { db.stores.set(String(n), new Map()); return {}; },
    deleteObjectStore(n) { db.stores.delete(String(n)); },
    transaction(storeName, mode) {
      if (!db.stores.has(storeName)) throw errObj("NotFoundError", "One of the specified object stores was not found: " + storeName);
      const store = db.stores.get(storeName);
      const tx = {};
      const obj = {
        put(v, k) { store.set(String(k), v); },
        get(k) {
          const r = {};
          setTimeout(() => {
            r.result = store.has(String(k)) ? store.get(String(k)) : undefined;
            if (r.onsuccess) r.onsuccess.call(r, { target: r });
          }, 0);
          return r;
        }
      };
      /* real IDB fires transaction complete only after every request completes;
         a longer timer keeps that ordering deterministic even under CPU load */
      setTimeout(() => { if (tx.oncomplete) tx.oncomplete.call(tx, {}); }, 25);
      tx.objectStore = () => obj;
      return tx;
    }
  });
  const open = (name, version) => {
    const req = {};
    setTimeout(() => {
      let db = databases.get(name);
      const creating = !db;
      if (creating) { db = { version: 1, stores: new Map() }; databases.set(name, db); }
      let needsUpgrade = false;
      if (version != null) {
        if (version < db.version) {
          req.error = errObj("VersionError", "The requested version (" + version + ") is less than the existing version (" + db.version + ").");
          if (req.onerror) req.onerror.call(req, { target: req });
          return;
        }
        if (version > db.version) needsUpgrade = true;
      } else if (creating) needsUpgrade = true;
      if (needsUpgrade) {
        const targetVersion = version != null ? version : 1;
        db.version = targetVersion;
        const upgradeTx = {
          aborted: false,
          abort() { this.aborted = true; },
          createObjectStore(n) { db.stores.set(n, new Map()); return {}; }
        };
        req.result = makeHandle(db);
        if (req.onupgradeneeded) req.onupgradeneeded({ target: { result: req.result, transaction: upgradeTx } });
        if (upgradeTx.aborted) {
          if (creating) databases.delete(name);
          req.error = errObj("AbortError", "The upgrade transaction was aborted.");
          if (req.onerror) req.onerror.call(req, { target: req });
          return;
        }
        if (req.onsuccess) req.onsuccess.call(req, { target: req });
        return;
      }
      req.result = makeHandle(db);
      if (req.onsuccess) req.onsuccess.call(req, { target: req });
    }, 0);
    return req;
  };
  return { open, _databases: databases };
}

function makeCtx(device, opts) {
  opts = opts || {};
  const sandbox = {
    console, Date, JSON, Math, Number, Object, Array, String, Promise, Boolean, Error, parseFloat, isNaN,
    setTimeout, clearTimeout,
    indexedDB: { open: device.open },
    localStorage: {
      store: new Map(),
      setItem(k, v) { this.store.set(k, v); },
      getItem(k) { return this.store.has(k) ? this.store.get(k) : null; },
      removeItem(k) { this.store.delete(k); }
    },
    engineDebug: () => {},
    reportSoftFailure: () => {},
    BB_DB_NAME: "BBEngineData",
    BB_STORE_NAME: "trackerStore"
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext("var __bbIdbFailures = []; var _bbDbPromise = null; var _bbDbHandle = null;", sandbox);
  vm.runInContext(src, sandbox);
  return sandbox;
}

const KEY = "bb_engine_tracker_state_TEST";
const PAYLOAD = JSON.stringify({ activePicks: [{ id: "p1" }], archivedPicks: [] });

(async () => {
  /* 1. the exact production failure: empty v1 DB with NO trackerStore
        (created by the old versionless retirement open) -> in-place migration */
  {
    const device = makeDeviceIdb();
    device._databases.set("BBEngineData", { version: 1, stores: new Map() });
    const ctx = makeCtx(device);
    const out = await ctx.writeAsyncStorage(KEY, PAYLOAD);
    t("write succeeds against the previously broken empty v1 database (migration path)", out === PAYLOAD);
    const db = device._databases.get("BBEngineData");
    t("migration upgraded the database version and created the store in place", db.version === 2 && db.stores.has("trackerStore"));
    const back = await ctx.readAsyncStorage(KEY);
    t("tracker record reads back after the migration", back === PAYLOAD);
    const diag = ctx.bbIdbDiagnostics();
    t("no open-timeout or tx-create NotFoundError on the migrated path", !diag.failures.some(f => /tx-create|open-timeout/.test(f.stage)));
  }

  /* 2. pre-existing store + data survive the migration untouched */
  {
    const device = makeDeviceIdb();
    const legacy = new Map([["legacy_key_1", { v: 1 }], ["legacy_key_2", "hello"]]);
    device._databases.set("BBEngineData", { version: 1, stores: new Map([["legacyStore", legacy]]) });
    const ctx = makeCtx(device);
    await ctx.writeAsyncStorage(KEY, PAYLOAD);
    const db = device._databases.get("BBEngineData");
    t("migration added trackerStore alongside the legacy store", db.stores.has("trackerStore") && db.stores.has("legacyStore"));
    t("legacy store records survive the migration untouched", db.stores.get("legacyStore").get("legacy_key_1").v === 1 && db.stores.get("legacyStore").get("legacy_key_2") === "hello");
    t("tracker record coexists with legacy data in the same database", (await ctx.readAsyncStorage(KEY)) === PAYLOAD);
  }

  /* 3. simulated page reload: persistence and read-back on the same device */
  {
    const device = makeDeviceIdb();
    device._databases.set("BBEngineData", { version: 1, stores: new Map() });
    const ctx1 = makeCtx(device);
    await ctx1.writeAsyncStorage(KEY, PAYLOAD);
    const ctx2 = makeCtx(device); /* fresh module state, same device storage */
    const back = await ctx2.readAsyncStorage(KEY);
    t("after a simulated page reload the tracker record is still there", back === PAYLOAD);
    t("reloaded context opens the migrated database without re-migrating", device._databases.get("BBEngineData").version === 2);
    const out2 = await ctx2.writeAsyncStorage(KEY + "_2", PAYLOAD);
    t("reloaded context can write again (no NotFoundError)", out2 === PAYLOAD);
  }

  /* 4. VersionError: existing newer database with valid store recovers losslessly */
  {
    const device = makeDeviceIdb();
    const tracker = new Map([["bb_engine_tracker_state_OLD", "old-payload"]]);
    device._databases.set("BBEngineData", { version: 3, stores: new Map([["trackerStore", tracker]]) });
    const ctx = makeCtx(device);
    const out = await ctx.writeAsyncStorage(KEY, PAYLOAD);
    t("VersionError on the versioned open recovers via versionless open", out === PAYLOAD);
    const db = device._databases.get("BBEngineData");
    t("existing records in the newer database survive untouched", db.stores.get("trackerStore").get("bb_engine_tracker_state_OLD") === "old-payload");
    t("database version was not changed by the recovery", db.version === 3);
  }

  /* 5. VersionError + missing store migrates in one flow */
  {
    const device = makeDeviceIdb();
    const legacy = new Map([["keep_me", 42]]);
    device._databases.set("BBEngineData", { version: 4, stores: new Map([["otherStore", legacy]]) });
    const ctx = makeCtx(device);
    const out = await ctx.writeAsyncStorage(KEY, PAYLOAD);
    t("VersionError + missing store: write succeeds after in-place migration", out === PAYLOAD);
    const db = device._databases.get("BBEngineData");
    t("migration created the store and preserved the other store's data", db.stores.has("trackerStore") && db.stores.get("otherStore").get("keep_me") === 42);
  }

  /* 6. the shipped diagnostics prober never creates databases */
  {
    const device = makeDeviceIdb();
    const ctx = makeCtx(device);
    const probed = await ctx.idbOpenKnown("TotallyUnknownDB");
    t("idbOpenKnown resolves null for an unknown database", probed === null);
    t("idbOpenKnown did NOT create the database", !device._databases.has("TotallyUnknownDB"));
  }

  /* 7. structural: the retired Step 4 purge (BB-PURGE-RETIRED-V2) never opens, creates or deletes a database */
  const retS = html.indexOf("(function bbStep4RetirePurge()"), retE = html.indexOf("</script>", retS);
  const retireChunk = retS > -1 && retE > retS ? html.slice(retS, retE) : "";
  t("retired Step 4 purge block found", retireChunk.length > 0);
  t("retired Step 4 purge never opens, creates or deletes an IndexedDB database and never removes saved picks", !/indexedDB\.(open|deleteDatabase)/.test(retireChunk) && !/removeItem/.test(retireChunk));
  const proberSrc = extractFn("idbOpenKnown");
  t("prober aborts creation in onupgradeneeded instead of leaving an empty DB", /transaction\.abort\(\)/.test(proberSrc || ""));

  console.log(`\nidb-migration tests: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("SUITE ERROR:", e); process.exit(1); });
