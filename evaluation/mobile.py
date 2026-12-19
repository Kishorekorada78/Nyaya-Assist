"""Four locales on a 360 px emulated viewport. Checks offline audio playback."""
import os
from playwright.sync_api import sync_playwright
url="http://127.0.0.1:"+os.getenv("NYAYA_TEST_PORT","8086")+"/"
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome",headless=True)
    for lang,question in [('en','Police refused my FIR'),('te','పోలీసులు FIR నమోదు చేయలేదు'),('hi','पुलिस एफआईआर दर्ज नहीं कर रही'),('ta','காவல் நிலையம் FIR பதிவு செய்ய மறுக்கிறது')]:
        page=browser.new_page(viewport={'width':360,'height':800})
        page.set_default_timeout(9000)
        page.add_init_script("window.spoken=[];const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){this.addEventListener('playing',()=>window.spoken.push(this.src));return play.call(this)};speechSynthesis.getVoices=()=>[]")
        page.goto(url+'#chat')
        dialog=page.locator('dialog[open]')
        dialog.locator('select').select_option(lang)
        for i in range(3):
            assert str(i+1)+' / 3' in dialog.inner_text()
            dialog.locator('button').last.click()
        page.wait_for_function("localStorage.getItem('nyaya.welcome')==='1'")
        for route in ['home','login','register','forgot','chat/topics','chat/verified','chat/history','chat/sources','chat/help','chat/draft','chat/settings','chat']:
            page.goto(url+'#'+route)
            page.wait_for_timeout(250)
            assert page.locator('html').get_attribute('lang')==lang
            width=page.evaluate("document.documentElement.scrollWidth")
            assert width<=360,(lang,route,width)
            if route=='chat/settings':
                page.locator('.panel button').first.click()
                dialog.locator('button').first.click()
                page.locator('.panel input[type=checkbox]').first.check()
            if route=='chat/draft':
                page.locator('.panel button.item').first.click()
                for i in range(5):
                    page.locator('#guided').fill(question+" "+str(i))
                    page.locator('.panel button.btn:not(.outline)').last.click()
                draft=page.locator('textarea.draft').input_value()
                assert '173(4)' in draft and question in draft
            if route=='chat':
                page.locator('.composer textarea').fill(question)
                page.locator('.composer textarea').press('Enter')
                page.get_by_text('BNSS-173',exact=False).first.wait_for(timeout=25000)
                page.wait_for_function("window.spoken.length>0")
                assert page.evaluate("window.spoken.at(-1).startsWith('blob:')")
                assert page.evaluate("document.documentElement.scrollWidth")<=360
        print('PASS',lang,'12 routes, onboarding, replay, FIR draft, chat and speech request')
        page.close()
    browser.close()
