"""Collect public India Code records and their ORIGINAL PDFs, with resumable local caching."""
from pathlib import Path
import hashlib,json,subprocess,time,concurrent.futures as cf
from urllib.parse import urlparse
ROOT=Path(__file__).resolve().parents[1]/'legal'/'states'
ROOT.mkdir(exist_ok=True)
API='https://indiacode.gov.in/server/api/'
STATES={"ap":"42473c6a-4519-4ba0-b3cf-48c944e4df4d","tg":"054717c0-5b42-4260-905b-1549c82885af"}
def fetch(url,path):
    if path.exists():return path.read_bytes()
    assert urlparse(url).hostname=='indiacode.gov.in'
    for retry in range(3):
        r=subprocess.run(['curl.exe','-fsSL','--proto','=https','--max-time','50','--connect-timeout','10',url],capture_output=True)
        if not r.returncode and r.stdout.startswith((b'{',b'%PDF')):
            path.write_bytes(r.stdout)
            return r.stdout
        time.sleep(2**retry)
    raise ValueError('download unavailable')
def catalog(state):
    entries={}
    for page in range(30):
        u=API+f'discover/search/objects?scope={STATES[state]}&size=50&page={page}'
        d=json.loads(fetch(u,ROOT/f'{state}-{page}.json'))['_embedded']['searchResult']
        for rec in d['_embedded']['objects']:
            obj=rec['_embedded']['indexableObject']
            def meta(field):return obj['metadata'].get('dc.identifier.'+field,[{'value':''}])[0]['value']
            uid=obj['uuid']
            entries[uid]=dict(uuid=uid,title=obj['name'],state=state,act_id=meta('act_id'),repealed=meta('repealed'),collection=meta('collection'),state_name=meta('state_name'))
        print(state,page,len(entries),d['page']['totalElements'],flush=True)
        if page+1>=d['page']['totalPages']:break
    (ROOT/(state+'.json')).write_text(json.dumps(list(entries.values()),indent=1),encoding='utf8')
if __name__=='__main__':
    with cf.ThreadPoolExecutor(2) as pool:list(pool.map(catalog,STATES))

