"""Sequential local HTTP timings. Every timed success must contain its expected citation."""
import json, os, time, math, urllib.request
from pathlib import Path
base='http://127.0.0.1:'+os.getenv('NYAYA_TEST_PORT','8086')+'/api/'
def request(path,body=None):
    req=urllib.request.Request(base+path,None if body is None else json.dumps(body).encode(),
        {'X-Nyaya':'1','Content-Type':'application/json'})
    start=time.perf_counter()
    with urllib.request.urlopen(req,timeout=250) as f: data=json.load(f)
    return data,round((time.perf_counter()-start)*1000,2)
def summary(rows):
    times=sorted(r['ms'] for r in rows)
    return dict(n=len(times),p95_ms=times[math.ceil(.95*len(times))-1],max_ms=max(times),samples=rows)
cases=[line.split('|')[:2] for line in Path('evaluation/gold40.psv').read_text('utf-8-sig').splitlines()]
report={}
# Keep the original four requests comparable. Roman Telugu can reuse Telugu.
translations=[("COI-21A","Article 21A",lang) for lang in ("hi","ta","te","te-Latn")]
standard=[(code,q,"en") for code,q in cases]
for mode,inputs in [("citation",standard),("chat",standard),("detailed",translations),
                    ("scenarios",standard[:3])]:
    rows=[]
    for code,question,language in inputs:
        if mode=="citation":
            data,ms=request("laws/"+code)
            assert data["code"]==code and data["text"]
        else:
            data,ms=request("chat",dict(message=question,language=language,detailed=mode!="chat",save=False))
            assert code in data["reply"],(code,data["route"])
        rows.append(dict(code=code,language=language,ms=ms,route=data.get("route","lookup")))
    report[mode]=summary(rows)
    print(mode,len(rows),"p95 (ms)",report[mode]["p95_ms"],"max",report[mode]["max_ms"],flush=True)
    Path(".venv/performance.json").write_text(json.dumps(report,indent=2))
assert report["citation"]["max_ms"]<1000 and report["chat"]["p95_ms"]<6000
for mode in ("detailed","scenarios"):
    samples=report[mode]["samples"]
    fresh=[r for r in samples if r["route"] in ("model","model-transliterated")]
    print(mode,"fresh generations",len(fresh),"of",len(samples),flush=True)
    assert all(r in fresh or (r["language"]=="te-Latn" and r["route"]=="cached-transliterated")
               for r in samples), "Expected local generation. Restart the backend to clear translations and check Ollama."
    assert summary(fresh)["p95_ms"]<6000, f"{mode} generation exceeded the 6 s p95 target"
