from playwright.sync_api import sync_playwright
import pymupdf
import subprocess,os,re
from playwright.sync_api import expect
from pathlib import Path
from tempfile import TemporaryDirectory

with sync_playwright() as pw, TemporaryDirectory(dir=".venv") as folder:
    # Chrome records real synthesized audio through a virtual input. No physical mic.
    sample=Path(folder).resolve()/"sample.wav"
    subprocess.run(["powershell.exe","-NoProfile","-Command",
        "Add-Type -AssemblyName System.Speech; $s=New-Object System.Speech.Synthesis.SpeechSynthesizer; "
        "$s.SetOutputToWaveFile($env:NYAYA_SAMPLE); $s.Speak('My bicycle was stolen yesterday near the police station.'); $s.Dispose()"],
        env={**os.environ,"NYAYA_SAMPLE":str(sample)},check=True)
    browser=pw.chromium.launch(channel="chrome",headless=True,args=[
        "--disable-gpu","--disable-dev-shm-usage","--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",f"--use-file-for-fake-audio-capture={sample}%noloop"])
    page=browser.new_page()
    page.set_default_timeout(15000)
    page.on("pageerror",lambda e: print("browser error",e))
    def record(button,field):
        click(button)
        page.get_by_text("Recording · 4s",exact=False).wait_for()
        click("Stop" if button=="Dictate" else button)
        expect(field).to_have_value(re.compile(".*bicycle.*stolen.*",re.I),timeout=100000)
        print("Real transcription:",field.input_value(),flush=True)
    page.add_init_script("localStorage.setItem('nyaya.welcome','1')")
    page.goto("http://127.0.0.1:"+os.getenv("NYAYA_TEST_PORT","8086")+"/#chat/draft")
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    for idx,(name,section) in enumerate([
        ("Police refusing an FIR","173(4)"),("Wage theft","45"),("Consumer fraud","35(1)(a)"),
        ("Domestic violence","12(1)"),("Tenant eviction","106")]):
        click(name)
        for step in range(5):
            if idx==0 and step==1: record("Dictate", page.locator("#guided"))
            else: page.locator("#guided").fill(f"Test detail {step}")
            click("Review draft" if step==4 else "Continue")
        field=page.get_by_label("Edit application")
        field.fill(field.input_value()+"\nEdited end")
        with page.expect_download() as download: click("Download PDF")
        dest=Path(folder)/f"{idx}.pdf"
        download.value.save_as(dest)
        with pymupdf.open(dest) as doc:
            text=" ".join(p.get_text() for p in doc)
            assert section in text and "Edited end" in text and ("bicycle" if idx==0 else "Test detail 4") in text,text
        print(name,"passed",flush=True)
        click("Clear and start over")
    page.goto("http://127.0.0.1:"+os.getenv("NYAYA_TEST_PORT","8086")+"/#chat/verified")
    page.get_by_label("Legal question").fill("Can you guarantee I will win my case?")
    click("Check source")
    page.get_by_text("District Legal Services Authority",exact=False).first.wait_for()
    print("redirect passed")
    page.goto("http://127.0.0.1:"+os.getenv("NYAYA_TEST_PORT","8086")+"/#chat")
    message=page.get_by_label("Message",exact=True)
    message.fill("Test")
    record("Microphone",message)
    assert message.input_value().startswith("Test ")
    assert not page.locator("article").count()
    # New chat can reuse the same URL. It must release the previous microphone.
    page.evaluate("""() => {
        const devices = navigator.mediaDevices;
        const get = devices.getUserMedia.bind(devices);
        devices.getUserMedia = async opts => window.testStream = await get(opts);
    }""")
    click("Microphone")
    page.get_by_text("Recording ·",exact=False).first.wait_for()
    page.get_by_role("link",name="New chat",exact=True).click()
    page.wait_for_function("window.testStream.getTracks().every(t => t.readyState === 'ended')")
    expect(message).to_have_value("")
    page.get_by_role("combobox",name="Language",exact=True).select_option(label="తెలుగు")
    page.goto("http://127.0.0.1:"+os.getenv("NYAYA_TEST_PORT","8086")+"/#chat/draft")
    click("పోలీసులు ఎఫ్‌ఐఆర్ నమోదు చేయకపోతే")
    for step in range(5):
        page.locator("#guided").fill("పరీక్ష")
        click("ముసాయిదా పరిశీలించండి" if step==4 else "కొనసాగించండి")
    draft=page.get_by_label("దరఖాస్తు సవరించు").input_value()
    assert "పరీక్ష" in draft and "173(4)" in draft and "సంతకం" in draft
    assert page.get_by_role("button", name="ముద్రించండి / PDFగా సేవ్ చేయండి").is_visible()
    print("chat speech recognition and Telugu draft passed")
    browser.close()

