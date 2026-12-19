"""Use the checked-in page selection, without re-ranking the current online catalog."""
import hashlib, json, sys
from expand import ROOT, tidy
from pages_state import collect_pages
from state_vectors import state_chunks
import expand, publish

def snapshot():
    docs=json.loads((ROOT/'manifest.json').read_text(encoding='utf8'))
    from restore_states import reviewed
    states={k:d for k,d in docs.items() if k.startswith(('ap','tg'))}
    if len(states)!=549: raise ValueError('Incomplete state catalog')
    rows=[]
    for key,d in states.items():
        file=ROOT/'states'/(d['url'].split('/')[-2]+'.pdf')
        digest=hashlib.sha256(file.read_bytes()).hexdigest().upper()
        if digest!=d['sha256']:
            if not reviewed(key,file.read_bytes()):raise ValueError('Unreviewed change '+key)
            d.update(sha256=digest,retrieved='2026-12-19',archive_match=False)
        pages=json.loads(file.with_suffix('.text.json').read_text())
        if len(pages)!=d['pages']:raise ValueError(key)
        if key=='ap9088cc95':
            pages=[tidy(x['text']) for x in json.loads(file.with_suffix('.ocr.json').read_text())]
        elif d['ocr']:
            for n,t in json.loads(file.with_suffix('.eng.json').read_text()).items():
                pages[int(n)-1]=tidy(t)
        for num in d['sections']:
            i=int(num[1:])
            text=pages[i-1]
            if not text.strip():raise ValueError((key,i))
            rows.append((key.upper()+'-'+num,key,num,d['title'][:120],i,text,digest))
    if len(rows)!=11331:raise ValueError(len(rows))
    return states,rows

if __name__=='__main__':
    collect_pages()
    states,rows=snapshot()
    if '--cache' in sys.argv:
        expand.chunks=state_chunks
        expand.cache(rows)
    else:
        publish.publish((states,rows))
