"""Run Lighthouse after completing onboarding in a separate Chrome profile."""
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
import json,os,subprocess,socket
from pathlib import Path
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0))
    port=sock.getsockname()[1]
url="http://127.0.0.1:"+os.getenv("NYAYA_TEST_PORT","8086")+"/#chat"
out=Path(".venv/results")
out.mkdir(exist_ok=True)
with sync_playwright() as pw, TemporaryDirectory(dir=".venv",ignore_cleanup_errors=True) as profile:
    context=pw.chromium.launch_persistent_context(profile,channel="chrome",headless=True,args=[f'--remote-debugging-port={port}'])
    page=context.pages[0]
    page.goto(url)
    page.locator('dialog[open] button').first.click()
    page.wait_for_function("localStorage.getItem('nyaya.welcome')==='1'")
    page.wait_for_timeout(500)
    print('Available voices',page.evaluate("speechSynthesis.getVoices().map(v=>v.lang)"),flush=True)
    for lang in ('en','te','hi','ta'):
        page.locator('.top select').select_option(lang)
        page.wait_for_function("k=>localStorage.lang===k",arg=lang)
        path=out/f'chat-{lang}.json'
        subprocess.run(['node','frontend/node_modules/lighthouse/cli/index.js',url,f'--port={port}','--disable-storage-reset','--only-categories=accessibility','--output=json','--output-path='+str(path),'--quiet'],check=True)
        data=json.loads(path.read_text('utf8'))
        score=data['categories']['accessibility']['score']
        print(lang,score, [k for k,v in data['audits'].items() if v['score']==0],flush=True)
        assert score>=.90
    context.close()
