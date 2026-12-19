import csv, hashlib, subprocess, concurrent.futures, pathlib, re
root=pathlib.Path(__file__).resolve().parents[1]/'legal'
def fingerprint(data):
    import pymupdf
    h=hashlib.sha256()
    with pymupdf.open(stream=data,filetype='pdf') as pdf:
        for page in pdf:
            h.update(hashlib.sha256(page.get_text().encode('utf8')).digest())
            pix=page.get_pixmap()
            h.update(f'{pix.width}x{pix.height}:'.encode())
            h.update(hashlib.sha256(pix.samples).digest())
    return h.hexdigest()

def reviewed(key,data):
    import json
    known=json.loads((root/'state-revisions.json').read_text())
    if key not in known:return False
    rev=known[key]
    return (hashlib.sha256(data).hexdigest().upper()==rev['sha256'] or
            fingerprint(data)==rev['pages_sha256'])

def download(r):
    url=r['source']
    if not re.fullmatch(r'https://indiacode.gov.in/server/api/core/bitstreams/[a-f0-9-]+/content',url):raise ValueError(url)
    p=root/'states'/(url.split('/')[-2]+'.pdf')
    try:
        data=p.read_bytes() if p.exists() else subprocess.check_output(['curl.exe','--proto','=https','-fsSL','--max-time','90','--retry','2',url])
        digest=hashlib.sha256(data).hexdigest().upper()
        if digest!=r['sha256']:
            import pymupdf, json
            # India Code stamps some PDFs again on delivery. Never accept a
            # changed snapshot silently, even when two renderings agree.
            if not reviewed(r['code'],data):
                other=subprocess.check_output(['curl.exe','--proto','=https','-fsSL','--max-time','90','--retry','2',url])
                with pymupdf.open(stream=data,filetype='pdf') as a,pymupdf.open(stream=other,filetype='pdf') as b:
                    if len(a)!=int(r['pages']) or len(a)!=len(b) or any(x.get_text()!=y.get_text() or x.get_pixmap().digest!=y.get_pixmap().digest for x,y in zip(a,b)):
                        raise ValueError('inconsistent pages')
                    print(r['code'],digest,len(a),a[0].get_text()[:120],flush=True)
                p.with_suffix('.candidate').write_bytes(data)
                raise ValueError('review candidate before accepting')
        if not p.exists():p.write_bytes(data)
        return True
    except Exception as e:print(r['code'],e,flush=True);return False
if __name__=='__main__':
    (root/'states').mkdir(exist_ok=True)
    with (root/'indexed-states.csv').open(encoding='utf-8-sig') as f: rows=list(csv.DictReader(f))
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        passed=sum(pool.map(download,rows))
    print('verified',passed,len(rows))
    if passed!=len(rows):raise SystemExit(1)
