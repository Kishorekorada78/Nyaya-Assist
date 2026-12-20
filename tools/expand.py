"""Rebuild the public legal corpus independently of account data."""
import re,hashlib,json,sys,sqlite3,time,os,logging
from pathlib import Path
import pymupdf
from corpus import ROOT,embed,connect,extract,MODEL
logging.getLogger("pypdf").setLevel(logging.ERROR)
pymupdf.TOOLS.mupdf_display_errors(False)
PILOT=json.loads((ROOT/'pilot.json').read_text(encoding='utf8'))
CENTRAL={"coi":"https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf","cpa":"https://consumeraffairs.gov.in/public/upload/files/CP%20Act%202019_1732700731.pdf"}
def sha(b):return hashlib.sha256(b).hexdigest().upper()
def tidy(s):return ' '.join(s.replace('\x00',' ').split())
def pages(path):
    with pymupdf.open(path) as pdf:
        return [p.get_text().replace('\x00',' ') for p in pdf]
def make(key,d,num,title,page,body):
    num=str(num)
    assert num not in d['sections'], (key,num)
    d['sections'][num]=tidy(title)[:130]
    return (key.upper()+'-'+num,key,num,d['sections'][num],page,tidy(body),d['sha256'])
def central():
    docs={}
    rows=[]
    for k,title,first,last,total in [('bnss','',1,157,531),('bns','',14,108,358),('coi','Constitution of India (10 September 2026)',33,283,395),('cpa','Consumer Protection Act, 2019',1,40,107)]:
        path=ROOT/(k+'.pdf')
        raw=path.read_bytes()
        ps=pages(path)
        d=docs[k]=dict(title=title or PILOT[k]['title'],url=CENTRAL.get(k) or PILOT[k]['url'],sha256=sha(raw),sections={},retrieved='2026-12-17',jurisdiction='India',pages=len(ps))
        seq=[]
        text=''
        expected=1
        for i in range(first,last+1):
            part=re.sub(r"(?m)^ *(?:\d+|THE GAZETTE OF INDIA EXTRAORDINARY|THE CONSTITUTION OF INDIA|[Ss][Ee][Cc]\. 1\]|\[PART II—|_{4,}) *$","",ps[i-1])
            if k=='coi' and i==142:part='238. '+part
            for m in re.finditer(r'(?m)^ *(?:[\uf02a*]*\d*\*?\[|[\uf02a*]*)?(\d{1,4}-?[A-Z]{0,4}) *\.',part):
                num=m[1].replace('-','')
                if k=='coi':num={'731D':'31D','132A':'32A','4268A':'268A','3329A':'329A','3359A':'359A'}.get(num,num)
                n=int(re.match(r'\d+',num)[0])
                if num.isnumeric():
                    if n!=expected:continue
                    expected+=1
                elif k!='coi' or n!=expected-1:
                    raise ValueError((num,expected,k,i))
                seq.append((num,i,len(text)+m.start()))
            text+=part+'\n'
        assert expected==total+1,(k,expected,seq[-2:])
        if k=='coi':rows.append(make(k,d,'PRE','Preamble',32,ps[31]))
        for idx,(num,page,a) in enumerate(seq):
            b=seq[idx+1][2] if idx+1<len(seq) else len(text)
            body=tidy(text[a:b])
            name=re.sub(r'^.*?\.\s*(?:\(1\)\s*)?','',body,count=1).split('—')[0][:96]
            name=PILOT.get(k,{}).get('sections',{}).get(num,name)
            if num=='238' and k=='coi':name='Part VII omitted'
            assert len(body)>24,(k,num,body)
            rows.append(make(k,d,num,name,page,body))
        if k in ('coi','bnss'):
            starts=[284,294,300,304,307,311,341,356,358,376,380,381,382,401,402] if k=='coi' else [158,190]
            for i in range(last+1,len(ps)+1):
                j=sum(i>=start for start in starts)
                name=f'Schedule {j}' if j<=12 else f'Appendix {j-12}'
                rows.append(make(k,d,'P'+str(i),name+f' · PDF page {i}',i,ps[i-1]))
        print(k,len(seq),len(d['sections']),flush=True)
    for k in ['mva','lsa']:
        docs[k]=PILOT[k]
        rows.extend(extract(k,PILOT[k]))
    spec=json.loads((ROOT/'snapshot.json').read_text(encoding='utf8'))['cow']
    file=ROOT/'cow.pdf'
    if sha(file.read_bytes())!=spec['sha256']:raise ValueError('Code on Wages PDF changed')
    ps=pages(file)
    d=docs['cow']=dict(**spec,title='Code on Wages, 2019',sections={},pages=len(ps),jurisdiction='India',retrieved='2026-12-20')
    for n,page,title in [(17,9,'Time limit for payment of wages'),(45,20,'Claims under Code and procedure thereof')]:
        text=tidy(ps[page-1])
        start=text.index(f'{n}. (1) ')
        end=text.index(f' {n+1}. ',start)
        rows.append(make('cow',d,n,title,page,text[start:end]))
    return docs,rows

def chunks(rows):
    for code,key,num,title,page,body,digest in rows:
        words=body.split()
        pos=0
        while pos<len(words):
            stop=min(pos+140,len(words))
            while stop-pos>5 and len(' '.join(words[pos:stop]))>820:stop-=5
            chunk=' '.join(words[pos:stop])
            prompt=title[:72]+' | '+chunk
            yield code,pos,chunk,prompt,sha((MODEL+prompt).encode())
            if stop==len(words):break
            pos=max(pos+1,stop-18)

def vectorize(texts):
    try:return embed(texts)
    except Exception as exc:
        if len(texts)>1 and getattr(exc,'code',0) in (400,500):
            mid=len(texts)//2
            return vectorize(texts[:mid])+vectorize(texts[mid:])
        if len(texts)==1 and getattr(exc,'code',0) in (400,500) and len(texts[0])>150:
            s=texts[0]
            v=vectorize([s[:len(s)//2],s[len(s)//2:]])
            return [json.dumps([(a+b)/2 for a,b in zip(*map(json.loads,v))])]
        raise
def cache(rows):
    with sqlite3.connect(ROOT/'vectors.sqlite',timeout=60) as db:
        db.execute('create table if not exists vectors(k text primary key,v text)')
        todo={h:t for _,_,_,t,h in chunks(rows) if not db.execute('select 1 from vectors where k=?',(h,)).fetchone()}
        print('pending',len(todo),flush=True)
        pairs=list(todo.items())
        for i in range(0,len(pairs),32):
            ids,texts=zip(*pairs[i:i+32])
            vectors=vectorize(texts)
            db.executemany('insert or replace into vectors values (?,?)',zip(ids,vectors))
            db.commit()
            if i%320==0:print('embedded',i+len(ids),flush=True)
if __name__=='__main__':
    docs,rows=central()
    (ROOT/'central.jsonl').write_text(json.dumps([docs,rows]),encoding='utf8')
    cache(rows)

