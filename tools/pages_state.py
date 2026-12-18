"""Extract public India Code PDF pages. Preserve each attachment's identity separately."""
from expand import ROOT,sha,pages,tidy
import json, re,sys
from pathlib import Path
from collections import Counter
DIR=ROOT/'states'
def tokens(s):
    return set(re.findall('[a-z]{3,}',s.lower()))-set('the act and for pradesh andhra telangana state'.split())
def collect_pages():
    seen=set()
    for p in DIR.glob('*.pdf'):
        destination=p.with_suffix('.text.json')
        if destination.exists():continue
        try:
            ps=[tidy(s.replace('IndiaCode',' ')) for s in pages(p)]
            destination.write_text(json.dumps(ps),encoding='utf8')
        except Exception as e:print('failed',p,type(e).__name__)
def sections():
    catalog=[json.loads(r) for r in (DIR/'downloads.jsonl').read_text(encoding='utf8').splitlines()]
    assert len(catalog)==549
    docs={};rows=[];issues=[];report=[]
    for record in catalog:
        if 'error' in record:issues.append([record['uuid'],record['error']])
        for file in record['files']:
            p=DIR/file['file']
            if sha(p.read_bytes())!=file['sha256']:raise ValueError('Modified: '+str(p))
            ps=json.loads(p.with_suffix('.text.json').read_text())
            key=record['state']+p.stem[:8]
            assert key not in docs
            title=tidy(record['title'])
            first=tidy(' '.join(ps[:2]))[:1200]
            words=tokens(title)
            overlap=len(words&tokens(first))/max(len(words),1)
            if overlap<.58:
                issues.append([key,'check title',title,first[:140]])
                title=file['name']+' · check original'
            d=docs[key]=dict(title=title,url=file['url'],pages=len(ps),sha256=file['sha256'],
                retrieved='2026-12-17',jurisdiction=record['state_name'],item=record['uuid'],sections={},archive_match=file['archive_match'])
            for i,s in enumerate(ps,1):
                if len(re.findall('[a-zA-Z]',s))<12:
                    issues.append([key,'sparse',i,len(s)])
                    continue
                num='P'+str(i)
                d['sections'][num]='Page '+str(i)
                rows.append((key.upper()+'-'+num,key,num,title[:120],i,s,file['sha256']))
            report.append([key,record['uuid'],record['state_name'],record['title'],file['name'],len(ps),len(d['sections']),file['url'],file['sha256'],file['archive_match']])
    import csv
    with (ROOT/'state-coverage.csv').open('w',encoding='utf-8-sig',newline='') as f:
        c=csv.writer(f)
        c.writerow(['key','catalog_uuid','state','catalog_title','filename','pages','indexed_pages','url','sha256','archive_match'])
        c.writerows(report)
    (ROOT/'issues.json').write_text(json.dumps(issues,ensure_ascii=False,indent=1),encoding='utf8')
    print(len(docs),len(rows),Counter(i[1] for i in issues))
    (ROOT/'state.jsonl').write_text(json.dumps([docs,rows]),encoding='utf8')
if __name__=='__main__':
    collect_pages()
    if 'build' in sys.argv:sections()

