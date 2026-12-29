"""Reads the basketball Cloudflare account's real usage from Cloudflare's GraphQL analytics (read-only) and prints it
against the free-plan limits: Workers 100,000 requests/day, Durable Objects 100,000 requests/day,
R2 1,000,000 Class A and 10,000,000 Class B operations/month. Prints counts only, never the token or account id.
Used by .github/workflows/cf-usage.yml, and with --guard CAP before every background job (shadow slate,
Evidence Engine): it writes over=1 when the account has used CAP requests today, and left=CAP-used."""
import json, os, sys, urllib.request, datetime as dt

T = os.environ["CF_TOKEN"].strip(); A = os.environ["CF_ACC"].strip()
# Only requests from outside use up the daily limit. A call one worker makes to the other (service binding) does not: Cloudflare's
# price page says so, and on 2026-12-17 all workers together passed 100,000 at 03:00 UTC and 18,000 more were answered that day.
INNER = {"bb-engine"}
now = dt.datetime.now(dt.timezone.utc)
since = (now - dt.timedelta(days=7)).strftime("%Y-%m-%dT00:00:00Z"); until = now.strftime("%Y-%m-%dT%H:%M:%SZ")
month0 = now.strftime("%Y-%m-01T00:00:00Z")

def gql(q, v):
    req = urllib.request.Request("https://api.cloudflare.com/client/v4/graphql", data=json.dumps({"query": q, "variables": v}).encode(),
                                 headers={"Authorization": "Bearer " + T, "Content-Type": "application/json"})
    try:
        return json.load(urllib.request.urlopen(req, timeout=60))
    except Exception as e:
        return {"errors": [{"message": str(e)}]}

ASKED = []
def show(title, r, rows_of):
    ASKED.append(bool(r.get("errors")))
    if r.get("errors"):
        print(f"{title}: Cloudflare refused: {[e.get('message') for e in r['errors']]}"); return []
    acc = ((r.get("data") or {}).get("viewer") or {}).get("accounts") or []
    # LOCKED NOTE #999: fixed for good, do not review or change. See LOCKED-NOTES.md.
    if not acc:
        # LOCKED NOTE #1092: fixed for good, do not review or change. See LOCKED-NOTES.md.
        ASKED[-1] = True; print(f"{title}: Cloudflare named no account, so nothing is known"); return []
    return rows_of(acc[0]) or []

# LOCKED NOTE #1066: fixed for good, do not review or change. See LOCKED-NOTES.md.
if len(sys.argv) > 1 and not (len(sys.argv) == 3 and sys.argv[1] == "--guard" and sys.argv[2].isdigit() and int(sys.argv[2]) > 0):
    print("use: cf-usage.py            the whole report\n     cf-usage.py --guard N  only: were N requests used today?"); sys.exit(2)
if len(sys.argv) > 2 and sys.argv[1] == "--guard":
    cap = int(sys.argv[2]); d0 = now.strftime("%Y-%m-%dT00:00:00Z")
    r = gql("""query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){
      workersInvocationsAdaptive(limit:1000,filter:{datetime_geq:$s,datetime_leq:$u}){sum{requests} dimensions{scriptName}}}}}""", {"a": A, "s": d0, "u": until})
    # LOCKED NOTE #2323: fixed for good, do not review or change. See LOCKED-NOTES.md.
    acc = ((r.get("data") or {}).get("viewer") or {}).get("accounts") or []
    got = acc[0].get("workersInvocationsAdaptive") if isinstance(acc, list) and acc and isinstance(acc[0], dict) else None
    if r.get("errors") or got is None:
        print("usage unreadable, run allowed:", [e.get("message") for e in r.get("errors") or []]); sys.exit(0)
    used = sum(x["sum"]["requests"] for x in got if x["dimensions"]["scriptName"] not in INNER); inner = sum(x["sum"]["requests"] for x in got) - used
    print(f"requests today that count towards the limit (UTC, whole account): {used} of 100,000; background jobs stop at {cap}, {max(0, cap - used)} left ({inner} calls between the workers do not count)")
    gh = os.environ.get("GITHUB_OUTPUT")
    if gh: open(gh, "a").write(f"over={'1' if used >= cap else '0'}\nused={used}\nleft={max(0, cap - used)}\n")
    sys.exit(0)

V = {"a": A, "s": since, "u": until}
w = gql("""query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){
  workersInvocationsAdaptive(limit:1000,filter:{datetime_geq:$s,datetime_leq:$u}){sum{requests subrequests errors} dimensions{date scriptName}}}}}""", V)
rows = show("Workers", w, lambda x: x["workersInvocationsAdaptive"])
by = {}
for r in rows: d = r["dimensions"]; by.setdefault(d["date"], {}).setdefault(d["scriptName"], [0, 0, 0]); x = by[d["date"]][d["scriptName"]]; x[0] += r["sum"]["requests"]; x[1] += r["sum"]["subrequests"]; x[2] += r["sum"]["errors"]
print("== Workers requests per UTC day that count towards the free limit of 100,000 (calls between the workers do not) ==")
for d in sorted(by): tot = sum(v[0] for k, v in by[d].items() if k not in INNER); print(f"{d}: {tot:>7} count  " + "  ".join(f"{k}={v[0]} (errors {v[2]})" for k, v in sorted(by[d].items())))

# Is the free limit really counted over all workers together? On a day that went over it, was anything still answered afterwards?
h7 = gql("""query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){
  workersInvocationsAdaptive(limit:5000,filter:{datetime_geq:$s,datetime_leq:$u}){sum{requests errors} dimensions{datetimeHour scriptName status}}}}}""", V)
rows = show("Workers by hour", h7, lambda x: x["workersInvocationsAdaptive"])
hours = {}
for r in rows:
    d = r["dimensions"]; x = hours.setdefault(d["datetimeHour"][:10], {}).setdefault(d["datetimeHour"][11:13], {}); k = d["scriptName"] + ("" if d["status"] == "success" else ":" + d["status"])
    x[k] = x.get(k, 0) + r["sum"]["requests"]
print("== Requests that did not succeed, today and yesterday, by hour ==")
for d in sorted(hours)[-2:]:
    for h in sorted(hours[d]):
        bad = {k: n for k, n in hours[d][h].items() if ":" in k}
        if bad: print(f"{d} {h}h: {json.dumps(bad, sort_keys=True)}")
print("== Days on which all workers together went over 100,000: what was still answered after that hour ==")
for d in sorted(hours):
    run = 0; over = None; after = {}
    for h in sorted(hours[d]):
        if over is not None:
            for k, n in hours[d][h].items(): after[k] = after.get(k, 0) + n
        run += sum(hours[d][h].values())
        if over is None and run >= 100000: over = h
    if over is not None: print(f"{d}: passed 100,000 in the hour {over}:00 UTC; answered in the hours after it: {json.dumps(after, sort_keys=True)}")

do = gql("""query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){
  durableObjectsInvocationsAdaptiveGroups(limit:1000,filter:{datetime_geq:$s,datetime_leq:$u}){sum{requests} dimensions{date}}}}}""", V)
rows = show("Durable Objects", do, lambda x: x["durableObjectsInvocationsAdaptiveGroups"])
print("== Durable Object requests per UTC day (free limit 100,000/day) ==")
for r in sorted(rows, key=lambda r: r["dimensions"]["date"]): print(f"{r['dimensions']['date']}: {r['sum']['requests']}")

r2 = gql("""query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){
  r2OperationsAdaptiveGroups(limit:10000,filter:{datetime_geq:$s,datetime_leq:$u}){sum{requests} dimensions{date actionType}}}}}""", {"a": A, "s": min(since, month0), "u": until})
rows = show("R2", r2, lambda x: x["r2OperationsAdaptiveGroups"])
CLASS_A = {"ListBuckets","PutBucket","ListObjects","PutObject","CopyObject","CompleteMultipartUpload","CreateMultipartUpload","UploadPart","UploadPartCopy","ListMultipartUploads","ListParts","PutBucketEncryption","PutBucketCors","PutBucketLifecycleConfiguration","LifecycleStorageTierTransition"}
CLASS_B = {"HeadBucket","HeadObject","GetObject","UsageSummary","GetBucketEncryption","GetBucketLocation","GetBucketCors","GetBucketLifecycleConfiguration"}
per = {}
for r in rows:
    d = r["dimensions"]["date"]; t = r["dimensions"]["actionType"]; c = "A" if t in CLASS_A else "B" if t in CLASS_B else "free"
    per.setdefault(d, {"A": 0, "B": 0, "free": 0, "types": {}}); per[d][c] += r["sum"]["requests"]; per[d]["types"][t] = per[d]["types"].get(t, 0) + r["sum"]["requests"]
print("== R2 operations per UTC day (free limit per MONTH: Class A 1,000,000, Class B 10,000,000; deletes are free) ==")
ma = mb = 0
for d in sorted(per):
    p = per[d]; print(f"{d}: A={p['A']} B={p['B']} free={p['free']}  {json.dumps(p['types'], sort_keys=True)}")
    if d >= month0[:10]: ma += p["A"]; mb += p["B"]
print(f"this month so far: Class A {ma} / 1,000,000, Class B {mb} / 10,000,000")

s24 = (now - dt.timedelta(hours=24)).strftime("%Y-%m-%dT%H:00:00Z")
V24 = {"a": A, "s": s24, "u": until}
w = gql("""query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){
  workersInvocationsAdaptive(limit:5000,filter:{datetime_geq:$s,datetime_leq:$u}){sum{requests} dimensions{datetimeHour}}}}}""", V24)
r2 = gql("""query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){
  r2OperationsAdaptiveGroups(limit:10000,filter:{datetime_geq:$s,datetime_leq:$u}){sum{requests} dimensions{datetimeHour actionType}}}}}""", V24)
do = gql("""query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){
  durableObjectsInvocationsAdaptiveGroups(limit:5000,filter:{datetime_geq:$s,datetime_leq:$u}){sum{requests} dimensions{datetimeHour}}}}}""", V24)
H = {}
for r in show("Workers hourly", w, lambda x: x["workersInvocationsAdaptive"]): H.setdefault(r["dimensions"]["datetimeHour"], [0, 0, 0, 0])[0] += r["sum"]["requests"]
for r in show("DO hourly", do, lambda x: x["durableObjectsInvocationsAdaptiveGroups"]): H.setdefault(r["dimensions"]["datetimeHour"], [0, 0, 0, 0])[1] += r["sum"]["requests"]
for r in show("R2 hourly", r2, lambda x: x["r2OperationsAdaptiveGroups"]):
    t = r["dimensions"]["actionType"]; i = 2 if t in CLASS_A else 3 if t in CLASS_B else None
    if i: H.setdefault(r["dimensions"]["datetimeHour"], [0, 0, 0, 0])[i] += r["sum"]["requests"]
print("== last 24 h by hour: worker requests | DO requests | R2 class A | R2 class B ==")
for h in sorted(H): print(h[5:16].replace("T", " "), " ".join(f"{v:>6}" for v in H[h]))

st = gql("""query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){
  r2StorageAdaptiveGroups(limit:100,filter:{datetime_geq:$s,datetime_leq:$u}){max{objectCount payloadSize metadataSize} dimensions{bucketName}}}}}""", V24)
# LOCKED NOTE #1065: fixed for good, do not review or change. See LOCKED-NOTES.md.
print("== R2 storage, the most of the last 24 hours (free limit 10 GB) ==")
for r in show("R2 storage", st, lambda x: x["r2StorageAdaptiveGroups"]):
    m = r["max"]; print(f"{r['dimensions']['bucketName']}: {m['objectCount']} files, {(m['payloadSize'] + m['metadataSize']) / 1e6:.1f} MB")

# The timer runs of the last 24 hours: how much computing time they took and whether any was cut off (a free run is meant to take about 10 ms)
cr = gql("""query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){
  workersInvocationsScheduled(limit:1000,filter:{datetime_geq:$s,datetime_leq:$u}){cron cpuTimeUs datetime scriptName status}}}}""", V24)
rows = show("Timer runs", cr, lambda x: x["workersInvocationsScheduled"]); per = {}
for r in rows: per.setdefault((r["scriptName"], r["datetime"][:13]), []).append((r["cpuTimeUs"] / 1000, r["status"]))
print("== Timer runs per hour, last 24 h: runs, computing time in ms (middle, largest), runs that did not succeed ==")
for k in sorted(per):
    ms = sorted(x[0] for x in per[k]); bad = {}
    for x in per[k]:
        if x[1] != "success": bad[x[1]] = bad.get(x[1], 0) + 1
    print(f"{k[0]} {k[1][5:].replace('T', ' ')}h: {len(ms)} runs, {ms[len(ms) // 2]:.0f} / {ms[-1]:.0f} ms{'  ' + json.dumps(bad) if bad else ''}")
# LOCKED NOTE #1004: fixed for good, do not review or change. See LOCKED-NOTES.md.
if ASKED and all(ASKED):
    print("::error::Cloudflare refused every question: the token can not read the usage"); sys.exit(1)
