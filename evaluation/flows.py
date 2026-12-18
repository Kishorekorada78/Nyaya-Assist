from playwright.sync_api import sync_playwright
import pymupdf
from pathlib import Path
from tempfile import TemporaryDirectory

with sync_playwright() as pw, TemporaryDirectory(dir=".venv") as folder:
    browser=pw.chromium.launch(channel="chrome",headless=True,args=["--disable-gpu","--disable-dev-shm-usage"])
    page=browser.new_page()
    page.set_default_timeout(8000)
    page.on("pageerror",lambda e: print("browser error",e))
    # Simulate recognition callbacks only, never request a physical mic in CI.
    page.add_init_script("""window.SpeechRecognition=class {
      start(){this.onresult({results:[[{transcript:"Sample District"}]]});this.onend()}
      abort(){}
    }""")
    page.goto("http://127.0.0.1:8086/#chat/draft")
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    for idx,(name,section) in enumerate([
        ("Police refusing an FIR","173(4)"),("Wage theft","45"),("Consumer fraud","35(1)(a)"),
        ("Domestic violence","12(1)"),("Tenant eviction","106")]):
        click(name)
        for step in range(5):
            if idx==0: click("Dictate")
            else: page.locator("#guided").fill(f"Test detail {step}")
            click("Review draft" if step==4 else "Continue")
        field=page.get_by_label("Edit application")
        field.fill(field.input_value()+"\nEdited end")
        with page.expect_download() as download: click("Download PDF")
        dest=Path(folder)/f"{idx}.pdf"
        download.value.save_as(dest)
        with pymupdf.open(dest) as doc:
            text=" ".join(p.get_text() for p in doc)
            assert section in text and "Edited end" in text and ("Sample District" if idx==0 else "Test detail 4") in text,text
        print(name,"passed",flush=True)
        click("Clear and start over")
    page.goto("http://127.0.0.1:8086/#chat/verified")
    page.get_by_label("Legal question").fill("Can you guarantee I will win my case?")
    click("Check source")
    page.get_by_text("District Legal Services Authority",exact=False).first.wait_for()
    print("redirect passed")
    browser.close()

