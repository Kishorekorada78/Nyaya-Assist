import json, os, re, hashlib, urllib.request
from pathlib import Path
import psycopg

ROOT = Path(__file__).resolve().parents[1] / "legal"
DOCS = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
MODEL = "all-minilm:22m"

def connect():
    return psycopg.connect(host="127.0.0.1", port=55432, dbname="nyaya", user="nyaya_app",
        password=os.environ["NYAYA_DB_PASSWORD"], connect_timeout=4)

def embed(texts):
    data = json.dumps(dict(model=MODEL,input=texts,truncate=False)).encode()
    req = urllib.request.Request("http://127.0.0.1:11434/api/embed",data,{"Content-Type":"application/json"})
    with urllib.request.urlopen(req,timeout=180) as response:
        vectors=json.load(response)["embeddings"]
    if len(vectors)!=len(texts) or any(len(v)!=384 for v in vectors):
        raise ValueError("Unexpected embedding dimensions")
    return [json.dumps(v,allow_nan=False) for v in vectors]

def extract(key, doc):
    from pypdf import PdfReader
    path = ROOT / (key+".pdf")
    if not path.exists():
        with urllib.request.urlopen(doc["url"],timeout=50) as response:
            raw=response.read()
        if hashlib.sha256(raw).hexdigest().upper()!=doc["sha256"]:
            raise ValueError("Source changed. Review and update the manifest first.")
        path.write_bytes(raw)
    if hashlib.sha256(path.read_bytes()).hexdigest().upper()!=doc["sha256"]:
        raise ValueError("Source checksum mismatch: "+key)
    r=PdfReader(path)
    # Only use body pages. Exclude contents pages, running headers and page numbers.
    text=""
    offsets={}
    for page in range(doc["start"],doc["end"]+1):
        offsets[page]=len(text)
        part=r.pages[page-1].extract_text()
        part=re.sub(r"(?m)^\s*\d+\s*$|_{5,}|^.*THE GAZETTE OF INDIA EXTRAORDINARY.*$","",part)
        text+=part+"\n"
    for num,title in doc["sections"].items():
        following={"194B":"194C","194D":"194E","194E":"194F","134":"134A","134A":"135"}.get(num) or str(int(num)+1)
        def marker(section,offset=0):
            match=re.compile(r"(?m)^[ \t]*(?:[\d²³]+\[)?"+section+r"\s*\.").search(text,offset)
            if not match:raise ValueError(key+" missing section "+section)
            return match.start()
        a=marker(num,offsets.get(doc.get("anchors",{}).get(num),0))
        b=marker(following,a+1)
        page=max(i for i,pos in offsets.items() if pos<=a)
        body=" ".join(text[a:b].split())
        if len(body)<65:raise ValueError("Empty section "+num)
        yield (key.upper()+"-"+num,key,num,title,page,body,doc["sha256"])

if __name__=='__main__':
    from publish import publish
    publish()

