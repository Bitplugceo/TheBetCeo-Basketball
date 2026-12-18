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

Usage: CF_TOKEN=... CF_ACC=... python3 tools/r2-cleanup.py            (dry run: prints what would go)
       CF_TOKEN=... CF_ACC=... python3 tools/r2-cleanup.py --delete   (deletes it)
Prints prefixes, counts and sizes only."""
import json, os, sys, time, urllib.request, urllib.parse, urllib.error
from datetime import datetime, timezone

T = os.environ["CF_TOKEN"].strip(); A = os.environ["CF_ACC"].strip(); B = os.environ.get("R2_BUCKET", "thebetceobrain")
DELETE = "--delete" in sys.argv
API = f"https://api.cloudflare.com/client/v4/accounts/{A}/r2/buckets/{B}/objects"
DAY = 86400.0
AGE_RULES = [("bbc/", 2, "ESPN reply cache"), ("pack/", 2, "team-pair packs for played fixtures"),
             ("sporty/v1/event/", 2, "old per-event SportyBet cache"), ("cloudbet/v1/event/", 2, "per-event Cloudbet cache (paused)")]
KEEP_PICK_COPIES = 10


def req(url, method="GET"):
    r = urllib.request.Request(url, method=method, headers={"Authorization": "Bearer " + T})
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
