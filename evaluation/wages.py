"""Synthetic wage questions through the HTTP API and visible citation controls."""
import os
from playwright.sync_api import sync_playwright, expect

url = 'http://127.0.0.1:' + os.getenv('NYAYA_TEST_PORT','8086')
cases = [
    ('te','నా జీతం ఇవ్వడం లేదు','జీతం','దరఖాస్తు'),
    ('hi','तीन महीने से मेरी सैलरी नहीं मिली','वेतन','आवेदन'),
    ('ta','எனக்கு மூன்று மாதங்களாக சம்பளம் கிடைக்கவில்லை','சம்பள','விண்ணப்பிக்கலாம்'),
    ('en','My employer has not paid my salary for three months','monthly wages','employee can apply'),
]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome')
    page=browser.new_page(viewport={'width':360,'height':800})
    page.add_init_script("localStorage.setItem('nyaya.welcome','1')")
    page.goto(url+'/#chat')
    def ask(q,mode):
        res=page.request.post(url+'/api/chat',headers={'X-Nyaya':'1'},
            data=dict(message=q,language=mode,save=False,context=[]))
        assert res.ok,res.status
        return res.json()
    for language,q,timing,claim in cases:
        field=page.locator('.composer textarea')
        field.fill(q)
        with page.expect_response('**/api/chat') as response:
            field.press('Enter')
        data=response.value.json()
        assert data['language']==language and data['route']=='summary',data
        answer=page.locator('article.assistant').last
        for text in (timing,claim,'17','45'):
            expect(answer).to_contain_text(text)
        for code,num in [('COW-17',9),('COW-45',20)]:
            link=answer.locator('a').filter(has_text=code).first
            href=link.get_attribute('href')
            assert href.startswith('https://www.labour.gov.in/') and href.endswith('#page='+str(num))
        assert page.evaluate('document.documentElement.scrollWidth')<=360
        verified=ask(q,'verified')
        assert verified['language']==language and 'COW-17' in verified['reply'],verified
        print('PASS wages',language,'chat, citations and verified source')
    for q in ('salary slip for a loan','minimum wages','salary tax','वेतन कटौती','குறைந்தபட்ச ஊதியம்','కనీస వేతనం'):
        assert 'COW-17' not in ask(q,'auto')['reply'],q
    print('PASS six unrelated wage queries')
    browser.close()
