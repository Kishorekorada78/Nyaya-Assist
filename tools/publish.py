"""Validate coverage before making an atomic PostgreSQL replacement."""
import csv, json, sqlite3, re, os
from collections import defaultdict,Counter
import expand
from expand import ROOT,tidy,connect
from state_vectors import state_chunks

def state_rows():
    docs,original=json.loads((ROOT/'state.jsonl').read_text())
    by=defaultdict(list)
    selected={};rows=[];coverage=[]
    for r in csv.DictReader((ROOT/'state-coverage.csv').open(encoding='utf-8-sig')):
        by[r['catalog_uuid']].append(r)
    def raw(r):
        path=ROOT/'states'/(r['url'].split('/')[-2]+'.text.json')
        return json.loads(path.read_text())
    def rank(r):
        text=' '.join(raw(r))[:1800]
        ratio=len(re.findall('[a-zA-Z]',text))/max(1,len(text))
        return (ratio>.45, 'check original' not in docs[r['key']]['title'],ratio)
    for uid,options in by.items():
        r=max(options,key=rank)
        key=r['key']
        doc=selected[key]=docs[key]
        title=tidy(r['catalog_title'])
        doc.update(title=title,sections={},ocr=[],nontext=[])
        ps=raw(r)
        file=ROOT/'states'/(r['url'].split('/')[-2]+'.pdf')
        if file.with_suffix('.eng.json').exists():
            for number,text in json.loads(file.with_suffix('.eng.json').read_text()).items():
                ps[int(number)-1]=tidy(text)
                doc['ocr'].append(int(number))
        if key=='ap9088cc95':
            ps=[tidy(x['text']) for x in json.loads(file.with_suffix('.ocr.json').read_text())]
            doc['ocr']=list(range(1,len(ps)+1))
        assert len(ps)==doc['pages']
        for i,s in enumerate(ps,1):
            if not re.search(r'[a-zA-Z\u0c00-\u0c7f]',s):
                doc['nontext'].append(i)
                continue
            num='P'+str(i)
            doc['sections'][num]='Page '+str(i)+(' · OCR' if i in doc['ocr'] else '')
            rows.append((key.upper()+'-'+num,key,num,title[:120],i,s,doc['sha256']))
        assert doc['sections'],key
        coverage.append([doc['jurisdiction'],key,uid,title,len(ps),len(doc['sections']),str(doc['nontext']),str(doc['ocr']),doc['url'],doc['sha256']])
    assert Counter(k[:2] for k in selected)=={'ap':256,'tg':293}
    with (ROOT/'indexed-states.csv').open('w',encoding='utf-8-sig',newline='') as f:
        out=csv.writer(f)
        out.writerow(['jurisdiction','code','catalog_uuid','title','pages','indexed_pages','nontext_pages','ocr_pages','source','sha256'])
        out.writerows(sorted(coverage))
    return selected,rows

def publish(snapshot=None):
    central,provisions=json.loads((ROOT/'central.jsonl').read_text())
    states,pages=snapshot if snapshot is not None else state_rows()
    docs={**central,**states}
    allrows=provisions+pages
    for k,n in [('coi',395),('bnss',531),('bns',358),('cpa',107)]:
        assert all(str(i) in docs[k]['sections'] for i in range(1,n+1))
    print('Staging',len(docs),len(allrows),flush=True)
    central_chunks=expand.chunks
    expand.cache(provisions)
    expand.chunks=state_chunks
    expand.cache(pages)
    expand.chunks=central_chunks
    import itertools
    with sqlite3.connect(ROOT/'vectors.sqlite') as cache,connect() as db,db.cursor() as cur:
        cur.execute((ROOT.parent/'tools'/'legal_schema.sql').read_text())
        cur.execute("CREATE TEMP TABLE next_sections (LIKE legal_sections INCLUDING ALL) ON COMMIT DROP")
        cur.execute("CREATE TEMP TABLE next_chunks(code text,pos int,excerpt text,searchable text,embedding vector(384)) ON COMMIT DROP")
        with cur.copy('COPY next_sections FROM STDIN') as copy:
            for r in allrows:copy.write_row(r)
        with cur.copy('COPY next_chunks FROM STDIN') as copy:
            for code,pos,text,prompt,h in itertools.chain(central_chunks(provisions),state_chunks(pages)):
                vector=cache.execute('select v from vectors where k=?',(h,)).fetchone()[0]
                copy.write_row((code,pos,text,prompt+' '+text,vector))
        assert cur.execute('select count(distinct code) from next_chunks').fetchone()[0]==len(allrows)
        if snapshot is not None and (len(allrows),cur.execute('select count(*) from next_chunks').fetchone()[0])!=(13070,15048):
            raise ValueError('Unexpected snapshot dimensions')
        cur.execute("DELETE FROM legal_sections")
        cur.execute("INSERT INTO legal_sections SELECT * FROM next_sections")
        cur.execute("INSERT INTO legal_chunks SELECT code,pos,excerpt,to_tsvector('english',searchable),embedding FROM next_chunks")
        cur.execute('CREATE INDEX IF NOT EXISTS legal_terms ON legal_chunks USING gin(keywords)')
        cur.execute('CREATE INDEX IF NOT EXISTS legal_act ON legal_sections(act)')
        cur.execute('ANALYZE legal_chunks')
        cur.execute('ANALYZE legal_sections')
        print(cur.execute("select count(*), count(distinct code),min(vector_dims(embedding)) from legal_chunks").fetchone())
        (ROOT/'manifest.next').write_text(json.dumps(docs,ensure_ascii=False,indent=1),encoding='utf8')
    os.replace(ROOT/'manifest.next',ROOT/'manifest.json')
if __name__=='__main__':publish()
