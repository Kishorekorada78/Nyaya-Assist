import os, json, asyncio, sys
from pathlib import Path
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

from model_eval import CASES
cases=[(q,key) for key,questions in CASES.items() for q in questions]+[
    ("A woman witness called to the police station","BNSS-179"),
    ("నేను సాక్షిని, పోలీసు స్టేషన్ కి రమ్మన్నారు","BNSS-179"),
    ("Police seized my motorcycle for no helmet","MVA-207"),
    ("Helmet penalty challan","MVA-194D"),
    ("Who qualifies for free legal aid?","LSA-12"),
    ("A neighbour threatened to harm my family","BNS-351"),
    ("The police refuse to register an FIR","BNSS-173"),
    ("Can I meet my lawyer during interrogation?","BNSS-38"),
    ("Stalking online","BNS-78"),
    ("Section 207 of the Motor Vehicles Act","MVA-207"),
    ("Article 21A","COI-21A"),
    ("Article 371-I","COI-371I"),
    ("COI-P381","COI-P381"),
    ("BNSS 531","BNSS-531"),
    ("BNS 358","BNS-358"),
    ("How can I file a consumer complaint?","CPA-35"),
    ("Consumer Protection Act 2019 section 107","CPA-107"),
    ("Telangana Municipalities Act 2019 section 3","TG0981F9F8-P40"),
    ("AP9E5453B8-P25","AP9E5453B8-P25"),
    ("Someone stole my wallet","BNS-303"),
    ("నా జీతం ఇవ్వడం లేదు","COW-17"),
    ("మూడు నెలలుగా వేతనం రాలేదు","COW-17"),
    ("నాకు జీతం ఎప్పుడు చెల్లించాలి?","COW-17"),
    ("Maa company salary ivvatledu","COW-17"),
    ("तीन महीने से मेरा वेतन नहीं मिला","COW-17"),
    ("कंपनी मेरी सैलरी नहीं दे रही है","COW-17"),
    ("எனக்கு மூன்று மாதங்களாக சம்பளம் கிடைக்கவில்லை","COW-17"),
    ("என் ஊதியம் எப்போது வழங்க வேண்டும்?","COW-17"),
    ("My employer has not paid my salary for three months","COW-17"),
    ("Section 45 of the Code on Wages","COW-45"),
    ("COW-9999",None),
    ("Article 9999",None),
    ("BNSS 9999",None),
    ("Explain GST for property rent",None),
    ("What is the weather?",None)
]
async def test():
    spec=StdioServerParameters(command=sys.executable,args=["-X","utf8",str(Path(__file__).with_name("legal_mcp.py"))],
        env={"NYAYA_DB_PASSWORD":os.environ["NYAYA_DB_PASSWORD"]})
    async with stdio_client(spec) as (read,write),ClientSession(read,write) as session:
        await session.initialize()
        assert {t.name for t in (await session.list_tools()).tools}=={"search_laws","list_sources","get_provision","verify_citation","verified_rule"}
        async def call(tool,**args):
            r=await session.call_tool(tool,args)
            assert not r.isError,r.content[0].text
            return json.loads(r.content[0].text)
        verified=await call("verified_rule",query="Can you guarantee I will win my case?")
        assert "legal aid" in verified["reply"]
        errors=[]
        for q,expected in cases:
            hits=await call("search_laws",query=q)
            actual=hits[0]["code"] if hits else None
            if actual!=expected:errors.append((q,expected,actual))
        for state,prefix in [('Andhra Pradesh','AP9E5453B8-'),('Telangana','TG80B6116C-')]:
            matches=await call("search_laws",query=state+" Shops and Establishments Act")
            assert matches and all(x["code"].startswith(prefix) for x in matches)
        docs=await call("list_sources")
        from corpus import connect
        with connect() as db:
            expected={k.upper()+"-"+n:d["sha256"] for k,d in docs.items() for n in d["sections"]}
            actual=dict(db.execute("select code,digest from legal_sections where length(body)>0"))
            assert expected==actual
            assert not db.execute("select 1 from legal_sections s where not exists(select 1 from legal_chunks c where s.code=c.code and vector_dims(c.embedding)=384 and vector_norm(c.embedding)>0) limit 1").fetchone()
        for k,d in docs.items():
            if k.startswith(('ap','tg')) and k not in ('ap9e5453b8','tg0981f9f8','ap9088cc95'):continue
            for n in list(d["sections"])[:2]+list(d["sections"])[-1:]:
                code=k.upper()+"-"+n
                text=(await call("get_provision",code=code))["text"]
                assert (await call("verify_citation",code=code,excerpt=text))["matches"]
                assert not (await call("verify_citation",code=code,excerpt="fabricated excerpt 123456"))["matches"]
        print(len(expected),"database IDs and hashes, sampled MCP citations, both state filters,",len(cases)-len(errors),"/",len(cases),"retrieval checks")
        assert not errors,errors

asyncio.run(test())
