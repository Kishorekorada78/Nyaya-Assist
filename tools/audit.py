"""Run from project root after database.ps1. Gold labels never enter chat requests."""
from model_eval import request, APP, OUT
import json,sys,time,statistics
def cases():
 if mode.startswith('retrieval-holdout'):
  for i,row in enumerate((OUT/'holdout.psv').read_text(encoding='utf-8-sig').splitlines()):
   code,q=row.split('|')
   yield dict(id=i+1,lang=['en','te','te-Latn'][i//10],q=q,expected=code,primary=True)
  return
 for i,line in enumerate((OUT/'questions.psv').read_text(encoding='utf-8-sig').strip().splitlines()):
  code,*queries=line.split('|')
  assert len(queries)==3
  for j,q in enumerate(queries):
   yield dict(id=i+1,lang=['en','te','te-Latn'][j],q=q,expected=code,primary=i%3==j)
mode=sys.argv[1]
if mode not in {'final','all','recheck','exclusion','preview'} and not mode.startswith('retrieval-'):raise ValueError('Unknown benchmark mode')
if '/' in mode or chr(92) in mode:raise ValueError('Invalid name')
if mode.startswith('retrieval'):
 from legal_mcp import search_laws
p=OUT/(mode+'.jsonl')
existing=[json.loads(x) for x in p.read_text(encoding='utf8').splitlines()] if p.exists() else []
done={(x['id'],x['lang']) for x in existing if 'error' not in x}
with p.open('a',encoding='utf8') as f:
 for x in cases():
  if (x['id'],x['lang']) in done: continue
  t=time.perf_counter()
  try:
   if mode.startswith('retrieval'):
    x['hits']=[h['code'] for h in json.loads(search_laws(x['q']))]
   elif mode=='preview':
    if not x['primary']:continue
    r=request(APP+'preview',dict(message=x['q']))
    x.update(hits=[r['code']] if r.get('code') else [],url=r.get('url'))
   else:
    if mode=='exclusion' and x['id']!=43:continue
    if mode=='recheck' and x['id'] not in (11,17,29,43,72):continue
    if not x['primary'] and mode!='all':continue
    r=request(APP+'chat',dict(message=x['q'],language='auto',save=False))
    answer,_,refs=r['reply'].partition('\n\nSources ·')
    x.update(route=r['route'],detected=r['language'],answer=answer,hits=[line.split(' · ')[0] for line in refs.splitlines() if ' · PDF p. ' in line],refs=refs)
  except Exception as e:x['error']=str(e)
  x['seconds']=round(time.perf_counter()-t,3)
  print(json.dumps(x,ensure_ascii=False),file=f,flush=True)
  if 'error' in x:raise RuntimeError(x)
  if x['id']%10==0 and x['primary']:print(x['id'],x['seconds'],flush=True)
