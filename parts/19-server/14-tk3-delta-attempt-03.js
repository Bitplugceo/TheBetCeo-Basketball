/* PART of new-worker.js. */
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
