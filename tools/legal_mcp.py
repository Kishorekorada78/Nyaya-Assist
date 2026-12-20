"""Nyaya Legal MCP. No user account tables, raw SQL or external URLs are exposed as tools."""
import json, re
from mcp.server.fastmcp import FastMCP
from topics import subjects
from corpus import DOCS, connect, embed

mcp = FastMCP("Nyaya Legal",log_level="WARNING")
# Query expansion only. These phrases are not legal evidence.
ALIASES = {
    "సాక్షి":"witness", "స్టేషన్":"police station", "పోలీసు":"police", "హెల్మెట్":"helmet",
    "బెదిరి":"threat", "ఉచిత న్యాయ":"free legal aid", "అరెస్ట్":"arrest",
    "ఫిర్యాదు":"complaint", "బైక్":"bike", "జప్తు":"seizure", "వాహనం":"vehicle",
    "హక్కు":"rights", "వేధింప":"harassment", "ఎఫ్ఐఆర్":"fir",
    "సాక్షు":"witnesses","సాక్ష్యమివ్వ":"witness","పోలీస్":"police",
    "విచారణ":"interrogation","లాయర్":"lawyer","న్యాయవాది":"advocate","న్యాయ సహాయ":"legal aid",
    "న్యాయసహాయ":"legal aid","అదుపు":"custody","నిర్బంధం":"detention","బెయిల్":"bail",
    "కోర్టు":"court","రమ్మ":"called","పిలి":"called","ఇంటి":"home","మహిళ":"woman",
    "స్వాధీనం":"seized","సీజ్":"seized","బండి":"bike","బైకు":"bike","జరిమానా":"fine",
    "చలాన్":"challan","లైసెన్స్":"licence","పోయింది":"lost","దొంగతనం":"theft",
    "దొంగిలి":"stolen","కేసు నమోదు":"fir","ఎఫ్‌ఐఆర్":"fir","తిరిగి చెల్లి":"refund",
    "రిఫండ్":"refund","లోపభూయిష్ట":"defective","దాఖలు":"file","పరిహారం":"compensation",
    "విద్య":"education","చదువు":"education","సమానత్వ":"equality","స్వేచ్ఛ":"liberty",
    "ప్రాథమిక":"fundamental","విధులు":"duties","ప్రవేశిక":"preamble","లైంగిక":"sexual",
    "వెంటపడ":"stalking","అరెస్ట":"arrest","వెంబడి":"stalking","వెనకాల పడ":"stalking","దాడి":"assault","ఉచిత":"free"
}
ROMAN = {
    r"saaksh|saksh|saakshi|sakshi":"witness", r"pili(ch|st)|pilav|ramman|ramma[nr]":"called",
    r"vichaar|vichar|vicharan":"interrogation",r"nyaaya?v|nyaya?v":"lawyer",
    r"uchit|uchith":"free",r"vidya|vidhya|chaduv":"education",r"bediri|bedari":"threat",
    r"nyaya sahay|nyaaya sahaay":"legal aid",r"dongili|dongatan|donga(th|t)anam":"theft",
    r"bandi|bikeni":"bike",r"jarima|jaraama":"fine",r"teesukunn|teeskunn|swaadheen":"seized",
    r"firyaad|phiryaad|firyad":"complaint",r"viniyogad":"consumer",r"samana(t|th)|samaana(t|th)":"equality",
    r"mahila":"woman",r"vedhimp":"harassment",r"vembadi":"stalking",r"raajyaang|rajyang":"constitution",
}

def normalize(query):
    """Normalize only retrieval text. Never modify the citizen's message."""
    q=query.casefold().replace("371-i","371i").replace("\u200c","").replace("\u200d","")
    q=q.translate(str.maketrans("०१२३४५६७८९௦௧௨௩௪௫௬௭௮௯","01234567890123456789"))
    for term,english in {
        "एफआईआर":"fir","एफआइआर":"fir","எஃப்ஐஆர்":"fir","முதல் தகவல் அறிக்கை":"fir",
        "अनुच्छेद":"article","உறுப்பு":"article","धारा":"section","பிரிவு":"section",
        "संविधान":"constitution","அரசியலமைப்பு":"constitution","शिक्षा":"education","கல்வி":"education",
        "गवाह":"witness","சாட்சி":"witness","थाना":"station","थाने":"station","காவல் நிலைய":"station",
        "चोरी":"theft","திருட":"theft","मुफ्त कानूनी":"free legal aid","இலவச சட்ட":"free legal aid",
        "हेलमेट":"helmet","தலைக்கவச":"helmet","धमकी":"threat","மிரட்ட":"threat","उपभोक्ता":"consumer","நுகர்வோர்":"consumer",
        "समानता":"equality","சமத்துவ":"equality","वकील":"lawyer","வழக்கறிஞ":"lawyer","गिरफ्तार":"arrest","கைது":"arrest",
        "दर्ज नहीं":"refuse register","பதிவு செய்ய மற":"refuse register"
    }.items():q=q.replace(term," "+english+" ")
    q=re.sub(r'[\u0900-\u097f\u0b80-\u0bff]+',' ',q)
    q=q.translate(str.maketrans("౦౧౨౩౪౫౬౭౮౯","0123456789"))
    for term,code in [("ఆంధ్రప్రదేశ్","andhra pradesh"),("తెలంగాణ","telangana"),
                      ("రాజ్యాంగం","constitution"),("ఆర్టికల్","article"),("అధికరణం","article"),
                      ("వినియోగదారు","consumer"),("బీఎన్ఎస్ఎస్","bnss"),("బీఎన్ఎస్","bns"),
                      ("సెక్షన్","section"),("బి.ఎన్.ఎస్.ఎస్","bnss"),("బి.ఎన్.ఎస్","bns")]:
        q=q.replace(term," "+code+" ")
    q=re.sub(r'(?<=\d)ఏ','a',q)
    q=re.sub(r'(?<=\d)బీ','b',q)
    q=re.sub(r'(?<=\d)సీ','c',q)
    q=re.sub(r'(?<=[0-9a-z])(?=[\u0c00-\u0c7f])',' ',q)
    q=q.replace('ఎఫ్ఐఆర్',' fir ').replace('ఎఫ్‌ఐఆర్',' fir ')
    extra=[v for k,v in ALIASES.items() if k in q]
    extra.extend(v for k,v in ROMAN.items() if re.search(r'\b(?:'+k+r')',q))
    # Keep Latin law IDs and numbers. MiniLM embeds English search terms.
    return ' '.join(re.sub(r'[\u0c00-\u0c7f]+',' ',q).split()+extra)
def evidence(row):
    code,act,title,page,body,digest=row[:6]
    doc=DOCS[act]
    if digest!=doc["sha256"]:raise ValueError("Reindex required")
    if act.startswith(("ap","tg")):title=doc["title"]+(" [OCR]" if page in doc["ocr"] else "")
    title=title.replace("\n"," ").replace(" · "," – ")
    return {"code":code,"title":title,"act":doc["title"],"page":page,
        "url":doc["url"]+"#page="+str(page),"text":body,"sha256":digest}

def take(code):
    with connect() as db:
        db.execute("SET TRANSACTION READ ONLY")
        row=db.execute("SELECT code,act,title,page,body,digest FROM legal_sections WHERE code=%s",
                       (code.strip().upper(),)).fetchone()
        return evidence(row) if row else None

@mcp.tool()
def get_provision(code: str) -> str:
    """Get an indexed section by ID such as BNSS-179 with PDF, page and checksum."""
    return json.dumps(take(code))

@mcp.tool()
def verify_citation(code: str, excerpt: str) -> str:
    """Check a verbatim passage against indexed text. Does not decide legal applicability."""
    item=take(code)
    quote=" ".join(excerpt.split())
    return json.dumps(dict(matches=bool(item and len(quote)>=16 and quote in item["text"]),
                           url=item["url"] if item else None))

@mcp.tool()
def list_sources() -> str:
    """List the official PDFs and indexed section numbers."""
    with connect() as db:
        expected={k.upper()+"-"+n:d["sha256"] for k,d in DOCS.items() for n in d["sections"]}
        actual=dict(db.execute("SELECT code,digest FROM legal_sections s WHERE EXISTS (SELECT 1 FROM legal_chunks c WHERE c.code=s.code)"))
        if not actual or actual!=expected:
            raise ValueError("Legal catalog and database differ. Rebuild the index.")
    return json.dumps(DOCS,ensure_ascii=False,separators=(",",":"))

def wage_query(query):
    """Only route payment timing and unpaid wage claims to the two indexed sections."""
    import unicodedata
    q=unicodedata.normalize("NFC",query.casefold()).replace("\u200c","").replace("\u200d","")
    if re.search(r"\b(?:salary|salaries|wages?|paycheck|paycheque|payday|jitham|jeetham|jitam|jeetam|vetanam|sambalam|tankhwa[h]?)\b|జీత|వేతన|కూలి|तनख|वेतन|मजदूरी|मज़दूरी|सैलरी|पगार|சம்பள|ஊதிய|கூலி",q) is None:
        return False
    if re.search(r"minimum|deduct|tax|increment|raise|bonus|overtime|pension|loan|slip|theft of|కనీస|కోత|పన్ను|न्यूनतम|कटौती|कर योग्य|குறைந்தபட்ச|பிடித்த|வரி",q):
        return False
    return bool(re.search(r"unpaid|not (?:been )?(?:paid|received|getting|paying)|hasn.t paid|haven.t (?:been paid|received)|withheld|delay|pending|overdue|owes|salary due|wage theft|when|deadline|late\b|claim|didn.t pay|no salary|never paid|refuses? to pay|ivva|raaled|raledu|rav(at|ad)|ఇవ్వ|చెల్లించ|రాలే|రావడం|రావట్లే|బకాయి|ఎప్పుడు|ఆపేశ|ఆలస్య|నెలల|नहीं|नही |बकाया|कब|रोक|देरी|महीने|தரவில்லை|கொடுக்க|வழங்க|வரவில்லை|கிடைக்க|நிலுவை|எப்போது|தாமத|மாத",q))

@mcp.tool()
def search_laws(query: str) -> str:
    """Find up to two Indian statutory provisions using exact, lexical and semantic retrieval."""
    if not 0<len(query.strip())<=3800: return "[]"
    q=normalize(query)
    q=re.sub(r"\bcode on wages(?:,?\s*2019)?\b","cow",q)
    q=re.sub(r"\bmotor vehicles? act\b","mva",q)
    q=re.sub(r"\blegal services authorities act\b","lsa",q)
    q=re.sub(r"\bbharatiya nagarik suraksha sanhita\b","bnss",q)
    q=re.sub(r"\bbharatiya nyaya sanhita\b","bns",q)
    q=re.sub(r"\bconsumer protection act(?:,?\s*2019)?\b","cpa",q)
    q=re.sub(r"\b(?:indian constitution|constitution of india|constitution)\b","coi",q)
    q=re.sub(r"\b(bns|bnss|cpa|coi|mva|lsa),?\s+(?:2023|2019|1950|1988|1987)\b",r"\1",q)
    direct=re.search(r"\b((?:ap|tg)[a-f0-9]{8}|coi|bnss)-((?:p\d+)|pre)\b",q)
    def exact_result(code):
        hit=take(code)
        return json.dumps([hit] if hit else [])
    if direct:return exact_result(direct[0])
    article=re.search(r"\b(?:article|art\.?)\s*(\d{1,4}[a-z]{0,3})\b",q)
    if article:return exact_result("coi-"+article[1])
    if 'preamble' in q:return exact_result('coi-pre')
    exact=re.search(r"\b(bnss|bns|mva|lsa|coi|cpa|cow)\s*[-:§]?\s*(?:section|sec\.?)?\s*(\d{1,4}[a-z]{0,3})\b",q)
    reverse=re.search(r"(?:section|sec\.?|§)\s*(\d+[a-z]?)\s+(?:of\s+)?(?:the\s+)?(bnss|bns|mva|lsa|coi|cpa|cow)\b",q)
    if exact or reverse:
        return exact_result("-".join(exact.groups() if exact else reversed(reverse.groups())))
    if wage_query(query):
        # Both hits come from the indexed PDF and undergo the normal citation check.
        return json.dumps([item for code in ("COW-17","COW-45") if (item:=take(code))])
    words=set(re.findall("[a-z0-9]+",q))
    state=None
    ap=bool(re.search(r'\b(?:andhra pradesh|ap|a\.p\.)\b',q))
    tg=bool(words&{'tg','telangana','ts'})
    if ap and tg:return '[]'
    if ap or tg:state='ap' if ap else 'tg'
    section=re.search(r"(?:section|sec\.?|§)\s*(\d+[a-z]?)\b",q)
    jurisdiction=words&{'coi','cpa','bnss','bns','mva','lsa'}
    if len(jurisdiction)>1:return '[]'
    scope=next(iter(jurisdiction),None)
    labels={} if state else dict(subjects(query))
    if labels:
        # Add the catalogue title to the English embedding for non-English vocabulary.
        for label in labels:
            act,n=label.lower().split('-')
            q+=' '+DOCS[act]['sections'].get(n.upper(),'').casefold()
    if scope is None and not labels and words&{'consumer','refund','defective','warranty','ecommerce'}:scope='cpa'
    if scope is None and not labels and words&{'fundamental','constitutional','equality','liberty','preamble','education'} and not state:scope='coi'
    if scope is None and not state and words&{'ipc','crpc','gst','copyright','tenancy','landlord','tax','divorce'}:return '[]'
    if section and scope:return exact_result(scope+'-'+section[1])
    if section and not state:
        with connect() as db:
            found=db.execute("SELECT code FROM legal_sections WHERE section_no=%s",(section[1].upper(),)).fetchall()
        return exact_result(found[0][0]) if len(found)==1 else '[]'
    if re.search(r'\b(?:weather|football|recipe|horoscope|python code)\b',q):return '[]'
    if scope:state=None
    if not state and not scope and words&{'shops','municipalities','panchayat','encroachment'}:return '[]'
    if state and not words-{'andhra','pradesh','ap','tg','ts','telangana','state','act','law','laws'}:return '[]'
    boosts=labels.copy()
    def boost(code,value): boosts[code]=max(value,boosts.get(code,0))
    if words&{"witness","witnesses"} and words&{"station","attendance","residence","called","summoned","home"}:boost("BNSS-179",1)
    if "fir" in words:boost("BNSS-173",0.85)
    if "helmet" in words or "headgear" in words:
        boost("MVA-129",0.72)
        if words&{"penalty","fine","challan","punishment"}:boost("MVA-194D",0.82)
    if words&{"bike","motorcycle","car","vehicle"} and words&{"detained","detention","impound","seizure","seized","taken","release","impounded","seize"}:boost("MVA-207",1)
    if "legal aid" in q or "free legal" in q:
        boost("LSA-12",1);boost("LSA-13",0.88)
    if words&{"threat","threatened","threatening","threats","intimidation"}:boost("BNS-351",0.94)
    if words&{"stalking","stalk"}:boost("BNS-78",1)
    if "sexual harassment" in q:boost("BNS-75",1)
    if not labels and words&{"theft","stolen","steal","steals","stole","దొంగతనం"}:boost("BNS-303",.85)
    if words&{"arrest","arrested","interrogation"} and words&{"lawyer","advocate"}:boost("BNSS-38",1)
    if scope=='coi':
        if 'education' in words:boost('COI-21A',1)
        if 'equality' in words:boost('COI-14',1)
        if 'liberty' in words:boost('COI-21',1)
        if 'duties' in words:boost('COI-51A',1)
    if scope=='cpa':
        if words&{'filing','file','lodge','submit'} and 'complaint' in words:boost('CPA-35',1)
        if words&{'refund','defective','replacement'}:boost('CPA-39',.9)
        if words&{'limitation','deadline'}:boost('CPA-69',1)
    common=set('telangana andhra pradesh the any will can where what should need could how act section which with does was from about want law laws please this that under rights right'.split())
    tokens=sorted(w for w in words-common if 2<len(w)<30)[:50]
    if not tokens and not boosts:return '[]'
    terms=" | ".join(tokens) or "none"
    vector=embed([" ".join(q.split()[:75])[:280]])[0]
    # Keep state results isolated. Aggregate scores before loading provision bodies.
    if state:
        where="left(s.act,2)=%s"
        args=[state]
        # An unambiguous title should never bleed into an unrelated state Act.
        candidates=[]
        for key,d in DOCS.items():
            if not key.startswith(state):continue
            names=set(re.findall('[a-z0-9]+',d['title'].lower()))-common-{'and','for','of','in','to','a'}
            names={w for w in names if not w.isdigit() or w in words}
            if names and names.issubset(words):candidates.append((len(names),key))
        if candidates:
            where+=" AND s.act=ANY(%s)"
            args.append([k for n,k in candidates if n==max(candidates)[0]])
    elif scope:
        where="s.act=%s"
        args=[scope]
    else:
        where="s.act IN ('bnss','bns','lsa','mva','coi','cpa')"
        args=[]
    if state and section:
        where+=r" AND s.body ~* %s"
        args.append(r"(^|[[:space:]])"+section[1]+r"[.][[:space:]]")
    with connect() as db:
        db.execute("SET TRANSACTION READ ONLY")
        rows=db.execute("""WITH scores AS (
            SELECT c.code,max(1-(embedding <=> %s::vector)) AS sim,
              max(ts_rank(keywords,to_tsquery('english',%s))) AS kw
            FROM legal_chunks c JOIN legal_sections s USING(code)
            WHERE """+where+""" GROUP BY c.code)
            SELECT code,sim,kw,title,case when %s then body else '' end FROM scores JOIN legal_sections USING(code)
            WHERE code=ANY(%s) OR (kw>0 AND sim>0.15)
            ORDER BY (code=ANY(%s)) DESC,sim+least(kw,0.25) DESC LIMIT 120""",
            (vector,terms,*args,bool(state and section),list(boosts),list(boosts))).fetchall()
    scored=[]
    for code,sim,kw,title,body in rows:
        overlap=len(set(re.findall('[a-z0-9]+',title.lower()))&set(tokens))
        if code not in boosts and sim < (.28 if state and overlap else .37 if scope else .43):continue
        score=boosts.get(code,0)+sim+min(kw,0.25)+min(.13*overlap,.65) 
        if state and section:
            heading=re.search(r'(?:^|\s)'+section[1]+r'\.\s+(.{1,160})',body,re.I)
            if not heading:continue
            sample=heading[1].lower()
            if re.match(r'(omitted by|subs\.|inserted by|ins\.|si\.no)',sample):continue
            if 'arrangement of sections' in body.lower() or re.search(r'\s'+str(int(re.match('[0-9]+',section[1])[0])+1)+r'\.\s',sample[:75]):score-=.65
            if re.search(r'\(1\)|\bshall\b|\bwhere\b|—',sample[:100]):score+=.85
        scored.append((score,code))
    scored.sort(reverse=True)
    hits=[take(code) for score,code in scored[:1 if state and section else 2] if score>=scored[0][0]-.24 or (code in boosts and not labels)]
    return json.dumps(hits)

@mcp.tool()
def verified_rule(query: str) -> str:
    """Retrieve a rule checked against a pinned source PDF."""
    from verified import answer
    return json.dumps({"reply":answer(query, lambda q: json.loads(search_laws(q)))})

if __name__=="__main__":
    mcp.run(transport="stdio")
