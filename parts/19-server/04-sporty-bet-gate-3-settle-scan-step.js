/* PART of new-worker.js. Inside SportyBetGate, piece 3 of 3. */
  async settleScanStart(now0) {
    const cfg = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT;
    const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
    const turn = this.settleTurn, listed = await sbSettleListRecent(this.env.BRAIN_BUCKET, prefixB);
    if (turn !== this.settleTurn) return; /* the settings were changed while the list was read */
    const st = this.settleSt && typeof this.settleSt === "object" ? this.settleSt : sbSettleNewState();
    const leftWas = await this.state.storage.get("settle_left"), all = sbSettlePickScanIds(listed, st.openIds, Number(st.scannedThrough) || 0, leftWas), ids = all.slice(0, SB_SETTLE_SCAN_MAX_IDS), rest = all.slice(SB_SETTLE_SCAN_MAX_IDS, SB_SETTLE_SCAN_MAX_IDS + SB_SETTLE_LEFT_MAX_IDS);
    if (rest.length || Array.isArray(leftWas) && leftWas.length) await this.state.storage.put("settle_left", rest);
    st.lost = [];
    st.scanIds = ids;
    st.openNext = [];
    st.scanStartedAt = now0;
    st.scanCursor = 0;
    if (!Array.isArray(st.queue)) st.queue = [];
    if (!st.dead || typeof st.dead !== "object") st.dead = {};
    Object.keys(st.dead).forEach(function (k) { if (!(Number(st.dead[k]) > now0)) delete st.dead[k]; });
    st.phase = ids.length ? "scan" : "fetch";
    st.lastScanAt = now0;
    st.startedAt = new Date(now0).toISOString();
    st.finishedAt = null; /* a new round is not finished */
    st.lastError = null;
    this.settleSt = st;
  }
  async settleScanStep(st, now0) {
    const cfg = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT;
    const bucket = this.env.BRAIN_BUCKET;
    const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
    const ids = Array.isArray(st.scanIds) ? st.scanIds : [];
    const byId = new Map((Array.isArray(st.queue) ? st.queue : []).map(function (q) { return [String(q.i), q]; }));
    let processed = 0, cpuUsed = 0, bytesLoaded = 0;
    while (processed < SB_SETTLE_SCAN_MAX_BATCHES && st.scanCursor < ids.length && cpuUsed < SB_SETTLE_SCAN_CPU_BUDGET_MS && bytesLoaded < SB_SETTLE_SCAN_BYTES_PER_TICK) {
      const id = String(ids[st.scanCursor] || "");
      st.scanCursor = (Number(st.scanCursor) || 0) + 1;
      processed++;
      if (!id) continue;
      st.counts.scanned = (Number(st.counts.scanned) || 0) + 1;
      let text = null;
      try { const obj = await bucket.get(prefixB + id); text = obj ? await obj.text() : null; }
      catch (_eGet) { text = null; }
      /* a record that could not be read now stays on the list */
      const lose = function (x) { if (!Array.isArray(st.lost)) st.lost = []; if (x && st.lost.length < 1000 && st.lost.indexOf(x) < 0) st.lost.push(x); };
      const later = function () { if (Array.isArray(st.openNext) && st.openNext.length < SB_SETTLE_OPEN_MAX_IDS) st.openNext.push(id); else lose(id); };
      if (!text) { later(); st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; continue; }
      bytesLoaded += text.length;
      if (text.length > LEARN_POST_MAX_BYTES) { later(); st.counts.tooLarge = (Number(st.counts.tooLarge) || 0) + 1; continue; }
      const tp0 = Date.now();
      let batch = null;
      try { batch = JSON.parse(text); } catch (_eParse) { batch = null; }
      cpuUsed += Date.now() - tp0;
      if (!batch || typeof batch !== "object") { later(); st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; continue; }
      if (sbSettleStillOpen(batch, now0)) { if (Array.isArray(st.openNext) && st.openNext.length < SB_SETTLE_OPEN_MAX_IDS) st.openNext.push(id); else lose(id); }
      const c = sbSettleBatchCandidate(batch, now0);
      if (!c) continue;
      if (st.dead && Number(st.dead[c.i]) > now0) { st.counts.skippedDead = (Number(st.counts.skippedDead) || 0) + 1; continue; }
      const ex = byId.get(c.i);
      if (ex) { if (c.k && (!ex.k || c.k < ex.k)) ex.k = c.k; continue; }
      c.b = id;
      byId.set(c.i, c);
      st.queue.push(c);
      st.counts.candidates = (Number(st.counts.candidates) || 0) + 1;
    }
    st.queue.sort(function (a, b) { return ((Number(a.a) || 0) - (Number(b.a) || 0)) || ((Number(b.k) || 0) - (Number(a.k) || 0)); });
    if (st.queue.length > SB_SETTLE_QUEUE_CAP) {
      st.counts.droppedOverCap = (Number(st.counts.droppedOverCap) || 0) + (st.queue.length - SB_SETTLE_QUEUE_CAP);
      if (!Array.isArray(st.lost)) st.lost = [];
      for (const q of st.queue.slice(SB_SETTLE_QUEUE_CAP)) if (q.b && st.lost.length < 1000 && st.lost.indexOf(q.b) < 0) st.lost.push(q.b);
      st.queue.length = SB_SETTLE_QUEUE_CAP;
    }
    if (st.scanCursor >= ids.length) {
      st.phase = "fetch"; st.scanIds = [];
      if (Array.isArray(st.lost) && st.lost.length) {
        const was = await this.state.storage.get("settle_left");
        await this.state.storage.put("settle_left", [...new Set(st.lost.concat(Array.isArray(was) ? was : []))].slice(0, SB_SETTLE_LEFT_MAX_IDS));
        st.lost = [];
      }
      if (Array.isArray(st.openNext)) {
        st.openIds = st.openNext;
        st.openNext = [];
        st.scannedThrough = Number(st.scanStartedAt) || now0;
      }
    }
    return "scanned";
  }
