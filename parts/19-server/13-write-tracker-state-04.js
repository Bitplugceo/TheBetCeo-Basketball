/* PART of new-worker.js. */
async function writeTrackerState(env, userKey, incomingState) {
  const store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  const key = getTrackerStateKey(userKey);
  const safeIncoming = normalizeTrackerState(incomingState || {});
  for (let attempt = 0; attempt < TK3_RMW_ATTEMPTS; attempt++) {
    const cur = await store.getVersioned(key);
    let currentState;
    if (!cur) {
      currentState = cloneDefaultTrackerState();
    } else {
      try {
            currentState = normalizeTrackerState(JSON.parse(cur.text));
          } catch {
            let h = 5381; for (let i = 0; i < cur.text.length; i++) h = ((h << 5) + h + cur.text.charCodeAt(i)) >>> 0;
            await store.putIf(key + ":unreadable-" + h.toString(36), cur.text, null); /* one copy of the same bytes, however often it is tried */
            if (isTrackerStateMeaningfullyEmpty(safeIncoming)) throw new Error("tracker_state_unreadable");
            currentState = cloneDefaultTrackerState();
          }
        }
        if (isTrackerStateMeaningfullyEmpty(safeIncoming) && !isTrackerStateMeaningfullyEmpty(currentState)) {
      return currentState;
    }
    const mergedState = mergeTrackerStates(currentState, safeIncoming);
    const nextState = normalizeTrackerState({
      ...mergedState,
      updatedAt: new Date(Math.max(
        getTrackerStateUpdatedAtMs(currentState),
        getTrackerStateUpdatedAtMs(safeIncoming),
        Date.now()
      )).toISOString()
    });
    if (await store.putIf(key, JSON.stringify(nextState), cur ? cur.etag : null))
      return nextState;
  }
  throw new Error("tk3_write_conflict");
}
