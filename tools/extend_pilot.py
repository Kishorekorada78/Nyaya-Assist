"""Append checksum-verified pilot provisions to both central cache and DB."""
from expand import chunks,PILOT,ROOT,connect,extract,vectorize
import json
docs,rows=json.loads((ROOT/'central.jsonl').read_text())
manifest=json.loads((ROOT/'manifest.json').read_text(encoding='utf8'))
new=[]
for key in ('mva','lsa'):
 doc=PILOT[key]
 for r in extract(key,doc):
  if r[2] in doc['anchors']:
   assert r[4]==doc['anchors'][r[2]],r[:5]
   print(r[0],r[4],len(r[5]),r[5][:52],flush=True)
   new.append(r)
 docs[key]=manifest[key]=doc
existing={r[0] for r in rows}
rows.extend(r for r in new if r[0] not in existing)
with connect() as db:
 for r in new:
  res=db.execute('insert into legal_sections values (%s,%s,%s,%s,%s,%s,%s) on conflict(code) do nothing',r)
  if not res.rowcount:
   assert db.execute('select body from legal_sections where code=%s',(r[0],)).fetchone()[0]==r[5]
   continue
  cs=list(chunks([r]))
  for (code,pos,text,prompt,h),v in zip(cs,vectorize([c[3] for c in cs])):
   db.execute("insert into legal_chunks values (%s,%s,%s,to_tsvector('english',%s),%s::vector)",(code,pos,text,prompt+' '+text,v))
for name,data in [('central.jsonl',[docs,rows]),('manifest.json',manifest)]:
 p=ROOT/name
 tmp=p.with_suffix('.pending')
 tmp.write_text(json.dumps(data,ensure_ascii=name!='manifest.json',indent=1 if name=='manifest.json' else None),encoding='utf8')
 tmp.replace(p)
