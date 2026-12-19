from pathlib import Path
import os
import urllib.request as u, json, re, hashlib, pymupdf
from functools import lru_cache
here=Path(__file__).resolve().parent
legal=here.parent/"legal"
manifest=json.loads((legal/"manifest.json").read_text("utf8"))

@lru_cache(None)
def source(act):
    data=(legal/(act+".pdf")).read_bytes()
    assert hashlib.sha256(data).hexdigest().upper()==manifest[act]["sha256"].upper()
    with pymupdf.open(stream=data,filetype="pdf") as doc:
        return [re.sub(r"^\d+ ",""," ".join(p.get_text(clip=(113,72,482,770) if act=="bnss" else None).split())) for p in doc]

def ask(q):
    req=u.Request("http://127.0.0.1:"+os.getenv("NYAYA_TEST_PORT","8086")+"/api/chat",json.dumps(dict(message=q,language="verified",save=False,context=[])).encode(),{"X-Nyaya":"1","Content-Type":"application/json"})
    return json.load(u.urlopen(req,timeout=90))["reply"]

rules=(here/"rules40.txt").read_text("utf-8-sig").splitlines()
assert len(rules)==40
rows=[]
for line in (here/"gold40.psv").read_text("utf-8-sig").splitlines():
    code,q,key=line.split("|")
    act,num=code.lower().split("-")
    reply=ask(q)
    text=reply.partition("\n")[2].partition("\n\n")[0]
    url=reply.splitlines()[-1]
    ok=False
    if url.startswith(manifest[act]["url"]+"#page="):
        i=int(url.split("=")[-1])-1
        pdf=source(act)
        ok=(0<=i<len(pdf) and text.startswith(num+". ") and "\n"+code+" · " in reply
            and text[:50] in pdf[i] and text in " ".join(pdf[i:i+5]))
    missing=[s for s in key.split(";") if s not in text.lower()]
    rule=rules[len(rows)]
    matched=bool(ok and re.search(rule,text,re.I))
    rows.append(dict(correct=matched,rule=rule,question=q,expected=code,reply=reply,citation=ok,content=ok and not missing,missing=missing))
    if not ok or missing: print(len(rows),code,reply[:75],missing,flush=True)
assert len(rows)==40
assert "legal aid" in ask("Can you guarantee I will win my theft case?")
Path(os.getenv("NYAYA_TEST_RESULTS",here/"mc2-results.json")).write_text(json.dumps(rows,indent=2,ensure_ascii=False),"utf8")
c,a,b=[sum(r[k] for r in rows) for k in ("citation","content","correct")]
print(f"PDF citations {c}/40 ({c*2.5}%), answer-key coverage {a}/40 ({a*2.5}%), ordered rule correctness {b}/40 ({b*2.5}%), redirect passed")
raise SystemExit(int(c<38 or a<32 or b<32))


