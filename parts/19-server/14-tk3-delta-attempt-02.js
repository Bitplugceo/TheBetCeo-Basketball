/* PART of new-worker.js. */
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
