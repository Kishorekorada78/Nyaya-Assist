"""Exercise the endpoint without opening a physical audio device."""
import io,json,os,urllib.request,wave
from urllib.error import HTTPError
url='http://127.0.0.1:'+os.getenv("NYAYA_TEST_PORT","8086")+'/api/speak'
def speak(lang,text):
    body=json.dumps(dict(language=lang,text=text)).encode()
    req=urllib.request.Request(url,body,{'Content-Type':'application/json','X-Nyaya':'1'})
    with urllib.request.urlopen(req,timeout=16) as response:
        assert response.headers['Content-Type'].startswith('audio/wav')
        return response.read()
for lang,text in [('en','Check the original document.'),('te','అసలు పత్రాన్ని తనిఖీ చేయండి.'),('hi','मूल दस्तावेज़ जाँचें।'),('ta','மூல ஆவணத்தை சரிபார்க்கவும்.')]:
    with wave.open(io.BytesIO(speak(lang,text))) as wav:
        n=wav.getnframes()
        assert n>wav.getframerate()//3 and wav.getnchannels()==1
        assert len(set(wav.readframes(n)))>32
        print('PASS WAV',lang,n,wav.getframerate())
for lang,text in [('xx','invalid'),('te',''),('en','t'*701)]:
    try:speak(lang,text)
    except HTTPError as e:assert e.code==400
    else:raise AssertionError('Invalid audio accepted')
