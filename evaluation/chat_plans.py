"""Exercise bilingual guidance, chat history and map links without calling or sharing location."""
from playwright.sync_api import sync_playwright, expect
import os, secrets, sys, psycopg

base = "http://127.0.0.1:" + str(int(sys.argv[1]) if len(sys.argv)>1 else 8086)
english = "My employer has not paid my salary for two months. What can I do?"
telugu = "నాకు రెండు నెలలుగా జీతం ఇవ్వడం లేదు. ఏం చేయాలి?"
headers = {"X-Nyaya":"1"}

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page(viewport={"width":390, "height":844})
    def send(message):
        count = page.locator(".action-plan").count()
        page.get_by_label("Message", exact=True).fill(message)
        page.get_by_label("Send", exact=True).click()
        expect(page.locator(".action-plan")).to_have_count(count+1, timeout=30000)
        return page.locator(".action-plan").last

    page.goto(base+"/#chat")
    campus = send("కాలేజీ కార్యక్రమంలో అమ్మాయి అబ్బాయి కలిసి నడవకూడదని నిర్వాహకుడు మమ్మల్ని క్యాంపస్ నుంచి బయటకు వెళ్లమన్నారు. ఎవరికి ఫిర్యాదు చేయాలి?")
    for term in ("నేరం కాదు","నిర్వాహకుడితో","సీసీటీవీ","SGRC","పోలీస్ స్టేషన్‌లో","లాయర్ లేకుండానే","173(4)"):
        expect(campus).to_contain_text(term)
    expect(campus.locator(".phrase")).to_have_count(3)
    expect(campus.locator('a[href*="samadhaan.ugc"]')).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    def choose(button,expected):
        count=page.locator(".thread article.assistant").count()
        page.locator(".follow-ups").get_by_role("button",name=button,exact=True).click()
        expect(page.locator(".thread article.assistant")).to_have_count(count+1)
        expect(page.locator(".thread article.assistant").last).to_contain_text(expected)
    choose("వేరే కాలేజీ నుంచి వచ్చాను","హెచ్చరించారా")
    choose("బయటకు పంపేశారు","ఫలితాలు ప్రకటించేలోపు")
    expect(page.locator(".follow-ups")).to_have_count(1)
    expect(send("పోలీసులతో ఎలా మాట్లాడాలి?").locator("section").nth(1)).to_contain_text("పోలీస్ స్టేషన్‌లో")
    expect(send("ఫిర్యాదు ఎలా రాయాలి?").locator("section").nth(1)).to_contain_text("ప్రిన్సిపల్")
    expect(send("in English")).to_contain_text("Visiting participant")
    print("PASS spoken Telugu campus transcript, police and complaint follow-ups, English switch")
    page.reload()
    send("The college asked me to leave for walking with a girl.")
    choose("I study here","Ombudsperson")
    choose("Just a warning","registration remains active")
    choose("How do I talk to police?","police station")
    page.reload()
    send(english)
    choose("What exactly should I say?","outstanding wages")
    print("PASS campus visitor and student branches and wage follow-up")
    page.reload()
    first = send(english)
    expect(first).to_contain_text("What to do")
    second = send("తెలుగులో చెప్పండి")
    for term in ["ఏం చేయాలి","ఎలా చేయాలి","ఎక్కడికి వెళ్లాలి","ఇలా చెప్పండి","కార్మిక శాఖ","సహాయ నంబర్లు"]:
        expect(second).to_contain_text(term)
    expect(second.locator("details").first).to_have_attribute("open", "")
    expect(second.locator("details p").first).to_be_visible()
    second.locator("input").fill("Guntur")
    href = second.get_by_text("సమీప పోలీస్ స్టేషన్లు",exact=False).get_attribute("href")
    assert "Guntur" in href and "Police" in href and "salary" not in href
    expect(second.locator('a[href="tel:15100"]')).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    print("PASS mobile English, Telugu follow-up, escalation, phone and map links")
    page.reload()
    case = send("I am a female college student. Police are repeatedly calling me to the police station regarding my family's case. I am only a witness. Even after explaining that I have college, they are forcing me to come. What should I do?")
    for term in ("BNSS Section 179","voluntarily","court summons","BNS Section 351","Commissioner","15100"):
        expect(case).to_contain_text(term)
    expect(case.locator('a[href*="hrcnet"]')).to_be_visible()
    expect(case.locator("dl dt")).to_have_count(3)
    translated = send("తెలుగులో చెప్పండి")
    for term in ("సెక్షన్ 179","ఇంట్లో","పై అధికారికి","బెదిరిస్తే","సెక్షన్ 351","చట్ట ఆధారాలు"):
        expect(translated).to_contain_text(term)
    expect(translated.locator('a[href="tel:112"]')).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.reload()
    expect(send("నేను విద్యార్థిని. సాక్షిగా పోలీసులు స్టేషన్‌కు రమ్మని బలవంతం చేస్తున్నారు. ఏం చేయాలి?")).to_contain_text("సెక్షన్ 179")
    print("PASS witness plan, Telugu translation, direct question and contacts")
    page.reload()
    expect(send(telugu)).to_contain_text("జీతం")
    page.get_by_label("Reply language").select_option("te")
    expect(send(english)).to_contain_text("కార్మిక శాఖ")
    page.get_by_label("Reply language").select_option("en")
    expect(send(telugu)).to_contain_text("labour office")
    print("PASS auto-detection and both reply overrides")
    email=secrets.token_hex(15)+"@example.invalid"
    with psycopg.connect(host="127.0.0.1", port=55432, dbname="nyaya", user="nyaya_app",
                         password=os.environ["NYAYA_DB_PASSWORD"], autocommit=True) as db:
        try:
            response=page.request.post(base+"/api/register",headers=headers,data={"email":email,"password":secrets.token_urlsafe(20)})
            assert response.ok, response.status
            response=page.request.post(base+"/api/chat",headers=headers,data={"message":english,"save":True,"language":"te"})
            assert response.ok, response.status
            page.goto(base+"/#chat/history")
            page.reload()
            page.get_by_text("Saved conversation",exact=False).first.click()
            saved=page.locator(".action-plan").last
            expect(saved).to_contain_text("జీతం")
            expect(saved.locator('a[href="#chat/draft/wages"]')).to_be_visible()
            print("PASS saved Telugu guidance and draft link")
        finally:
            db.execute("delete from audit_log where actor in (select id from accounts where email=%s)",(email,))
            db.execute("delete from accounts where email=%s",(email,))
    browser.close()
