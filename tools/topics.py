"""Multilingual subject headings for ranking only. No response text."""
import re
# One or more alternative phrases per concept. A '&' joins required concepts.
HEADINGS = """
BNSS-48 custody|arrest&notified|notification&person|relative|friend
LSA-12 prisoner|custody|child|woman&legal services|legal aid
BNS-303 theft|stole|దొంగత|dongatan
BNS-304 snatch|లాక్కు|లాగేస|laakk|స్నాచ
BNS-308 extortion|బలవంతపు వసూ
BNS-309 robbery|దోపిడీ
BNS-310 dacoity|గుంపు దోపిడీ
BNS-316 breach of trust|నమ్మకద్రోహ
BNS-318 cheating|మోస
BNS-319 personation|వేషధారణ|నటించి
BNS-324 mischief|ఆస్తి నష్ట
BNS-329 trespass|అక్రమ ప్రవేశ
BNS-336 forgery|ఫోర్జరీ
BNS-356 defamation|పరువు నష్ట|పరువు తీస|పరువు తీశ
BNS-77 voyeurism|వాయరిజ|రహస్యంగా వీడియో
BNS-85 cruelty|క్రూరత్వ&husband|భర్త
BNS-86 cruelty|క్రూరత్వ&demand|ఆస్తి|aasthi|defined
BNS-126 wrongful restraint|అడ్డగింత
BNS-127 wrongful confinement|అక్రమ నిర్బంధ
BNS-281 rash driving|నిర్లక్ష్య డ్రైవింగ్
BNS-285 public way|బహిరంగ దారి&obstruction|blocking|ఆటంక
BNS-317 stolen property|stolen|దొంగిలి&receiv|కొన|తెలిసి|telisi
BNS-325 animal|కుక్క|dog&kill|విషం|poison|visham
BNS-146 compulsory labour|బలవంతపు శ్రమ
BNSS-174 non cognizable|నాన్ కాగ్నిజ
BNSS-181 statement|వాంగ్మూల&police|పోలీస
BNSS-47 grounds of arrest|arrest grounds|కారణాలు&arrest|అరెస్ట్
BNSS-48 arrest|అరెస్ట్&relative|friend|బంధు|స్నేహిత
BNSS-58 arrest|అరెస్ట్&24|twenty four|eppatlopu
BNSS-43 sunset|సూర్యాస్తమ
BNSS-46 unnecessary restraint|అనవసర బల
BNSS-56 custody|అరెస్ట్|arrest&health|ఆరోగ్య
BNSS-53 arrest|అరెస్ట్&medical examination|వైద్య పరీక్ష
BNSS-482 anticipatory bail|ముందస్తు బెయిల్|munduga bail|pre arrest bail
BNSS-478 bailable offence|బెయిలబుల్
BNSS-144 maintenance|భరణం&wife|father|mother|parent|child|భార్య|తండ్రి|తల్లి
BNSS-63 summons|సమన్ల&electronic|ఎలక్ట్రానిక్
BNSS-72 arrest warrant|వారెంట్&expir|రద్దు|రద్దవ
BNSS-105 search|సోదా&seizure|జప్తు&video|వీడియో
BNSS-396 victim compensation|బాధితుల పరిహార
BNSS-397 hospital|ఆసుపత్రి&acid|యాసిడ్
MVA-3 driving licence|licence|license|లైసెన్స్&drive|driving|నడప|car
MVA-4 drive|car|driving|కారు&age|year|ఏళ్ల|ella
MVA-5 owner|యజమాని&licence|unlicensed|లైసెన్స్
MVA-39 registration|రిజిస్ట్రేషన్&without|లేకుండా|lekunda
MVA-52 alteration|alter|మార్పు&vehicle|car|కారు|కారులో
MVA-66 permit|పర్మిట్&transport|రవాణా
MVA-128 pillion|motorcycle|బైక్&ఇద్దరు|two|passengers
MVA-146 insurance|బీమా&third party|థర్డ్ పార్టీ
MVA-194B seat belt|safety belt|సీటు బెల్టు
MVA-185 drunk driving|driving drunk|మద్యం తాగి
MVA-184 dangerous driving|handheld phone|ప్రమాదకర డ్రైవింగ
MVA-183 speed limit|excessive speed|వేగ పరిమితి
MVA-194E ambulance|ఫైర్ ఇంజన్|అంబులెన్స|emergency vehicle
MVA-134 driver|డ్రైవర్&accident|ప్రమాదం&injur|గాయ
MVA-134A good samaritan|గుడ్ సమారిటన్
MVA-122 dangerous position|ప్రమాదకరంగా&park|truck|vehicle|లారీ
MVA-130 licence|లైసెన్స్&produce|చూపా|uniform
CPA-69 limitation|deadline|కాలపరిమితి|ఆలస్య|late consumer|time limit&consumer|వినియోగ
CPA-34 district|జిల్లా&jurisdiction|పరిధి|where i live
CPA-41 appeal|అప్పీల్&district|జిల్లా&commission|కమిష
CPA-40 review|సమీక్ష&district|జిల్లా&commission|కమిష
CPA-84 manufacturer|తయారీదారు&defect|లోప
CPA-85 product service provider|ఉత్పత్తి సేవ
CPA-86 product seller|అమ్మకందారు
CPA-21 misleading ad|తప్పుదారి పట్టించే ప్రకటన
CPA-20 recall|వెనక్కి రప్పించ&goods|వస్తువు
CPA-37 mediation|మధ్యవర్తిత్వ&consumer|వినియోగ
CPA-2 consumer|వినియోగ&resale|మళ్ళీ అమ్మ
CPA-38 laboratory test|ప్రయోగశాల&consumer|వినియోగ
LSA-13 prima facie|ప్రాథమికంగా&legal aid|న్యాయ సహాయ
LSA-21 lok adalat|లోక్ అదాలత్&award|అవార్డు
LSA-19 lok adalat|లోక్ అదాలత్&compoundable|రాజీ
COI-17 untouchability|అంటరానిత|antaranitan
COI-16 employment|job|ఉద్యోగ&government|public|ప్రభుత్వ&caste|కులం|equality
COI-15 shop|షాపు&religion|మతం|caste
COI-24 factory|factories|ఫ్యాక్టరీ&child|పిల్ల|year|ella
COI-23 forced labour|వెట్టి చాకిరీ
COI-300A property|ఆస్తి&authority of law|చట్టం&government|ప్రభుత్వ
COI-20 compelled|forced&accused&witness against
COI-20 twice|రెండుసార్లు&punish|శిక్ష
COI-25 religion|మతా&practice|practise|ఆచరించ|public order
"""
INDEX=[]
for line in HEADINGS.strip().splitlines():
    code,terms=line.split(' ',1)
    INDEX.append((code,[group.split('|') for group in terms.split('&')]))

def subjects(query):
    text=re.sub(r'[-\s]+',' ',query.casefold())
    for code,groups in INDEX:
        if code=='BNS-303' and ('robbery' in text or 'దోపిడీ' in text):continue
        if code=='BNSS-478' and 'non bailable' in text:continue
        if all(any(t in text for t in group) for group in groups):
            yield code,1.15+.32*len(groups)
