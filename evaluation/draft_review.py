"""UI regression checks for guided drafts. Stub local generation to exercise review controls."""
import json
import tempfile
from pathlib import Path
import pymupdf
from playwright.sync_api import sync_playwright

with sync_playwright() as w, tempfile.TemporaryDirectory() as tmp:
    browser = w.chromium.launch(channel="chrome", args=["--disable-gpu"])
    page = browser.new_page()
    calls = []
    def rewrite(route):
        data = route.request.post_data_json
        calls.append(data)
        facts = (["నేను దుకాణంలో వస్త్రం కొన్నాను.", "వస్త్రంలో రంధ్రాలు ఉన్నాయి.", "ఆధారాలు లేవు."]
                 if data["language"] == "te" else ["I purchased cloth.", "The cloth has holes.", "No evidence."])
        route.fulfill(json={"facts":facts})

    page.route("**/api/draft/refine",rewrite)
    page.goto("http://127.0.0.1:8086/#chat/draft")
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    for n, (title, section) in enumerate([
        ("Consumer fraud","35(1)(a)"),("Police refusing an FIR","173(4)"),
        ("Wage theft","17 and 45"),("Domestic violence","12(1)"),("Tenant eviction","106")]):
        click(title)
        for i, answer in enumerate(["Vizag", "I bought cloth", "holes", "none", "Sample Applicant"]):
            field = page.locator("#guided")
            if n==0 and i==1:
                field.fill("offline 500 cloth is 700 rupees")
                assert page.get_by_role("button",name="Continue").is_disabled()
                assert "500" in page.get_by_role("alert").inner_text()
            if n==0 and i==2:
                page.get_by_label("What do you want the seller").select_option("1")
            field.fill(answer)
            click("Continue" if i<4 else "Review draft")
        current = page.get_by_label("Edit application",exact=True)
        proposed = page.get_by_label("AI suggestion",exact=True)
        proposed.wait_for()
        assert section in current.input_value() and section in proposed.input_value()
        assert "Sample Applicant" not in json.dumps(calls[-1])
        guide = page.locator(".filing")
        assert guide.locator("li").count() == 3
        assert guide.locator(".filing-office").count() == (2 if n==0 else 1)
        assert "Sample Applicant" not in guide.inner_text()
        if n==1:
            assert page.get_by_role("button",name="Switch to consumer complaint").is_visible()
        if n==0:
            assert "e-Jagriti" in guide.inner_text()
            guide.locator("input").fill("Hyderabad, Telangana")
            assert guide.locator(".filing-office").count()==0
            link=guide.locator('a[href*="maps/search"]').get_attribute("href")
            assert "Hyderabad" in link and "Vizag" not in link
            assert "Vizag" in current.input_value()
            assert "refund" in proposed.input_value() and "Superintendent" not in proposed.input_value()
            click("Use suggestion")
            assert "The cloth has holes" in current.input_value()
            current.fill(current.input_value()+"\nChecked")
            with page.expect_download() as download:
                click("Download PDF")
            dest=Path(tmp)/"edited.pdf"
            download.value.save_as(dest)
            with pymupdf.open(dest) as doc:
                assert "Checked" in "".join(p.get_text() for p in doc)
            click("Translate to Telugu · తెలుగులోకి మార్చండి")
            proposed.wait_for()
            assert "వస్త్రం" in proposed.input_value() and "Checked" in current.input_value()
            click("Use suggestion")
            assert "చెల్లించిన" in current.input_value() and section in current.input_value()
            page.emulate_media(media="print")
            assert page.locator(".printText").is_visible() and "వస్త్రం" in page.locator(".printText").inner_text()
            page.emulate_media(media="screen")
        else:
            click("Keep current draft")
            assert "I bought cloth" in current.input_value()
        click("Clear and start over")
        print(title,"passed")
    click("Police refusing an FIR")
    for i,answer in enumerate(["Vizag","I bought a shirt","Seller refused a refund","photos","Example"]):
        page.locator("#guided").fill(answer)
        click("Review draft" if i==4 else "Continue")
    click("Switch to consumer complaint")
    assert page.locator("#guided").input_value()=="I bought a shirt"
    for step in range(1,5):
        click("Review draft" if step==4 else "Continue")
    assert "35(1)(a)" in current.input_value() and "173(4)" not in current.input_value()
    assert "1915" in page.locator(".filing").inner_text()
    click("Clear and start over")
    page.unroute("**/api/draft/refine")
    click("Consumer fraud")
    guided = page.locator("#guided")
    guided.fill("Vizag, Andhra Pradesh")
    click("Continue")
    page.get_by_role("checkbox",name="Use simple fields",exact=False).check()
    for key,value in [("Seller or shop","Raju Textiles"),("Item","cloth"),("Purchase date","2026-12-18"),("Actual amount paid (INR)","700")]:
        page.get_by_label(key,exact=True).fill(value)
    click("Continue")
    for sel,v in zip(page.locator(".panel select").all(),["2","0","0"]):
        sel.select_option(v)
    click("Continue")
    guided.fill("none")
    click("Continue")
    guided.fill("Sample Applicant")
    click("Review draft")
    assert "Rs. 700" in current.input_value()
    click("Translate to Telugu · తెలుగులోకి మార్చండి")
    click("Use suggestion")
    telugu = current.input_value()
    print(telugu)
    for phrase in ["వస్త్రంలో రంధ్రాలు","తమకు బాధ్యత లేదని","700 రూపాయలు","మార్చి","35(1)(a)","Raju Textiles"]:
        assert phrase in telugu, phrase
    page.emulate_media(media="print")
    page.pdf(path=str(Path(tmp)/"te.pdf"))
    with pymupdf.open(Path(tmp)/"te.pdf") as doc:
        assert "Raju Textiles" in doc[0].get_text()
        assert all("Where to submit" not in page.get_text() for page in doc)
    print("Structured Telugu and print passed")
    browser.close()
