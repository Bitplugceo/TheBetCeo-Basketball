"""Read-only: lists the basketball R2 bucket through Cloudflare's API and prints how much each key prefix holds
(files and MB), biggest first, so storage can be kept under the free 10 GB. Prints prefixes and sizes only."""
import json, os, sys, urllib.request, urllib.parse
T = os.environ["CF_TOKEN"].strip(); A = os.environ["CF_ACC"].strip(); B = os.environ.get("R2_BUCKET", "thebetceobrain")
by, cur, n, total, sample = {}, None, 0, 0, {}
while True:
    q = {"per_page": "1000"}
    if cur: q["cursor"] = cur
    u = f"https://api.cloudflare.com/client/v4/accounts/{A}/r2/buckets/{B}/objects?" + urllib.parse.urlencode(q)
    try: j = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={"Authorization": "Bearer " + T}), timeout=60))
    except Exception as e: print("Cloudflare refused the listing:", str(e)[:200]); sys.exit(0)
    for o in j.get("result") or []:
        k = o.get("key", ""); s = int(o.get("size") or 0); parts = k.split("/")
        for d in (1, 2, 3):
            if len(parts) > d: p = "/".join(parts[:d]) + "/"; x = by.setdefault(p, [0, 0]); x[0] += 1; x[1] += s
        n += 1; total += s
        sp = "/".join(parts[:2]); sample.setdefault(sp, []).append((o.get("last_modified", "")[:16], s, k))
    info = j.get("result_info") or {}; cur = info.get("cursor")
    if not info.get("is_truncated") or not cur: break
print(f"{B}: {n} files, {total / 1e6:.1f} MB")
for p, (c, s) in sorted(by.items(), key=lambda kv: -kv[1][1])[:60]:
    if s >= 5e6 or p.count("/") == 1: print(f"{s / 1e6:>9.1f} MB  {c:>6} files  {p}")
# a few keys of the biggest folders (key names and dates only), to see whether old copies pile up
for sp in [p.rstrip("/") for p, _ in sorted(by.items(), key=lambda kv: -kv[1][1]) if p.count("/") == 2][:6]:
    xs = sorted(sample.get(sp, []))
    print(f"-- {sp}: {len(xs)} files, oldest {xs[0][0] if xs else '-'}, newest {xs[-1][0] if xs else '-'}")
    for d, sz, k in xs[:3] + xs[-3:]: print(f"   {d}  {sz / 1e6:7.2f} MB  {k[:110]}")
