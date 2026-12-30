/* PART of new-worker.js. */
__name(writeTrackerState, "writeTrackerState");
var TK3_RMW_ATTEMPTS = 5;
var TK3_CONFLICT = { tk3Conflict: true };
var TK3_MAX_BODY = 150 * 1024;
var TK3_MAX_PICKS = 30;
var TK3_MAX_DAYS_PER_POST = 2;
var TK3_MAX_IDS_PER_GET = 40;
var TK3_LEGACY_GET_ENABLED = true;
var TK3_JSON_HEADERS = { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS };
function tk3Text(body, status = 200) {
  return new Response(body, { status, headers: TK3_JSON_HEADERS });
}
__name(tk3Text, "tk3Text");
function tk3Err(status, error, extra = {}) {
  return tk3Text(JSON.stringify({ ok: false, v: 3, error, ...extra }), status);
}
__name(tk3Err, "tk3Err");
async function tk3HasV2(env, userKey) {
  const s = await r2KvAdapter(env.BRAIN_BUCKET, "kv/").get(getTrackerStateKey(userKey), { type: "stream" });
  if (!s)
    return false;
  try {
    await s.cancel();
  } catch (_) {
  }
  return true;
}
__name(tk3HasV2, "tk3HasV2");
function tk3IdList(raw, re, max) {
  const ids = [...new Set(String(raw || "").split(",").map((s) => s.trim()).filter(Boolean))];
  if (!ids.length || ids.length > max || !ids.every((id) => re.test(id)))
    return null;
  return ids;
}
__name(tk3IdList, "tk3IdList");
function tk3Whole(text, list) { try { const v = JSON.parse(text); return v && typeof v === "object" && Array.isArray(v) === list; } catch (_e) { return false; } }
async function tk3HandleGet(env, userKey, sub, url) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  if (sub === "manifest") {
    const m = await r2Store.get(tk3Key(userKey, "m"));
    if (m != null)
      return tk3Whole(m, false) ? tk3Text(m) : tk3Err(503, "manifest_unreadable", { retryable: true });
    if (await tk3HasV2(env, userKey))
      return tk3Text('{"v":3,"notMigrated":true}');
    return tk3Text(JSON.stringify(tk3EmptyManifest()));
  }
  if (sub === "chunks" || sub === "snaps") {
    const isChunk = sub === "chunks";
    const ids = tk3IdList(url.searchParams.get(isChunk ? "ids" : "days"), isChunk ? TK3_CHUNK_ID_RE : TK3_DAY_RE, TK3_MAX_IDS_PER_GET);
    if (!ids)
      return tk3Err(400, "bad_ids");
    const texts = await Promise.all(ids.map((id) => r2Store.get(tk3Key(userKey, (isChunk ? "c:" : "s:") + id))));
    const broken = ids.filter((id, i) => texts[i] != null && !tk3Whole(texts[i], isChunk));
    if (broken.length)
      return tk3Err(503, "unreadable", { ids: broken, retryable: true });
    if (texts.some((t) => t == null)) {
      const m = await r2Store.get(tk3Key(userKey, "m"));
      if (m != null && !tk3Whole(m, false)) return tk3Err(503, "manifest_unreadable", { retryable: true });
      const known = m == null ? {} : JSON.parse(m)[isChunk ? "chunks" : "snaps"] || {}, gone = ids.filter((id, i) => texts[i] == null && known[id] && Number(known[id].n) > 0);
      if (gone.length) return tk3Err(503, "unreadable", { ids: gone, retryable: true });
    }
    const parts = ids.map((id, i) => JSON.stringify(id) + ":" + (texts[i] || (isChunk ? "[]" : "{}")));
    return tk3Text('{"ok":true,"v":3,"' + sub + '":{' + parts.join(",") + "}}");
  }
  return tk3Err(404, "unknown_endpoint");
}
__name(tk3HandleGet, "tk3HandleGet");
async function tk3HandleDelta(request, env, userKey) {
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > TK3_MAX_BODY)
    return tk3Err(413, "delta_too_large", { maxBytes: TK3_MAX_BODY });
  const text = await request.text();
  if (new TextEncoder().encode(text).length > TK3_MAX_BODY)
    return tk3Err(413, "delta_too_large", { maxBytes: TK3_MAX_BODY });
  let body;
  try {
    body = JSON.parse(text);
  } catch {
      return tk3Err(400, "invalid_json");
    }
    if (!body || typeof body !== "object" || Array.isArray(body))
      return tk3Err(400, "bad_body");
    const badList = (v, ok) => v != null && !(Array.isArray(v) && v.every((x) => x && typeof x === "object" && !Array.isArray(x) && ok(x)));
    if (badList(body.picks, () => true) || badList(body.deletes, (d) => (typeof d.key === "string" || typeof d.key === "number") && String(d.key).trim() !== "" && (d.day == null || d.day === "" || TK3_DAY_RE.test(String(d.day)))))
      return tk3Err(400, "bad_body");
    const picks = Array.isArray(body?.picks) ? body.picks.filter((p) => p && typeof p === "object") : [];
  const deletes = Array.isArray(body?.deletes) ? body.deletes.filter((d) => d && d.key) : [];
  if (picks.length > TK3_MAX_PICKS)
    return tk3Err(413, "too_many_picks", { maxPicks: TK3_MAX_PICKS });
  for (let attempt = 0; attempt < TK3_RMW_ATTEMPTS; attempt++) {
    const res = await tk3DeltaAttempt(env, userKey, body, picks, deletes);
    if (res !== TK3_CONFLICT)
      return res;
  }
  return tk3Err(503, "tk3_write_conflict", { retryable: true });
}
__name(tk3HandleDelta, "tk3HandleDelta");
async function tk3DeltaAttempt(env, userKey, body, picks, deletes) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  const mVer = await r2Store.getVersioned(tk3Key(userKey, "m"));
  const mText = mVer ? mVer.text : null;
  let manifest;
  if (mText != null) {
    if (!tk3Whole(mText, false)) return tk3Err(503, "manifest_unreadable", { retryable: true });
    manifest = JSON.parse(mText);
  } else {
    if (await tk3HasV2(env, userKey))
      return tk3Err(409, "not_migrated");
    manifest = tk3EmptyManifest();
  }
  manifest.chunks = manifest.chunks || {};
  manifest.snaps = manifest.snaps || {};
  if (typeof manifest.chunks !== "object" || Array.isArray(manifest.chunks) || typeof manifest.snaps !== "object" || Array.isArray(manifest.snaps)) return tk3Err(503, "manifest_unreadable", { retryable: true });
  const tomb = new Set(Array.isArray(manifest.tomb) ? manifest.tomb : []);
  let tombChanged = false;
  const days = new Set();
  for (const d of deletes) {
    const k = String(d.key);
    if (!tomb.has(k)) {
      tomb.add(k);
      tombChanged = true;
    }
    if (d.day && TK3_DAY_RE.test(String(d.day)))
      days.add(String(d.day));
  }
  const noDay = deletes.filter((d) => !(d.day && TK3_DAY_RE.test(String(d.day)))).map((d) => String(d.key)), found = new Set();
  if (noDay.length) {
    const all = Object.keys(manifest.chunks).filter((id) => TK3_CHUNK_ID_RE.test(id) && Number(manifest.chunks[id] && manifest.chunks[id].n) > 0), keys = new Set(noDay), words = noDay.map((k) => JSON.stringify(k));
    for (let i = 0; i < all.length; i += 20) {
      const part = all.slice(i, i + 20), texts = await Promise.all(part.map((id) => r2Store.get(tk3Key(userKey, "c:" + id))));
      part.forEach((id, j) => { if (texts[j] && words.some((w) => texts[j].includes(w)) && tk3Whole(texts[j], true) && JSON.parse(texts[j]).some((p) => p && [tk3PickKey(p), p.pickId, p.signature].some((k) => k != null && keys.has(String(k))))) found.add(id.slice(2)); });
    }
  }
  /* the same pick twice in one parcel, under two days, is one pick */
  const once = new Map();
  for (const p of picks) {
    const k = tk3PickKey(p); if (!k) continue; const was = once.get(k); let best = was ? tk3Prefer(was, p) : p; const other = best === p ? was : p;
    if (other && other.snapshot && !best.snapshot) best = Object.assign({}, best, { snapshot: other.snapshot });
    once.set(k, best);
  }
  picks = [...once.values()];
  const byDay = new Map();
  for (const p of picks) {
    if (!tk3PickKey(p) || tk3IsTomb(p, tomb))
      continue;
    const day = tk3Day(p);
    days.add(day);
    if (!byDay.has(day))
      byDay.set(day, []);
    byDay.get(day).push(p);
  }
  if (days.size > TK3_MAX_DAYS_PER_POST)
    return tk3Err(413, "too_many_days", { maxDays: TK3_MAX_DAYS_PER_POST });
  for (const day of found) days.add(day);
  const dayList = [...days];
  const loaded = await Promise.all(dayList.map((day) => Promise.all([
    r2Store.getVersioned(tk3Key(userKey, "c:a:" + day)),
    r2Store.getVersioned(tk3Key(userKey, "c:r:" + day))
  ])));
  /* a stored part that can not be read is never written over */
  const broken = [];
  loaded.forEach((pair, i) => pair.forEach((v, b) => { if (v && !tk3Whole(v.text, true)) broken.push((b ? "r:" : "a:") + dayList[i]); }));
  if (broken.length) return tk3Err(503, "unreadable", { ids: broken, retryable: true });
  const kept = [];
  const accepted = [];
  const snapAdds = new Map();
  const writes = [];
  const changedChunks = {};
  let metaChanged = false;
  for (let i = 0; i < dayList.length; i++) {
    const day = dayList[i];
    const maps = { a: new Map(), r: new Map() };
    const orig = { a: loaded[i][0], r: loaded[i][1] };
    for (const b of ["a", "r"]) {
      if (!orig[b])
        continue;
      for (const p of JSON.parse(orig[b].text))
        if (p && typeof p === "object") maps[b].set(tk3PickKey(p), p);
    }
    const dirty = { a: false, r: false };
    for (const [b, map] of Object.entries(maps)) {
      for (const [k, p] of map)
        if (tk3IsTomb(p, tomb)) {
          map.delete(k);
          dirty[b] = true;
        }
    }
    for (const raw of byDay.get(day) || []) {
      const key = tk3PickKey(raw);
      const inc = tk3Lean(raw);
      if (raw.snapshot && typeof raw.snapshot === "object") {
        if (!snapAdds.has(day))
          snapAdds.set(day, []);
        snapAdds.get(day).push([key, JSON.stringify(raw.snapshot), true]);
        inc._hasSnap = true;
      }
      const curA = maps.a.get(key), curR = maps.r.get(key);
      const cur = curR || curA;
      const best = cur ? tk3Prefer(cur, inc) : inc;
      if (best === cur && raw.snapshot && snapAdds.has(day)) snapAdds.get(day).forEach((x) => { if (x[0] === key) x[2] = false; }); /* the stored pick is the newer one: its picture is only added when there is none */
      if (best === cur) {
        kept.push(key);
        if (inc._hasSnap && !cur._hasSnap) { cur._hasSnap = true; dirty[curR ? "r" : "a"] = true; }
        continue;
      }
      if (cur && cur._hasSnap)
        best._hasSnap = true;
      accepted.push(key);
      if (curA) {
        maps.a.delete(key);
        dirty.a = true;
      }
      if (curR) {
        maps.r.delete(key);
        dirty.r = true;
      }
      const b = tk3IsSettled(best) ? "r" : "a";
      maps[b].set(key, best);
      dirty[b] = true;
    }
    for (const b of ["a", "r"]) {
      const id = b + ":" + day;
      if (!dirty[b]) {
        /* an earlier try wrote this part but not the list: the list is set right now */
        const text = orig[b] ? orig[b].text : "[]", listed = manifest.chunks[id];
        if (listed ? listed.b !== text.length : text !== "[]") {
          const rev = (listed && listed.rev || Number(manifest.rev) || 0) + 1;
          if (maps[b].size) manifest.chunks[id] = tk3ChunkMeta([...maps[b].values()], text, rev);
          else delete manifest.chunks[id];
          changedChunks[id] = { rev, text };
          metaChanged = true;
        }
        continue;
      }
      const arr = [...maps[b].values()];
      const prevRev = manifest.chunks[id] && manifest.chunks[id].rev || (orig[b] ? Number(manifest.rev) || 0 : 0);
      const origVer = orig[b];
      if (!arr.length) {
        delete manifest.chunks[id];
        if (origVer)
          writes.push(r2Store.putIf(tk3Key(userKey, "c:" + id), "[]", origVer.etag));
        changedChunks[id] = { rev: prevRev + 1, text: "[]" };
        continue;
      }
      const t = JSON.stringify(arr);
      manifest.chunks[id] = tk3ChunkMeta(arr, t, prevRev + 1);
      writes.push(r2Store.putIf(tk3Key(userKey, "c:" + id), t, origVer ? origVer.etag : null));
      changedChunks[id] = { rev: prevRev + 1, text: t };
    }
  }
  const snapGone = new Map(), snapDays = Object.keys(manifest.snaps);
  for (const d of deletes) for (const sd of d.day && TK3_DAY_RE.test(String(d.day)) ? [String(d.day)] : [...new Set([...found, ...snapDays.slice(-40)])]) {
    if (!manifest.snaps[sd]) continue;
    if (!snapGone.has(sd)) snapGone.set(sd, new Set());
    snapGone.get(sd).add(String(d.key));
  }
  if (snapAdds.size || snapGone.size) {
    const sdays = [...new Set([...snapAdds.keys(), ...snapGone.keys()])];
    const packs = await Promise.all(sdays.map((d) => r2Store.getVersioned(tk3Key(userKey, "s:" + d))));
    const bad = sdays.filter((d, i) => packs[i] && packs[i].text.trim() && !tk3Whole(packs[i].text, false));
    if (bad.length) return tk3Err(503, "unreadable", { ids: bad, retryable: true });
    sdays.forEach((d, i) => {
      const packVer = packs[i];
      let pack = packVer && packVer.text.trim().length >= 2 ? packVer.text.trim() : "{}";
      if (/^\{\s*\}$/.test(pack)) pack = "{}";
      let n = manifest.snaps[d] && manifest.snaps[d].n || 0;
      let changed = false;
      for (const [key, snapText, newer] of snapAdds.get(d) || []) {
        const k = JSON.stringify(key);
        if (pack.includes(k + ":") && Object.prototype.hasOwnProperty.call(JSON.parse(pack), key)) { /* the same word inside another pick does not count */
          const all = JSON.parse(pack);
          if (newer && JSON.stringify(all[key]) !== snapText) { all[key] = JSON.parse(snapText); pack = JSON.stringify(all); changed = true; }
          continue;
        }
        pack = pack.slice(0, -1) + (pack.length > 2 ? "," : "") + k + ":" + snapText + "}";
        n++;
        changed = true;
      }
      if (snapGone.has(d) && [...snapGone.get(d)].some((key) => pack.includes(JSON.stringify(key) + ":"))) {
        const all = JSON.parse(pack);
        let cut = 0;
        for (const key of snapGone.get(d)) if (Object.prototype.hasOwnProperty.call(all, key)) { delete all[key]; cut++; }
        if (cut) { pack = JSON.stringify(all); n = Object.keys(all).length; changed = true; }
      }
      if (!changed) {
        if (pack.length > 2 && (!manifest.snaps[d] || manifest.snaps[d].b !== pack.length)) {
          let cnt = n;
          try {
            cnt = Object.keys(JSON.parse(pack)).length;
          } catch (_) {
          }
          manifest.snaps[d] = { rev: (manifest.snaps[d] && manifest.snaps[d].rev || 0) + 1, n: cnt, b: pack.length };
          metaChanged = true;
        }
        return;
      }
      manifest.snaps[d] = { rev: (manifest.snaps[d] && manifest.snaps[d].rev || 0) + 1, n, b: pack.length };
      writes.push(r2Store.putIf(tk3Key(userKey, "s:" + d), pack, packVer ? packVer.etag : null));
    });
  }
  const anyChange = writes.length > 0 || tombChanged || metaChanged;
  if (anyChange) {
    manifest.v = 3;
    manifest.rev = (manifest.rev || 0) + 1;
    manifest.updatedAt = ( new Date()).toISOString();
    manifest.tomb = [...tomb];
    manifest.stats = tk3StatsFromManifest(manifest);
  }
  const mOut = anyChange ? JSON.stringify(manifest) : mText || JSON.stringify(manifest);
  try {
    const results = await Promise.all(writes);
    if (results.some((ok) => ok !== true))
      return TK3_CONFLICT;
    if (anyChange && !await r2Store.putIf(tk3Key(userKey, "m"), mOut, mVer ? mVer.etag : null))
      return TK3_CONFLICT;
  } catch (e) {
    return tk3Err(503, "r2_write_failed", { detail: String(e && e.message || e).slice(0, 120) });
  }
  const cParts = Object.entries(changedChunks).map(([id, c]) => JSON.stringify(id) + ":" + c.rev);
  return tk3Text('{"ok":true,"v":3,"accepted":' + JSON.stringify(accepted) + ',"kept":' + JSON.stringify(kept) + ',"chunks":{' + cParts.join(",") + '},"manifest":' + mOut + "}");
}
