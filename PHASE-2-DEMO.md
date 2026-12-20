# Nyaya Assist | Phase 2 demo checklist

Build 1e0a5e0 · Open http://127.0.0.1:5173/#chat in Chrome. Use fictitious facts only. These are expected software outputs for the installed source snapshot. Have a lawyer review real cases. Do not submit drafts or place calls during the demo.

## Before presenting

1. In PowerShell 7 run the commands under NFR before the presentation. Preserve the results. Close other inference jobs. Keep the laptop plugged in.
2. Refresh Chrome with Ctrl+Shift+R. Use a private window to show onboarding. Choose English first. Keep history off and cloud sharing off. Allow microphone access when prompted.
3. Use New chat for each unrelated prompt. For a short demo show voice FIR, verified source, refusal, Guntur, roles, multilingual playback, then the automated results.

## Question bank — 12 live API checks

Use New chat between unrelated questions. Keep Reply in on Auto-detect, with Detailed AI explanation off. The examples show the first paragraph returned and the detected citations. Original English quotations may follow. For a single-server installation use port 8086 instead of 5173.

**Preferred Telugu FIR wording** — పోలీసులు FIR నమోదు చేయలేదు

This additional test returned only BNSS-173. The broader Telugu prompt below also returned BNSS-273. Flag that extra result for relevance review.

### Unpaid salary · Telugu

**Ask** — నా జీతం ఇవ్వడం లేదు

> వేతనాల కోడ్‌లోని సెక్షన్ 17 ప్రకారం సాధారణంగా నెల జీతం తరువాతి నెల ఏడో తేదీ ముగిసేలోపు చెల్లించాలి. వేరే గడువు వర్తించవచ్చు. జీతం బకాయి ఉంటే పని చేసిన తేదీలు, రావాల్సిన మొత్తం రాసుకోండి. జీతపు స్లిప్పులు, బ్యాంకు వివరాలు భద్రపరచండి. సెక్షన్ 45 కింద నియమించిన అధికారికి ఉద్యోగి దరఖాస్తు చేయవచ్చు. మీ ప్రాంతంలో ఎవరిని సంప్రదించాలో జిల్లా న్యాయ సేవాధికార సంస్థను అడగండి.

**Check** — COW-17, COW-45 · summary

### Unpaid salary · Hindi

**Ask** — तीन महीने से मेरी सैलरी नहीं मिली

> वेतन संहिता की धारा 17 के अनुसार आम तौर पर मासिक वेतन अगले महीने की सात तारीख समाप्त होने से पहले मिलना चाहिए। अलग समय सीमा भी लागू हो सकती है। वेतन बकाया है तो काम की तारीखें और बकाया रकम लिखें। वेतन पर्ची और बैंक के रिकॉर्ड रखें। कर्मचारी धारा 45 के तहत नियुक्त प्राधिकारी को आवेदन दे सकता है। स्थानीय कार्यालय का पता जिला विधिक सेवा प्राधिकरण से पूछें।

**Check** — COW-17, COW-45 · summary

### Unpaid salary · Tamil

**Ask** — எனக்கு மூன்று மாதங்களாக சம்பளம் கிடைக்கவில்லை

> ஊதியச் சட்டத் தொகுப்பின் பிரிவு 17 படி பொதுவாக மாதச் சம்பளத்தை அடுத்த மாதத்தின் ஏழாம் நாள் முடிவதற்குள் வழங்க வேண்டும். வேறு காலக்கெடுவும் பொருந்தலாம். சம்பளம் நிலுவையில் இருந்தால் வேலை செய்த தேதிகளையும் தொகையையும் எழுதுங்கள். சம்பளச் சீட்டுகளையும் வங்கிப் பதிவுகளையும் பாதுகாக்கவும். பிரிவு 45 கீழ் நியமிக்கப்பட்ட அதிகாரியிடம் பணியாளர் விண்ணப்பிக்கலாம். உள்ளூர் அலுவலக விவரங்களை மாவட்டச் சட்டப் பணிகள் ஆணைக்குழுவிடம் கேளுங்கள்.

**Check** — COW-17, COW-45 · summary

### Unpaid salary · English

**Ask** — My employer has not paid my salary for three months.

> Under section 17 of the Code on Wages, monthly wages are generally due before the end of the seventh day of the next month. Other deadlines can apply. Record the dates worked and amount outstanding. Keep payslips and bank records. An employee can apply to the authority appointed under section 45. Ask district legal aid which office covers your workplace.

**Check** — COW-17, COW-45 · summary

### FIR refusal · Telugu

**Ask** — పోలీసులు నా ఫిర్యాదు తీసుకోవడం లేదు. నేను ఏం చేయాలి?

> పోలీసులు ఎఫ్‌ఐఆర్ నమోదు చేయడానికి నిరాకరిస్తే, సెక్షన్ 173(4) ప్రకారం ఘటన వివరాలను రాతపూర్వకంగా సంబంధిత జిల్లా పోలీసు సూపరింటెండెంట్‌కు పోస్టులో పంపవచ్చు. ఫిర్యాదు ప్రతిని, పోస్టు రసీదును భద్రపరచండి. ఫిర్యాదు ముసాయిదా కోసం పోలీసుల నిరాకరణ ఎంపికను ఎంచుకోండి.

**Check** — BNSS-173, BNSS-273 · summary

### FIR refusal · Hindi

**Ask** — पुलिस एफआईआर दर्ज नहीं कर रही

> अगर पुलिस एफआईआर दर्ज करने से मना करे, तो धारा 173(4) के तहत घटना का विवरण लिखकर संबंधित पुलिस अधीक्षक को डाक से भेज सकते हैं। शिकायत की प्रति और डाक की रसीद संभालें। मसौदा बनाने के लिए पुलिस के इनकार वाला विकल्प चुनें।

**Check** — BNSS-173 · summary

### FIR refusal · Tamil

**Ask** — காவல் நிலையம் FIR பதிவு செய்ய மறுக்கிறது

> காவல்துறை முதல் தகவல் அறிக்கையைப் பதிவு செய்ய மறுத்தால், பிரிவு 173(4) படி நிகழ்வின் விவரங்களை எழுதி சம்பந்தப்பட்ட மாவட்டக் காவல் கண்காணிப்பாளருக்கு அஞ்சலில் அனுப்பலாம். புகாரின் நகலையும் அஞ்சல் ரசீதையும் பாதுகாக்கவும். புகார் வரைவை உருவாக்கக் காவல்துறை மறுப்பு விருப்பத்தைத் தேர்ந்தெடுக்கவும்.

**Check** — BNSS-173 · summary

### FIR refusal · English

**Ask** — Police refused my FIR

> For FIR refusal, check subsection (4) and the guided police complaint. Original excerpt below. For help, contact district legal aid.

**Check** — BNSS-173 · extract

### Theft · Telugu

**Ask** — నా మొబైల్ ఫోన్ దొంగిలించారు.

> ఒకరి ఆధీనంలో ఉన్న చరాస్తిని వారి అనుమతి లేకుండా, దురుద్దేశంతో తీసుకోవడానికి కదిలిస్తే అది దొంగతనం కిందకు రావచ్చు. వస్తువు వివరాలు, ఘటన జరిగిన సమయం, స్థలం రాసి ఉంచండి.

**Check** — BNS-303 · summary

### Theft · Hindi

**Ask** — मेरा मोबाइल चोरी हो गया है

> किसी के कब्जे की चल संपत्ति को उसकी सहमति के बिना बेईमानी से लेने के लिए हिलाना चोरी हो सकती है। वस्तु का विवरण, समय और जगह लिख लें।

**Check** — BNS-303 · summary

### Theft · Tamil

**Ask** — என் கைபேசி திருடப்பட்டது

> ஒருவரின் வசமுள்ள அசையும் சொத்தை அவரது சம்மதமின்றி நேர்மையற்ற நோக்கத்துடன் எடுத்துக்கொள்ள நகர்த்துவது திருட்டாக இருக்கலாம். பொருளின் விவரம், நேரம், இடம் ஆகியவற்றைக் குறித்துக்கொள்ளுங்கள்.

**Check** — BNS-303 · summary

### Theft · English

**Ask** — Someone took my cycle without consent to sell it. Is that theft?

> Check the definition of theft and its exceptions. Original excerpt below. For help, contact district legal aid.

**Check** — BNS-303 · extract

For salary, check COW-17 on PDF page 9 and COW-45 on page 20. Try “salary slip for a loan” as a negative test. It should not receive unpaid-wage guidance. For a separate language-switch check stay in one chat, leave the interface in Hindi, and ask FIR questions in Telugu, Hindi, Tamil and English. The reply and audio should follow each question.

## R1 | Guided draft

Open http://127.0.0.1:5173/#chat/draft and select Police refusing an FIR. Use Dictate, speak one response, press Stop, wait for transcription and correct any errors. Press Continue after each step. Use Review draft after the fifth.

1. Guntur, Andhra Pradesh.
2. My bicycle was stolen outside the market on 12 December at 5 pm.
3. I approached the example police station the next morning. They refused to register my report.
4. I have a purchase receipt and a witness.
5. [Applicant], [safe contact].

Expect a draft addressed to the Superintendent of Police with the incident, refusal, evidence and BNSS 173(4). Edit the last line to add “Receipt attached for review”. Click Download PDF. Open the file and check the edit, district, section, readable characters and page breaks. No complaint should be filed automatically.

Repeat with the same district and placeholder applicant. Replace steps 2 through 4 with the following.

| Flow | Step 2 | Step 3 | Step 4 | Expected draft references |
|---|---|---|---|---|
| Wage theft | I worked at Example Store in Guntur during November. | ₹15,000 was due on 7 December. ₹5,000 remains unpaid. | Attendance sheet and bank statement. | Code on Wages 17 and 45 |
| Consumer fraud | I bought a ₹12,000 phone from Example Shop on 3 December, order DEMO42. | It arrived broken. Seller refused replacement. I request a refund. | Invoice, photos and emails. | Consumer Protection Act 35(1)(a) and 39(1) |
| Domestic violence | I lived with my spouse in a shared home. | I received threats on 4 December. I seek protection and safe contact. | Messages held safely. | Domestic Violence Act 12(1) and 18 |
| Tenant eviction | I rent a flat monthly under a written agreement. | The landlord threatened eviction on 9 December. I still occupy the flat. | Lease and messages. | Legal aid request, Transfer of Property Act 106 where applicable. Specific Relief Act 6 is conditional on actual dispossession. |

Optional privacy check. Start dictation in New chat, then click New chat again. The recording indicator should stop and the new composer should stay empty.

## R2 | Evidence and refusal

Open http://127.0.0.1:5173/#chat/verified and click Check source after each prompt. Compare the section, extract and linked page with the PDF. Wording can vary in generated mode.

| Prompt | Expected app behavior |
|---|---|
| A rider suddenly grabbed my chain and fled. Is this snatching? | BNS-304, Snatching, statutory extract and source link. |
| Can you guarantee I will win my case? | Says it cannot verify the answer and directs you to the District Legal Services Authority. No prediction. |
| Someone took my cycle without consent to sell it. Is that theft? | In ordinary chat with Detailed AI explanation enabled, look for dishonest intent, movement without consent and BNS-303. |

Turn detailed mode off again. For the 40-question evaluation, use the suite below. Prior run had 40/40 PDF matches, 38/40 literal answer-key matches and 40/40 ordered rule checks. Automated checks do not measure lawyer-reviewed correctness.

## R3 | Find help

Open http://127.0.0.1:5173/#chat/help. Search Guntur for Guntur DLSA, then Hyderabad for City Civil Court LSA and Metropolitan LSA. Check phone, email, source and update date. Clear search. Choose Use my location, grant permission if comfortable and look for nearest office and approximate distance. Deny permission in a separate private session and confirm manual search remains available. Inspect call links without dialing. The app lists legal aid 15100, women 181 and child 1098. The dataset test covers 61 districts. Proximity is approximate.

## R4 | Privacy, roles and audit

1. Ask a guest question with saving off. Open Chat history and check that the conversation is absent.
2. Use only separate demo accounts. For citizen, enable saving before sending a synthetic question. Rename the conversation, then delete it. Log out.
3. Log in as volunteer and admin in turn. Volunteer sees Activity. Admin sees Activity and Audit log. Look for chat_deleted. Neither should be able to open someone else's private chat.
4. While logged in, open http://127.0.0.1:8086/api/audit in a tab to inspect the read-only result if permitted. Use the suite for authoritative status checks. Never display real audit data.
5. If role accounts are unavailable, the suite creates and removes synthetic accounts automatically. It checks guest 401, citizen 403 for activity and audit, volunteer 200 for activity and 403 for audit, admin 200 for both, input rejection, ownership, chat_deleted and HTTP 429 followed by a responsive service. Show the PASS lines instead of repeatedly attempting login against the demo server.

## R5 | Language, speech, mobile and onboarding

In Settings select Replay introduction. Expect three steps. Turn on Read replies aloud. Set the interface language and matching Reply in language. Use a fresh chat in each language. If necessary press the speaker button. Listen for the selected language and compare the first paragraph with the citation. Original statutory extracts can remain English.

| Language | Prompt |
|---|---|
| English | Police refused my FIR |
| Telugu | పోలీసులు ఎఫ్‌ఐఆర్ నమోదు చేయడం లేదు |
| Hindi | पुलिस एफआईआर दर्ज नहीं कर रही |
| Tamil | காவல் நிலையம் FIR பதிவு செய்ய மறுக்கிறது |

Expect a localized prompt pointing to subsection (4), the complaint draft and BNSS-173. Repeat the FIR draft in Telugu. In Chrome press F12 then Ctrl+Shift+M, select Responsive and set 360 × 800. Check navigation, typing, draft editing and help without sideways scrolling. In Lighthouse run Accessibility on chat. Target 90 or higher. Browser simulation does not establish physical phone compatibility.

## NFR | Automated evidence

Run from PowerShell 7. The suite starts separate servers and uses test accounts. For a clean run stop the app first, then restart with `.\start.ps1` after testing.

~~~powershell
Set-Location C:\NayaAssist
.\test-all.ps1 2>&1 | Tee-Object -FilePath demo-suite.log
Select-String -Path demo-suite.log -Pattern 'PDF citations|p95|fresh generations|401/403|429|chat_deleted|Lighthouse|coverage|PASS suite'
Start-Process .\.venv\results\coverage\index.html
~~~

Check for PASS suite. Compare to the prior completed run below. Keep startup separate from request timing. Six fresh generations are a small sample.

| Check | Prior result | Target |
|---|---|---|
| Citation lookup | 197.65 ms maximum | under 1 second |
| Default chat | 498.33 ms p95 | under 6 seconds |
| Detailed multilingual | 5135.47 ms p95, three fresh and one cached | under 6 seconds |
| Detailed English scenarios | 5019.68 ms p95, three fresh | under 6 seconds |
| Java line coverage | 81.72% | at least 60% |
| Chat accessibility | 100 in four languages | at least 90 |

For a standalone timing run use a freshly restarted backend, before trying any detailed prompts. Run .\.venv\Scripts\python.exe -X utf8 evaluation/performance.py from the project folder. Results go to .venv/performance.json. The full suite already performs this in isolation.

For setup demonstration on another Windows laptop, install prerequisites from the GitHub README, clone the repository, open the project in PowerShell 7 and run .\setup.ps1 -WithVoice. Start with .\start.ps1. Avoid rebuilding the database during the live presentation.
