"""Run the same public-law questions directly against local Ollama or through Nyaya.
No accounts or conversation history; only synthetic test questions."""
import json, time, sys, urllib.request, pathlib, re, statistics
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'evaluation'
OUT.mkdir(exist_ok=True)
APP='http://127.0.0.1:8086/api/'
OLLAMA='http://127.0.0.1:11434/api/'
CASES={
 'COI-21A': [
   'Under Article 21A, which children must get free and compulsory education?',
   'ఆర్టికల్ 21ఏ ప్రకారం ఏ వయసు పిల్లలకు ఉచిత నిర్బంధ విద్య అందాలి?',
   'Article 21A prakaram e vayasu pillalaki uchita vidya ivvali?'],
 'BNSS-38': [
   'Can I meet a lawyer throughout police interrogation after arrest?',
   'నన్ను అరెస్ట్ చేశారు. పోలీసుల విచారణ మొత్తం నా లాయర్ నాతో ఉండొచ్చా?',
   'Nannu arrest chesaru. Police vicharana mottam naa lawyer naatho undochha?'],
 'BNSS-179': [
   'I am a woman witness. Can the police make me go to the station for questioning?',
   'నేను మహిళా సాక్షిని. విచారణ కోసం నన్ను పోలీస్ స్టేషన్‌కి రావాలని బలవంతం చేయవచ్చా?',
   'Nenu mahila sakshini. Police station ki nannu rammani balavantham cheyocha?']
}
LANGS={'en':'simple English','te':'natural conversational Telugu, written with Telugu letters only. తెలుగులో మాత్రమే సమాధానం ఇవ్వండి.',
       'te-Latn':'Roman Telugu, Telugu words written with English letters. Use everyday Telugu grammar, e.g. "Mee prashnaku samadhanam". Do not answer in English or use Telugu script.'}

def request(url,body=None):
    req=urllib.request.Request(url,json.dumps(body).encode() if body else None,{'Content-Type':'application/json','X-Nyaya':'1'})
    with urllib.request.urlopen(req,timeout=225) as r:return json.load(r)

def run(model):
    app=model=='app'
    if app:
        CASES.update({
          'COI-14':['What does Article 14 guarantee?', 'ఆర్టికల్ 14 ప్రకారం సమానత్వం అంటే ఏమిటి?', 'Article 14 prakaram samanatvam ante enti?'],
          'COI-17':['What does Article 17 prohibit?', 'ఆర్టికల్ 17 ప్రకారం ఏం నిషేధించారు?', 'Article 17 prakaram em nishedhincharu?']})
    results=[]
    path=OUT/(model.replace(':','-')+'.json')
    for code,questions in CASES.items():
        law=request(APP+'laws/'+code)
        for (lang,style),q in zip(LANGS.items(),questions):
            t=time.monotonic()
            row={'source':code,'language':lang,'question':q}
            if app:
                resp=request(APP+'chat',dict(message=q,language='auto',save=False))
                answer=resp['reply']
                row['cited']=code+' ·' in answer and law['url'] in answer
                row['route']=resp.get('route')
                row['detected']=resp.get('language')
            else:
                prompt='Answer in '+style+' Give a direct answer in two short sentences. Use only this Indian statutory text, preserving all exceptions. Do not invent facts or links.\n'+law['text']
                resp=request(OLLAMA+'chat',dict(model=model,stream=False,think=False,keep_alive='5m',
                    messages=[dict(role='system',content=prompt),dict(role='user',content=q)],
                    options=dict(num_ctx=4096,num_predict=160,temperature=0,seed=42)))
                answer=resp['message']['content'].strip()
                row.update(stop=resp.get('done_reason'),tokens=resp.get('eval_count'),load_s=round(resp.get('load_duration',0)/1e9,2))
            row.update(seconds=round(time.monotonic()-t,2),answer=answer)
            results.append(row)
            path.write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
            print(code,lang,row['seconds'],answer[:60],flush=True)
    print(model,'median seconds',statistics.median(r['seconds'] for r in results))
if __name__=='__main__':run(sys.argv[1])
