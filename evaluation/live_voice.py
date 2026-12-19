"""Check live captions before Stop and editable final output using a virtual microphone."""
import re, time, os, subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw, TemporaryDirectory(dir=".venv") as folder:
    sample = Path(folder).resolve() / "speech.wav"
    subprocess.run(["powershell.exe","-NoProfile","-Command",
        "Add-Type -AssemblyName System.Speech; $s=New-Object System.Speech.Synthesis.SpeechSynthesizer; "
        "$s.SetOutputToWaveFile($env:NYAYA_SAMPLE); $s.Speak('My bicycle was stolen yesterday near the police station. I want to report the theft.'); $s.Dispose()"],
        env={**os.environ,"NYAYA_SAMPLE":str(sample)},check=True)
    browser = pw.chromium.launch(channel="chrome",headless=True,args=[
        "--disable-gpu","--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream",
        f"--use-file-for-fake-audio-capture={sample}%noloop"])
    page=browser.new_page()
    page.on("pageerror",lambda e: print("page error",e,flush=True))
    page.on("response",lambda r: print(r.url,r.status,flush=True) if "/dictate" in r.url else None)
    for draft in (False,True):
        page.goto("http://127.0.0.1:8086/#chat"+("/draft" if draft else ""))
        if draft:
            page.get_by_text("Police refusing an FIR",exact=True).click()
            field=page.locator("#guided")
            mic=page.get_by_role("button",name="Dictate",exact=True)
        else:
            field=page.get_by_label("Message",exact=True)
            mic=page.get_by_label("Microphone",exact=True)
        lang=page.get_by_label("Microphone language",exact=True)
        lang.select_option("te")
        lang.select_option("en")
        field.fill("Before")
        start=time.monotonic()
        mic.click()
        expect(field).to_have_value(re.compile("Before .+"),timeout=55000)
        print("before Stop",round(time.monotonic()-start,1),field.input_value(),flush=True)
        assert lang.is_disabled()
        page.wait_for_timeout(2300)
        start=time.monotonic()
        (page.get_by_role("button",name="Stop",exact=True) if draft else mic).click()
        expect(lang).to_be_enabled(timeout=90000)
        print("after Stop",round(time.monotonic()-start,1),field.input_value(),flush=True)
        assert field.input_value().lower().count("bicycle")==1 and "stolen" in field.input_value().lower()
        assert field.input_value().startswith("Before ")
        field.fill("I live in Vizagapatnam, on the Rapparadesh.")
        page.get_by_role("button",name=re.compile("→ Visakhapatnam")).click()
        page.get_by_role("button",name=re.compile("→ Andhra Pradesh")).click()
        assert field.input_value()=="I live in Visakhapatnam, Andhra Pradesh."
        print("Place spelling confirmation passed",flush=True)
        field.fill("Edited")
        if not draft:
            assert not page.locator("article").count()
            page.get_by_label("Read replies aloud").check()
            page.get_by_label("Read replies aloud").uncheck()
    browser.close()
