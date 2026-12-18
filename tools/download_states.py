import concurrent.futures as cf, json,hashlib,time,httpx,threading
from state_data import API,STATES,ROOT
from pathlib import Path
local=threading.local()
def get(endpoint,name):
    path=ROOT/name
    if path.exists():return path.read_bytes()
    if not hasattr(local,'client'):
        local.client=httpx.Client(timeout=40,follow_redirects=True)
    for retry in range(3):
        try:
            r=local.client.get(API+endpoint)
            r.raise_for_status()
            if not r.content.startswith((b'{',b'%PDF')):raise ValueError('unexpected file')
            path.write_bytes(r.content)
            return r.content
        except Exception as e:
            if retry==2:raise
            time.sleep(3**retry)
def collect(record):
    uid=record['uuid']
    record['files']=[]
    try:
        d=json.loads(get('core/items/'+uid+'/bundles?embed=bitstreams',uid+'.json'))
        for bundle in d['_embedded']['bundles']:
            if bundle['name']!='ORIGINAL':continue
            data=bundle['_embedded']['bitstreams']
            for f in data.get('_embedded',{}).get('bitstreams',[]):
                if not f['name'].lower().endswith('.pdf'):continue
                path='core/bitstreams/'+f['uuid']+'/content'
                filename=f['uuid']+'.pdf'
                body=get(path,filename)
                if not body.startswith(b'%PDF') or b'%%EOF' not in body[-5000:]:
                    raise ValueError('Invalid PDF')
                checksum=f['checkSum']
                # The public server supplies IndiaCode-stamped copies whose bytes differ from the archive.
                match=hashlib.new(checksum['checkSumAlgorithm'].lower().replace('-',''),body).hexdigest()==checksum['value'].lower()
                record['files'].append(dict(file=filename,name=f['name'],url=API+path,sha256=hashlib.sha256(body).hexdigest().upper(),archive_match=match))
        if not record['files']:record['error']='no original PDF'
    except Exception as e:record['error']=str(e)[:150] or type(e).__name__
    time.sleep(.05)
    return record
if __name__=='__main__':
    rows=[json.loads((ROOT/(k+'.json')).read_text()) for k in STATES]
    inputs=sorted(rows[0]+rows[1],key=lambda r:r['uuid'])
    with cf.ThreadPoolExecutor(4) as pool, (ROOT/'downloads.jsonl').open('w',encoding='utf8') as out:
        for i,r in enumerate(pool.map(collect,inputs)):
            print(json.dumps(r),file=out,flush=True)
            if i%20==0:print(i,r.get('error','ok'),flush=True)

