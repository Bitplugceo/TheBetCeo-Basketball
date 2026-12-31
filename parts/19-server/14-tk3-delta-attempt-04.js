/* PART of new-worker.js. */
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
