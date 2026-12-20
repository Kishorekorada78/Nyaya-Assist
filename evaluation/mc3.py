"""Run against the local server with the existing NYAYA_DB_PASSWORD environment."""
import json, os, re, secrets, sys
from pathlib import Path
import psycopg
from playwright.sync_api import sync_playwright, expect

sys.path.insert(0, str(Path("tools").resolve()))
from set_role import assign

url = "http://127.0.0.1:" + str(int(sys.argv[1]) if len(sys.argv)>1 else 8086)
offices = json.loads(Path("frontend/src/aid.json").read_text("utf8"))
districts = {d for o in offices for d in [o["district"], *o["referrals"]]}
assert len(districts)==61 and len({o["phone"] for o in offices})==47
assert all(re.fullmatch(r"[6-9]\d{9}",o["phone"]) and "@" in o["email"] for o in offices)

def call(client, path, status=200, data=None, method=None):
    response = client.fetch(url+"/api/"+path, method=method or ("POST" if data is not None else "GET"),
        data=data, headers={"X-Nyaya":"1","Content-Type":"application/json"})
    assert response.status==status,(path,status,response.status)
    return response.json()

with sync_playwright() as pw, psycopg.connect(host="127.0.0.1",port=55432,dbname="nyaya",
        user="nyaya_app",password=os.environ["NYAYA_DB_PASSWORD"],autocommit=True) as db:
    browser=pw.chromium.launch(channel="chrome",headless=True)
    page=browser.new_page(geolocation={"latitude":17.72,"longitude":83.3},
        permissions=["geolocation"],viewport={"width":390,"height":844})
    page.add_init_script("localStorage.setItem('nyaya.welcome','1')")
    page.goto(url+"/#chat/help")
    search=page.get_by_role("searchbox")
    for d in sorted(districts):
        search.fill(d)
        expect(page.locator(".office").first).to_be_visible()
    search.fill("Jagtial")
    expect(page.locator(".office a").first).to_have_attribute("href","tel:+918333918503")
    for number in ("15100","181","1098","112"):
        expect(page.locator(f'a[href="tel:{number}"]')).to_be_visible()
    page.get_by_text("Use my location").click()
    expect(page.locator(".office").first).to_contain_text("Nearest")
    expect(page.locator(".office").first).to_contain_text("Visakhapatnam")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.context.clear_permissions()
    page.reload()
    page.get_by_text("Use my location").click()
    expect(page.get_by_role("status")).to_contain_text("unavailable",timeout=15000)
    search.fill("Markapuram")
    expect(page.locator(".office")).to_contain_text("Prakasam")
    print("PASS 61 districts, mobile layout, dial links, nearest office and location fallback")
    guest=page.request
    call(guest,"audit",401)
    assert "id" not in call(guest,"chat",data={"message":"I am in immediate danger"})
    call(guest,"chat",400,{"message":"Hello","context":[None]})
    call(guest,"chat",400,{"message":" ","language":"en"})
    call(guest,"chat",400,"{")
    call(guest,"chat",400,{"message":1234})
    call(guest,"chat",413,{"message":"x"*131073})
    call(guest,"chat",400,{"message":"hello","id":"invalid"})
    call(guest,"register",400,{"role":"admin"})
    ids=[]
    clients={}
    try:
        for role in ["citizen","volunteer","admin"]:
            ctx=browser.new_context()
            ctx.add_init_script("localStorage.setItem('nyaya.welcome','1')")
            client=ctx.request
            clients[role]=client
            credentials=dict(email=secrets.token_hex(14)+"@example.invalid",password=secrets.token_urlsafe(24))
            call(client,"register",data=credentials)
            user=call(client,"me")
            ids.append(user["id"])
            assert user["role"]=="citizen"
            assign(db,user["id"],role)
            call(client,"me",401)
            assert db.execute("select password_hash<>%s from accounts where id=%s",(credentials["password"],user["id"])).fetchone()[0]
            ui=ctx.new_page()
            ui.goto(url+"/#login")
            ui.locator('input[name="email"]').fill(credentials["email"])
            ui.locator('input[name="password"]').fill(credentials["password"])
            ui.locator('input[name="password"]').press("Enter")
            ui.wait_for_url("**/#chat",timeout=8000)
            assert call(client,"me")==dict(id=user["id"],role=role)
            call(client,"audit",200 if role=="admin" else 403)
            call(client,"activity",403 if role=="citizen" else 200)
            expect(ui.locator(".top span").first).to_contain_text(role)
            expect(ui.locator('a[href="#chat/audit"]')).to_have_count(int(role=="admin"))
            if role!="citizen":
                ui.locator('a[href="#chat/activity"]').click()
                expect(ui.locator(".office").first).to_be_visible()
        citizen=clients["citizen"]
        chat=call(citizen,"chat",data={"message":"I am in immediate danger","save":True})
        path="chats/"+chat["id"]
        assert len(call(citizen,path))==2
        for other in (clients["admin"],clients["volunteer"]):
            call(other,path,404)
            call(other,path,404,{"title":"changed"},"PATCH")
            call(other,path,404,method="DELETE")
        call(citizen,path,400,{"title":None},"PATCH")
        call(citizen,path,method="DELETE")
        entry=call(clients["admin"],"audit")[0]
        assert entry["action"]=="chat_deleted" and entry["actor"]==ids[0]
        assert set(entry)=={"action","actor","actor_role","occurred"}
        ui.locator('a[href="#chat/audit"]').click()
        expect(ui.locator(".office").first).to_contain_text("chat deleted")
        print("PASS anonymous guidance, input rejection, login, three role menus, 401/403, ownership, audit",entry["action"])
        for _ in range(61):
            res=guest.post(url+"/api/preview",data={"message":"I am in immediate danger"},headers={"X-Nyaya":"1"})
            if res.status==429:
                assert "retry-after" in res.headers
                break
            assert res.status==200,res.status
        else: raise AssertionError("missing rate limit")
        assert call(guest,"me")=={}
        for _ in range(16):
            response=guest.post(url+"/api/login",data={},headers={"X-Nyaya":"1"})
            if response.status==429:
                break
            assert response.status==400,response.status
        else: raise AssertionError("missing authentication rate limit")
        print("PASS HTTP 429 on preview and authentication, service still responsive")
    finally:
        db.execute("delete from audit_log where actor=any(%s)",(ids,))
        db.execute("delete from accounts where id=any(%s)",(ids,))
        browser.close()
