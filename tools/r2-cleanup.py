"""Basketball R2 storage cleanup (owner order 18 Dec 2026: "clean up everything that's not necessary").

Removes only data that is a cache or a superseded copy. Nothing the learner learns from is touched:
learner records (learn/), the saved learnt base and reports (evidence/), the content-addressed history
records (hist/<user>/records/), the snapshot, the tracker's latest copy, settings and keys all stay.

Rules (age = time since the object was last written):
  bbc/                ESPN reply cache of the bb-engine worker, older than 2 days (refilled when a reply is needed again)
  pack/               team-pair packs older than 2 days: built for a fixture that has been played since
                      (the bb-engine rebuilds packs for upcoming fixtures every cron)
  sporty/v1/event/    per-event SportyBet cache from before the stored snapshot, older than 2 days
  cloudbet/v1/event/  per-event Cloudbet cache (Cloudbet is paused), older than 2 days
  hist/<user>/picks/  full copies of the tracker: the 10 newest copies and the one latest.json points to are kept
  learn/<user>/b/ + r/  a learner record (and its repaired copy) once its game is more than 120 days old, and only when
                      the saved learnt base (evidence/v1/<user>/base.json.gz) holds that exact stored version, so what was
                      learnt from it stays in the base and the learner keeps it (owner order 18 Dec 2026: at most 120 days)

Usage: CF_TOKEN=... CF_ACC=... python3 tools/r2-cleanup.py            (dry run: prints what would go)
       CF_TOKEN=... CF_ACC=... python3 tools/r2-cleanup.py --delete   (deletes it)
Prints prefixes, counts and sizes only."""
import gzip, json, os, sys, time, urllib.request, urllib.parse, urllib.error
from datetime import datetime, timezone

T = os.environ["CF_TOKEN"].strip(); A = os.environ["CF_ACC"].strip(); B = os.environ.get("R2_BUCKET", "thebetceobrain")
DELETE = "--delete" in sys.argv
API = f"https://api.cloudflare.com/client/v4/accounts/{A}/r2/buckets/{B}/objects"
DAY = 86400.0
AGE_RULES = [("bbc/", 2, "ESPN reply cache"), ("pack/", 2, "team-pair packs for played fixtures"),
             ("sporty/v1/event/", 2, "old per-event SportyBet cache"), ("cloudbet/v1/event/", 2, "per-event Cloudbet cache (paused)")]
KEEP_PICK_COPIES = 10
LEARNT_KEEP_DAYS = 120


def req(url, method="GET", body=None):
    h = {"Authorization": "Bearer " + T}
    if body is not None: h["Content-Type"] = "application/json"
    r = urllib.request.Request(url, method=method, headers=h, data=body)
    with urllib.request.urlopen(r, timeout=60) as res:
        return res.read()


def list_all():
    out, cur = [], None
    while True:
        q = {"per_page": "1000"}
        if cur: q["cursor"] = cur
        j = json.loads(req(API + "?" + urllib.parse.urlencode(q)))
        out += j.get("result") or []
        info = j.get("result_info") or {}; cur = info.get("cursor")
        if not info.get("is_truncated") or not cur: return out


def ms_of(o):
    s = (o.get("last_modified") or "").replace("Z", "+00:00")
    try: return datetime.fromisoformat(s).timestamp() * 1000
    except Exception: return None


def age_days(o, now):
    s = (o.get("last_modified") or "").replace("Z", "+00:00")
    try: return (now - datetime.fromisoformat(s).timestamp()) / DAY
    except Exception: return 0.0  # unknown age: never deleted by an age rule


def main():
    try: objs = list_all()
    except Exception as e: print("Cloudflare refused the listing:", str(e)[:200]); return 1
    now = time.time(); total = sum(int(o.get("size") or 0) for o in objs)
    print(f"{B}: {len(objs)} files, {total / 1e9:.2f} GB before cleanup")
    doomed = {}
    for o in objs:
        k = o.get("key", "")
        for p, days, why in AGE_RULES:
            if k.startswith(p) and age_days(o, now) > days:
                doomed.setdefault(why, []).append(o); break
    # superseded full copies of the tracker
    by_user = {}
    for o in objs:
        parts = o.get("key", "").split("/")
        if len(parts) == 4 and parts[0] == "hist" and parts[2] == "picks" and parts[3] != "latest.json" and parts[3].endswith(".json"):
            by_user.setdefault(parts[1], []).append(o)
    for user, vs in by_user.items():
        keep = set()
        try:
            ptr = json.loads(req(API + "/" + urllib.parse.quote(f"hist/{user}/picks/latest.json", safe="")))
            if ptr.get("versionTs"): keep.add(f"hist/{user}/picks/{ptr['versionTs']}.json")
        except Exception as e:
            print(f"tracker copies of one user: latest pointer unreadable ({str(e)[:80]}); none of them deleted"); continue
        vs.sort(key=lambda o: o.get("last_modified") or "", reverse=True)
        keep |= {o["key"] for o in vs[:KEEP_PICK_COPIES]}
        doomed.setdefault("superseded tracker copies", []).extend(o for o in vs if o["key"] not in keep)
    # learner records already learnt from, older than 120 days
    users = sorted({o["key"].split("/")[2] for o in objs if o.get("key", "").startswith("evidence/v1/") and o["key"].endswith("/base.json.gz") and len(o["key"].split("/")) == 4})
    for user in users:
        try:
            bj = json.loads(gzip.decompress(req(API + "/" + urllib.parse.quote(f"evidence/v1/{user}/base.json.gz", safe=""))))
        except Exception as e:
            print(f"learnt base of one user unreadable ({str(e)[:80]}); none of its learner records deleted"); continue
        batches, up = bj.get("batches") or {}, bj.get("up") or {}
        if bj.get("v") != 2: print("learnt base is an old format; learner records are kept until the next evidence run saves the new one"); continue
        cut = (now - LEARNT_KEEP_DAYS * DAY) * 1000
        bpre, rpre = f"learn/{user}/b/", f"learn/{user}/r/"
        rkeys = {o["key"]: o for o in objs if o.get("key", "").startswith(rpre)}
        bkeys = {o["key"][len(bpre):]: o for o in objs if o.get("key", "").startswith(bpre)}
        old_ = lambda b: (b.get("eventDateMs") or b.get("capturedAtMs") or 0) and (b.get("eventDateMs") or b.get("capturedAtMs")) < cut
        out, kept_unlearnt, retired = [], 0, []
        for bid, o in bkeys.items():
            b = batches.get(bid); m = ms_of(o)
            if not b or not (up.get(bid) and m and abs(up[bid] - m) < 1000): kept_unlearnt += 1; continue
            if not old_(b): continue
            out.append(o); retired.append(bid)
            if rpre + bid in rkeys: out.append(rkeys[rpre + bid])
        # learnt records over 120 days old whose stored copy is already gone stay retired too
        retired += [bid for bid, b in batches.items() if bid not in bkeys and old_(b)]
        print(f"learner records not yet in the learnt base (kept): {kept_unlearnt}")
        # the retired list is written first: if it cannot be written, no learner record is deleted
        rkey = API + "/" + urllib.parse.quote(f"learn/{user}/retired.json", safe="")
        try:
            try: prev = json.loads(req(rkey)); prev = prev.get("ids", []) if isinstance(prev, dict) else prev
            except urllib.error.HTTPError as e:
                if e.code != 404: raise
                prev = []
            ids = sorted(set(map(str, prev)) | set(retired))
            if DELETE and set(ids) != set(map(str, prev)):
                req(rkey, "PUT", json.dumps({"v": 1, "note": "learnt records retired after 120 days; their learning is kept in evidence/v1/<user>/base.json.gz", "ids": ids}).encode())
            print(f"retired learner records (uploads of them are skipped): {len(ids)}")
        except Exception as e:
            print(f"retired list could not be written ({str(e)[:80]}); no learner record deleted"); out = []
        if out: doomed.setdefault(f"learner records over {LEARNT_KEEP_DAYS} days old, already learnt (kept in the base)", []).extend(out)
    gone = 0
    for why, os_ in doomed.items():
        mb = sum(int(o.get("size") or 0) for o in os_) / 1e6; gone += mb
        print(f"{'deleting' if DELETE else 'would delete'}: {len(os_):>6} files {mb:>9.1f} MB  {why}")
    print(f"total: {gone / 1e3:.2f} GB {'freed' if DELETE else 'would be freed'}; about {(total / 1e6 - gone) / 1e3:.2f} GB left")
    if not DELETE: return 0
    done = failed = 0
    for os_ in doomed.values():
        for o in os_:
            for attempt in range(4):
                try: req(API + "/" + urllib.parse.quote(o["key"], safe=""), "DELETE"); done += 1; break
                except urllib.error.HTTPError as e:
                    if e.code == 404: done += 1; break
                    if e.code == 429 or e.code >= 500: time.sleep(2 * (attempt + 1)); continue
                    failed += 1
                    if failed <= 3: print("delete refused:", e.code, str(e.read()[:160]))
                    break
                except Exception as e:
                    time.sleep(2 * (attempt + 1))
            else: failed += 1
            if (done + failed) % 1000 == 0: print(f"  ... {done} deleted")
    print(f"deleted {done} files, {failed} failed")
    return 1 if failed and not done else 0


if __name__ == "__main__":
    sys.exit(main())
