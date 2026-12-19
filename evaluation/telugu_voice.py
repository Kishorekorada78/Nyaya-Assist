"""Telugu regression. Pass 3 local synthetic WAV paths in incident, city, refusal order."""
import re
import sys
import json
import wave
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

samples = [Path(p).resolve() for p in sys.argv[1:]]
assert len(samples)==3
for sample, expected in zip(samples, ("నా సైకిల్ నిన్న దొంగతనానికి గురైంది","నేను విశాఖపట్నంలో నివసిస్తున్నాను","పోలీసులు నా ఫిర్యాదు తీసుకోలేదు")):
    with wave.open(str(sample), "rb") as stream:
        assert stream.getparams()[:3] == (1,2,16000)
        pcm=stream.readframes(stream.getnframes())
    request=urllib.request.Request("http://127.0.0.1:8086/api/dictate?language=te", pcm,
        {"X-Nyaya":"1","Content-Type":"application/octet-stream"})
    with urllib.request.urlopen(request,timeout=100) as response:
        actual=json.load(response)["text"]
        assert actual.rstrip(".।")==expected,(expected,actual)
    print("Recognized",expected,flush=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome",headless=True,args=[
        "--disable-gpu","--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream",
        f"--use-file-for-fake-audio-capture={samples[0]}%noloop"])
    page=browser.new_page()
    page.set_default_timeout(35000)
    page.on("pageerror",lambda e: print("Browser error",e))
    page.goto("http://127.0.0.1:8086/#chat/draft")
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    click("Police refusing an FIR")
    mic=page.get_by_label("Microphone language",exact=True)
    mic.select_option("te")
    box=page.locator("#guided")
    box.fill("విశాఖపట్నం")
    click("Continue")
    box.fill("నార్లు"+"లు"*15)
    expect(page.get_by_role("button",name="Continue")).to_be_disabled()
    page.get_by_text("Clear answer",exact=False).click()
    click("Dictate")
    expect(box).to_have_value(re.compile("సైకిల్"),timeout=50000)
    print("Live preview",box.input_value(),flush=True)
    page.wait_for_timeout(2200)
    click("Stop")
    expect(mic).to_be_enabled(timeout=40000)
    print("Final transcript",box.input_value(),flush=True)
    assert "సైకిల్" in box.input_value() and "దొంగతనానికి" in box.input_value()
    click("Continue")
    page.locator("input[type=file]").set_input_files(samples[2])
    expect(box).to_have_value(re.compile("తీసుకోలేదు"),timeout=30000)
    click("Continue")
    box.fill("లేవు")
    click("Continue")
    box.fill("నమూనా")
    click("Review draft")
    draft=page.get_by_label("Edit application").input_value()
    print(draft,flush=True)
    assert all(x in draft for x in ["సంతకం","173(4)","సైకిల్","తీసుకోలేదు","ఆధారాలు లేవు"])
    assert not page.get_by_label("AI suggestion").count()
    page.goto("http://127.0.0.1:8086/#chat")
    mic.select_option("te")
    page.get_by_role("button",name="Microphone",exact=True).click()
    expect(page.get_by_label("Message",exact=True)).to_have_value(re.compile("సైకిల్"),timeout=35000)
    page.wait_for_timeout(2000)
    page.get_by_role("button",name="Microphone",exact=True).click()
    expect(mic).to_be_enabled(timeout=30000)
    assert "దొంగతనానికి" in page.get_by_label("Message",exact=True).input_value()
    print("Telugu chat and guided FIR passed")
    browser.close()
