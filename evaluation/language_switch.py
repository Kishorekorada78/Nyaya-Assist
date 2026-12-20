"""Verify response and speech language independently of the interface locale."""
import os, re
from playwright.sync_api import sync_playwright, expect

url = "http://127.0.0.1:" + os.getenv("NYAYA_TEST_PORT", "8086") + "/#chat"
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width":360, "height":800})
    page.set_default_timeout(60000)
    page.add_init_script("""
        localStorage.setItem('nyaya.welcome','1');
        localStorage.setItem('lang','hi');
        localStorage.setItem('nyaya.read','1');
        localStorage.setItem('nyaya.reply','en');
        speechSynthesis.getVoices=()=>[];
    """)
    page.goto(url)
    expect(page.locator("html")).to_have_attribute("lang","hi")
    field = page.locator(".composer textarea")
    expect(page.locator(".composer select")).to_have_value("auto")
    for i,(lang,question,script) in enumerate([
        ("te","పోలీసులు నా ఫిర్యాదు తీసుకోవడం లేదు. నేను ఏం చేయాలి?",r"[ఀ-౿]"),
        ("hi","पुलिस एफआईआर दर्ज नहीं कर रही",r"[ऀ-ॿ]"),
        ("ta","காவல் நிலையம் FIR பதிவு செய்ய மறுக்கிறது",r"[஀-௿]"),
        ("en","Police refused my FIR",r"[A-Za-z]"),
    ],1):
        field.fill(question)
        with page.expect_request("**/api/speak") as speech, page.expect_response("**/api/chat") as chat:
            field.press("Enter")
        data=chat.value.json()
        assert data["language"]==lang and speech.value.post_data_json["language"]==lang
        assert chat.value.request.post_data_json["language"]=="auto"
        answer=page.locator("article.assistant").nth(i-1)
        expect(answer).to_contain_text("BNSS-173")
        body=answer.inner_text()
        assert len(re.findall(script,body))>20
        if lang!="en":
            assert "Sources ·" not in body and "Information in cognizable cases" not in body
            assert "173(4)" in body
        assert page.evaluate("document.documentElement.scrollWidth")<=360
        print("PASS",lang,data["route"],"chat and speech language",flush=True)
    browser.close()
