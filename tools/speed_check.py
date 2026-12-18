from model_eval import request,APP,OUT
import time,sys,json
rows=[]
for q in ['Can someone secretly taking my bag count as theft?', 'ఆర్టికల్ 17 ప్రకారం అంటరానితనం చట్టబద్ధమా?', 'Naa phone theft ayindi. Theft ante enti?', 'Is untouchability allowed under Article 17?', 'దొంగతనం అంటే ఏమిటి?', 'Article 17 prakaram antaranitanam anumatinchara?']:
 t=time.monotonic()
 r=request(APP+'chat',dict(message=q,language='auto',save=False))
 rows.append(dict(q=q,s=round(time.monotonic()-t,2),**r))
 (OUT/('speed-'+sys.argv[1]+'.json')).write_text(json.dumps(rows,ensure_ascii=False,indent=1),encoding='utf8')
 print(rows[-1]['s'],r['route'],flush=True)
