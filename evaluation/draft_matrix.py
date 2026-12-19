"""Check all localized drafts, edits, section references and Chrome print output."""
import os
import pymupdf
from playwright.sync_api import sync_playwright
url='http://127.0.0.1:'+os.getenv('NYAYA_TEST_PORT','8086')+'/#chat/draft'
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,channel="chrome")
    for language,detail in [('en','test'),('te','పరీక్ష'),('hi','परीक्षण'),('ta','சோதனை')]:
        page=browser.new_page(viewport={'width':360,'height':800})
        page.set_default_timeout(10000)
        page.add_init_script("localStorage.setItem('nyaya.welcome','1')")
        page.goto(url)
        page.locator('.top select').select_option(language)
        for i,section in enumerate(['173(4)','45','35(1)(a)','12(1)','106']):
            page.locator('button.item').nth(i).click()
            for n in range(5):
                page.locator('#guided').fill(detail+' '+str(n))
                page.locator('.panel button.btn:not(.outline)').last.click()
            field=page.locator('textarea.draft')
            v=field.input_value()
            assert section in v and all(detail+' '+str(n) in v for n in range(5)),(language,section)
            field.fill(v+'\nEdited sample')
            assert page.evaluate('document.documentElement.scrollWidth')<=360
            with pymupdf.open(stream=page.pdf(format='A4'),filetype='pdf') as doc:
                text=' '.join(p.get_text() for p in doc)
                assert 'Edited sample' in text and section in text,(language,section,text[-160:])
            page.locator('button.justify-self-start').last.click()
        print('PASS',language,'five editable drafts with section numbers and print output',flush=True)
        page.close()
    browser.close()
