/* PART of index.html. Inside installBBAutonomousLearner, piece 4 of 26. */
/* Design: a phone closes the connection to its storage now and then (often after the app was in the background). It is opened again at once, and what was saved or deleted in between is done then;
   before, nothing of the learner reached this storage until the next start. */
const bbALLost = new Set(), bbALGone = new Set((function () { try { const a = JSON.parse(localStorage.getItem("BB_AL_GONE_V1") || "[]"); return Array.isArray(a) ? a.map(String) : []; } catch (_e) { return []; } })()); let bbALReopenTimer = null;
function bbALGoneSave() { try { if (bbALGone.size) localStorage.setItem("BB_AL_GONE_V1", JSON.stringify(Array.from(bbALGone))); else localStorage.removeItem("BB_AL_GONE_V1"); } catch (_e) {} }
function bbALDropped(db, wait) { if (db && bbALDB !== db) return; bbALDB = null; g_bbAL.dbStatus = "closed"; if (bbALReopenTimer == null) bbALReopenTimer = setTimeout(function () { bbALReopenTimer = null; bbALReopen(); }, wait || 700); }
function bbALReopen() {
  if (bbALDB || !window.indexedDB) return;
  let req; try { req = indexedDB.open(BB_AL_DB_NAME, BB_AL_DB_VERSION); } catch (_e) { bbALDropped(null, 30000); return; }
  req.onupgradeneeded = function (ev) { bbALStores(ev.target.result); };
  req.onerror = req.onblocked = function () { bbALDropped(null, 30000); };
  req.onsuccess = function () {
    const db = req.result, torn = !db.objectStoreNames.contains("batches") || !db.objectStoreNames.contains("meta"); if (bbALDB || torn) { try { db.close(); } catch (_e) {} if (!bbALDB) { BB_AL_DB_VERSION = Number(db.version || 1) + 1; g_bbAL.fallbackWarning = "The learner's store on this phone has no list of predictions; it is being made anew."; bbALDropped(null, 1000); } return; }
    bbALDB = db; db.onclose = function () { bbALDropped(db); }; db.onversionchange = function () { try { db.close(); } catch (_e) {} bbALDropped(db, 5000); };
    g_bbAL.dbStatus = "IndexedDB persistent"; const gone = Array.from(bbALGone);
    if (gone.length) try { const t = db.transaction(["batches"], "readwrite"), s = t.objectStore("batches"); gone.forEach(function (id) { s.delete(id); }); t.oncomplete = function () { gone.forEach(function (id) { bbALGone.delete(id); }); bbALGoneSave(); }; t.onerror = t.onabort = function () { if (bbALDB === db) { try { db.close(); } catch (_e) {} bbALDropped(db, 30000); } }; } catch (_e) { gone.forEach(function (id) { bbALGone.add(id); }); bbALDropped(db); return; }
    const lost = new Set(bbALLost); bbALLost.clear(); g_bbAL.batches.forEach(function (b) { if (b && lost.has(b.id)) bbALPutBatch(b); }); bbALSaveMeta();
  };
}
