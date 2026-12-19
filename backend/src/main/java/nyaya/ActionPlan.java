package nyaya;

import java.util.Locale;

/** Practical steps stay available even when inference or retrieval is offline. */
final class ActionPlan {
    static String topic(String question) {
        String q=question.toLowerCase(Locale.ROOT).replaceAll("\\s+"," ");
        if(q.matches(".*(witness|సాక్షి|సాక్ష్య|saakshi|sakshi).*") &&
           q.matches(".*(police|station|పోలీస|పోలిస్|స్టేషన్|bnss|బీఎన్|పిలుస్తు).*") &&
           q.matches(".*(\\b(wom[ae]n|female|girl|mother|sister|wife)\\b|మహిళ|అమ్మాయి|విద్యార్థిని|స్త్రీ|భార్య|mahila|ammayi).*"))
            return "womanWitness";
        if(q.matches(".*(domestic (violence|abuse)|protection order|(?:husband|partner|spouse).{0,40}(?:hit|beat|abus|hurt|threat)|గృహ హింస|భర్త.{0,25}(కొట్ట|కొడుత|వేధి)|bhartha.{0,25}kott).*"))return "domestic";
        if(q.matches(".*(campus|college|hackathon|క్యాంపస్|క్యాంపసు|కాలేజ|కళాశాల|హ్యాకథాన్|యూనివర్సిటీ|university).*")
           && q.matches(".*(kick.{0,10}out|throw.{0,10}out|expel|told.{0,20}leave|asked.{0,20}leave|send.{0,15}out|discriminat|boys?.{0,35}girls?|girls?.{0,35}boys?|shut up|బయటికి|బయటకు|గెంట|మూసుకొని|మూసుకుని|వివక్ష|అమ్మాయి.{0,30}అబ్బాయి|అబ్బాయి.{0,30}అమ్మాయి|bayataki|bayatiki|ammayi.{0,30}abbayi).*"))return "campus";
        if(q.matches(".*(\\b(?:section|article|bnss|bns|cpa|act)\\s*\\d|సెక్షన్|ఆర్టికల్|punishment|penalty|what (is|counts as)|is (this|that|it) (theft|snatching)).*"))return null;
        if(q.matches(".*(police|fir\\b|పోలీస|పోలిస్|ఎఫ్.?ఐ.?ఆర్|స్టేషన్).*") && q.matches(".*(refus|reject|won.t (take|register)|wouldn.t|not (register|record|tak)|teesukov|tiskov|cheyatle|తీసుకోవడం లేదు|తీసుకోవట్లే|తీసుకోలే|తీసుకోరు|నిరాకర|చేయలే|చేయడం లేదు).*"))return "fir";
        if(q.matches(".*(wages?|salar(?:y|ies)|paycheck|employer.{0,35}(?:paid|paying|payment)|జీత|వేతన|కూలి డబ్బు|je+th?a?m|jitham|vetanam|సాలరీ).*"))return "wages";
        if(q.matches(".*(evict|landlord|tenant|tenancy|vacate|అద్దె|ఖాళీ చేయ|khaali chey|inti owner).*"))return "tenant";
        if(q.matches(".*(stolen|stole my|was robbed|దొంగిలించ|దొంగతనం|చోరీ|dongatan|dongilinch).*"))return "theft";
        if(q.matches(".*(defective|refund|faulty|damaged product|రిఫండ్|లోపం ఉన్న|పాడైన|చెడిపోయ|డబ్బు తిరిగి|వినియోగదారు).*"))return "consumer";
        if(q.matches(".*(witness|సాక్షి|saakshi|sakshi|స్టేషన్.{0,25}(రమ్మ|పిలు)|police.{0,30}(call|summon)|station.{0,25}ramman).*"))return "witness";
        return null;
    }

    static Model.Result followUp(String prior, String question, ReplyLanguage lang){
        if(!prior.startsWith("1. "))return null;
        boolean say=question.matches("(?is).*(what exactly should i say|what should i say|నేను సరిగ్గా ఏమని చెప్పాలి|emani cheppaali).*");
        boolean ignored=question.matches("(?is).*(they ignore me|they don't listen|స్పందించకపోతే|వినకపోతే|spandincha[kK]apothe).*");
        if(!say && !ignored)return null;
        for(String topic:java.util.List.of("womanWitness","wages","tenant","domestic","consumer","fir","theft","witness","general")){
            for(ReplyLanguage source:ReplyLanguage.values()){
                if(!prior.contains(content(topic,source).strip().lines().findFirst().orElseThrow()))continue;
                var steps=content(topic,lang).strip().split("\\n");
                String reply=say?"“"+steps[3]+"”\\n\\n"+steps[1]:steps[4]+"\\n\\n"+steps[2];
                return new Model.Result(reply+"\\n\\n"+steps[5],"follow-up",lang.tag);
            }
        }
        return null;
    }

    static Model.Result render(String topic, ReplyLanguage lang, String detail, String route) {
        String[] fields = content(topic,lang).strip().split("\\n");
        String[] titles=lang.pick(
            "What to do|How to do it|Where to go|What to say|If ignored|Next question|Helplines",
            "ఏం చేయాలి|ఎలా చేయాలి|ఎక్కడికి వెళ్లాలి|ఇలా చెప్పండి|స్పందన లేకపోతే|తదుపరి ప్రశ్న|సహాయ నంబర్లు",
            "Em cheyaali|Ela cheyaali|Ekkadiki vellaali|Ila cheppandi|Spandana lekapothe|Thadupari prashna|Sahaaya nambarlu").split("\\|");
        var text=new StringBuilder();
        for(int i=0;i<6;i++){
            if(i>0)text.append("\n\n");
            if(i<3)text.append(i+1).append(". ");
            text.append(titles[i]).append("\n").append(fields[i]);
        }
        text.append("\n\n").append(titles[6]).append("\n");
        if(topic.equals("domestic"))text.append(lang.pick("Emergency 112 · Women 181 · ","అత్యవసరం 112 · మహిళలు 181 · ","Emergency 112 · Mahilalu 181 · "));
        if(topic.equals("consumer"))text.append(lang.pick("Consumer 1915 · ","వినియోగదారులు 1915 · ","Consumer 1915 · "));
        text.append(lang.pick("Legal aid 15100","న్యాయ సహాయం 15100","Nyaya sahaayam 15100"));
        if(!topic.equals("domestic"))text.append(lang.pick(" · Emergency 112"," · అత్యవసరం 112"," · Emergency 112"));
        if(topic.equals("womanWitness")){
            text.append(lang.pick("""


                    What could happen to the officer?
                    A senior officer can review the evidence and order an inquiry. Proven misconduct may lead to disciplinary action. A complaint alone does not establish guilt or guarantee punishment.

                    What if they threaten you?
                    A threat to harm you or your family intended to cause alarm or force you to do something you have no legal duty to do may amount to criminal intimidation under BNS Section 351. If safe, keep the exact words and time. Call 112 for immediate danger.

                    Legal references
                    BNSS-179 · Attendance of witnesses during police investigation
                    BNS-351 · Criminal intimidation
                    NALSA · Free legal assistance for women""", """


                    అధికారిపై ఏ చర్యలు తీసుకోవచ్చు?
                    పై అధికారి ఆధారాలు పరిశీలించి విచారణకు ఆదేశించవచ్చు. తప్పు రుజువైతే క్రమశిక్షణ చర్యలు తీసుకోవచ్చు. ఫిర్యాదు చేసినంత మాత్రాన శిక్ష పడుతుందని చెప్పలేం.

                    బెదిరిస్తే ఏం చేయాలి?
                    మిమ్మల్ని భయపెట్టడానికి లేదా చట్టపరంగా చేయనవసరం లేని పని చేయించడానికి మీకో మీ కుటుంబానికో హాని చేస్తామని బెదిరిస్తే బీఎన్‌ఎస్ సెక్షన్ 351 వర్తించవచ్చు. సురక్షితమైతే ఆ మాటలు, సమయం నమోదు చేయండి. తక్షణ ప్రమాదంలో 112కు కాల్ చేయండి.

                    చట్ట ఆధారాలు
                    బీఎన్‌ఎస్‌ఎస్ సెక్షన్ 179 · పోలీసు దర్యాప్తులో సాక్షుల హాజరు
                    బీఎన్‌ఎస్ సెక్షన్ 351 · నేరపూరిత బెదిరింపు
                    నాల్సా · మహిళలకు ఉచిత న్యాయ సహాయం""", """


                    Adhikaari meeda charya?
                    Pai adhikaari vichaarana cheyinchavachchu. Thappu rujuvaithe charya undavachchu. Firyaadu chesthe siksha khaayam kaadu.

                    Bediristhe?
                    Bhayapettadaaniki leda cheyanakkaraleni pani cheyinchadaaniki haani chesthaamani bediristhe BNS 351 varthinchavachchu. Ventane pramaadam unte 112 ki call cheyandi.

                    Chatta aadhaaraalu
                    BNSS-179 · Saakshula haajaru
                    BNS-351 · Bedirimpulu
                    NALSA · Mahilalaku uchitha nyaya sahaayam"""));
        }
        if(!detail.isBlank())text.append("\n\n").append(detail);
        return new Model.Result(text.toString(),route,lang.tag);
    }

    // Each translation contains the same six fields in display order.
    private static String content(String topic, ReplyLanguage lang){
        return switch(topic){
            case "womanWitness" -> lang.pick("""
                    Under BNSS Section 179, a woman being questioned as a witness by investigating police cannot be required to attend away from her residence. She may go to the station voluntarily. A court summons is different and must not be ignored.
                    Ask for the written order and the officer’s name and station. Offer a time at home that works for you. Save messages, call logs and a copy of your reply.
                    District SP or Police Commissioner — report repeated pressure in writing and keep the receipt. Human Rights Commission — report a possible human rights violation. District Legal Services Authority — women can request free legal help.
                    I’m ready to cooperate as a witness. Under BNSS Section 179, please arrange to question me at home and confirm the time in writing.
                    You can say, “I am willing to cooperate at home. If the pressure continues, I will write to your senior officer and seek legal aid.”
                    Have you received a written police order, a court summons or only phone calls?
                    """, """
                    పోలీసు దర్యాప్తులో సాక్షిగా ఉన్న మహిళను ఆమె నివాసం కాకుండా వేరే చోట హాజరు కావాలని బలవంతం చేయరాదని బీఎన్‌ఎస్‌ఎస్ సెక్షన్ 179 చెబుతోంది. ఆమె ఇష్టపూర్వకంగా స్టేషన్‌కు వెళ్లవచ్చు. కోర్టు సమన్లు వేరు. వాటిని నిర్లక్ష్యం చేయవద్దు.
                    రాతపూర్వక ఉత్తర్వు, అధికారి పేరు, స్టేషన్ వివరాలు అడగండి. ఇంట్లో మీకు వీలైన సమయం చెప్పండి. సందేశాలు, కాల్ వివరాలు, మీ సమాధానం ప్రతిని దాచుకోండి.
                    జిల్లా ఎస్పీ లేదా పోలీస్ కమిషనర్ — ఒత్తిడి గురించి రాతపూర్వకంగా ఫిర్యాదు చేసి రసీదు తీసుకోండి. మానవ హక్కుల కమిషన్ — హక్కుల ఉల్లంఘన జరిగిందని భావిస్తే ఫిర్యాదు చేయండి. జిల్లా న్యాయ సేవాధికార సంస్థ — మహిళలు ఉచిత న్యాయ సహాయం కోరవచ్చు.
                    సాక్షిగా దర్యాప్తుకు సహకరించడానికి సిద్ధంగా ఉన్నాను. బీఎన్‌ఎస్‌ఎస్ సెక్షన్ 179 ప్రకారం దయచేసి మా ఇంట్లోనే నన్ను ప్రశ్నించండి. సమయాన్ని రాతపూర్వకంగా తెలియజేయండి.
                    ఇలా చెప్పండి, “ఇంట్లో విచారణకు సహకరిస్తాను. ఒత్తిడి కొనసాగితే మీ పై అధికారికి రాతపూర్వకంగా ఫిర్యాదు చేసి న్యాయ సహాయం కోరుతాను.”
                    మీకు పోలీసుల నుంచి రాతపూర్వక ఉత్తర్వు వచ్చిందా, కోర్టు సమన్లు వచ్చాయా, లేక ఫోన్ కాల్స్ మాత్రమే వచ్చాయా?
                    """, """
                    BNSS 179 prakaaram mahilaa saakshini inti bayata haajaru kaavaalani police balavantham cheyakoodadu. Ishtamaithe station ki vellavachchu. Court summons ni nirlakshyam cheyakandi.
                    Raathapoorvaka utharvu adagandi. Intlo veelaina samayam cheppandi. Calls, messages, officer vivaraalu daachukondi.
                    SP leda Commissioner ki firyaadu ivvandi. Hakkula ullanghanaku Human Rights Commission ni, uchitha nyaya sahaayaaniki DLSA ni sampradinchandi.
                    Nenu saakshigaa sahakaristhaanu. BNSS 179 prakaaram intlo prashninchandi. Samayam raasi pampandi.
                    Ottidi konasaagithe pai adhikaariki firyaadu chesi nyaya sahaayam korathaanu ani cheppandi.
                    Police notice vachchindaa, court summons aa, leka phone calls maatrame naa?
                    """);
            case "wages" -> lang.pick("""
                    Request the unpaid salary in writing. List each pay period and the balance due.
                    Compare the agreed pay with deposits for each month. Attach copies of payslips, attendance records and relevant messages. Send the request to payroll or your employer and keep proof of delivery.
                    Contact the labour office where you worked. Ask which authority handles your claim.
                    Please confirm the outstanding wages and payment date in writing.
                    If there’s no reply, take your records to the labour office. Ask for an acknowledgement and check filing deadlines with legal aid.
                    Which state did you work in, and were you an employee or contractor?
                    """, """
                    బకాయి జీతం చెల్లించాలని రాతపూర్వకంగా అడగండి. ఏ నెలకు ఎంత రావాలో రాయండి.
                    ప్రతి నెల రావాల్సిన జీతాన్ని బ్యాంకులో జమ అయిన మొత్తంతో పోల్చండి. జీతపు స్లిప్పులు, హాజరు వివరాలు, సందేశాల ప్రతులు జత చేయండి. జీతాల విభాగానికి లేదా యజమానికి పంపి, పంపినట్లు ఆధారం దాచుకోండి.
                    మీరు పనిచేసిన ప్రాంతంలోని కార్మిక శాఖ కార్యాలయాన్ని సంప్రదించండి. మీ ఫిర్యాదు ఎవరికి ఇవ్వాలో అడగండి.
                    నాకు రావాల్సిన జీతం ఎంత, ఎప్పుడు చెల్లిస్తారో దయచేసి రాతపూర్వకంగా తెలియజేయండి.
                    సమాధానం రాకపోతే ఆధారాలతో కార్మిక శాఖకు ఫిర్యాదు చేసి రసీదు అడగండి. దరఖాస్తు గడువు గురించి న్యాయ సహాయ కేంద్రంలో తెలుసుకోండి.
                    మీరు ఏ రాష్ట్రంలో పనిచేశారు? ఉద్యోగిగా చేశారా, కాంట్రాక్టర్‌గా చేశారా?
                    """, """
                    Bakaayi jeetam kosam raathapoorvakanga adagandi. E nelaki entha raavaalo raayandi.
                    Payslips, haajaru, bank vivaraalu, sandeshaalu, mee request copy daachukondi.
                    Meeru pani chesina praanthamlo labour office ni sampradinchi evariki firyaadu cheyaalo adagandi.
                    Naaku raavaalsina jeetam entha, eppudu chellisthaaro raathapoorvakanga teliyajeyandi.
                    Samaadhaanam raakapothe aadhaaraalatho labour office lo firyaadu chesi raseedu adagandi. Gaduvu kosam nyaya sahaayam pondandi.
                    E rashtramlo pani chesaaru? Udyogigaa leda contractor gaa?
                    """);
            case "tenant" -> lang.pick("""
                    Check the date on any eviction notice or court order. Do not miss a hearing.
                    Keep your lease, rent receipts, messages and photos of any changed locks.
                    Take the papers to district legal aid promptly for a review of local tenancy rules.
                    Please give me the reasons and the proposed date in writing.
                    If locked out, avoid confrontation. Ask a legal aid lawyer about urgent relief and any deadline.
                    Which state is the property in? Did you receive a written notice?
                    """, """
                    ఇల్లు ఖాళీ చేయమన్న నోటీసు లేదా కోర్టు ఉత్తర్వుపై తేదీ చూడండి. విచారణకు తప్పకుండా వెళ్లండి.
                    అద్దె ఒప్పందం, రసీదులు, సందేశాలు, తాళాలు మార్చితే వాటి ఫొటోలు భద్రపరచండి.
                    స్థానిక అద్దె నిబంధనల గురించి తెలుసుకోవడానికి పత్రాలతో వెంటనే జిల్లా న్యాయ సహాయ కేంద్రానికి వెళ్లండి.
                    ఇల్లు ఖాళీ చేయమనడానికి కారణం, తేదీ రాతపూర్వకంగా ఇవ్వండి.
                    ఇంట్లోకి రానివ్వకపోతే గొడవకు దిగకండి. తక్షణ సహాయం, గడువుల గురించి న్యాయవాదిని అడగండి.
                    ఇల్లు ఏ రాష్ట్రంలో ఉంది? రాతపూర్వక నోటీసు అందిందా?
                    """, """
                    Notice leda court order thedi choodandi. Vichaaranaku tappaka vellandi.
                    Rent agreement, raseedulu, sandeshaalu daachukondi.
                    Patraalatho ventane jilla nyaya sahaaya kendraniki vellandi.
                    Illu khaali cheyamane kaaranam, thedi raathapoorvakanga ivvandi.
                    Lopaliki raanivvakapothe godava padakandi. Atyavasara sahaayam, gaduvu gurinchi lawyer ni adagandi.
                    Illu e rashtramlo undi? Notice vachchindaa?
                    """);
            case "domestic" -> lang.pick("""
                    Put your safety first. If you are in immediate danger, call 112 when safe.
                    Use a private device. Save messages or medical records only if safe.
                    Ask a Protection Officer or district legal aid lawyer about a protection order.
                    I need help staying safe. Please contact me only in the way we agree on.
                    If you cannot reach the officer, try the women’s helpline or district legal aid. Do not risk your safety to collect evidence.
                    Are you safe to continue chatting?
                    """, """
                    ముందుగా మీ భద్రత చూసుకోండి. తక్షణ ప్రమాదం ఉంటే సురక్షితంగా వీలైన వెంటనే 112కు కాల్ చేయండి.
                    మీరు మాత్రమే వాడే పరికరం ఉపయోగించండి. ప్రమాదం లేకపోతేనే సందేశాలు, వైద్య పత్రాలు దాచుకోండి.
                    రక్షణ ఉత్తర్వుల గురించి రక్షణ అధికారి లేదా జిల్లా న్యాయ సహాయ న్యాయవాదిని అడగండి.
                    నాకు రక్షణ కావాలి. మనం నిర్ణయించిన సురక్షిత పద్ధతిలో మాత్రమే నన్ను సంప్రదించండి.
                    అధికారి అందుబాటులో లేకపోతే మహిళా హెల్ప్‌లైన్ లేదా జిల్లా న్యాయ సహాయ కేంద్రాన్ని సంప్రదించండి. ఆధారాల కోసం ప్రమాదంలో పడకండి.
                    ఇప్పుడు మీరు సురక్షితంగా మాట్లాడగలరా?
                    """, """
                    Mundu mee bhadratha choosukondi. Ventane pramaadam unte surakshitanga 112 ki call cheyandi.
                    Mee sontha parikaram vaadandi. Surakshitam ayithene sandeshaalu daachukondi.
                    Rakshana kosam Protection Officer leda jilla nyaya sahaaya lawyer ni adagandi.
                    Naaku rakshana kaavaali. Manam nirnayinchina vidhamga maatrame nannu sampradinchandi.
                    Adhikaari dorakakapothe mahilaa helpline leda jilla nyaya sahaayam pondandi.
                    Ippudu surakshitanga maatlaadagalaraa?
                    """);
            case "consumer" -> lang.pick("""
                    Ask the seller in writing for the remedy you want, such as repair or a refund.
                    Keep the invoice, photos of the defect, order details and seller’s response.
                    Contact the National Consumer Helpline for help with a grievance.
                    Please confirm how you will resolve this complaint and by when.
                    Keep the reference number. If unresolved, check which Consumer Commission can hear the complaint. A helpline grievance is separate from filing a case.
                    What did you buy and how did the seller respond?
                    """, """
                    మరమ్మతు లేదా డబ్బు వాపసు వంటి మీకు కావలసిన పరిష్కారాన్ని విక్రేతకు రాసి ఇవ్వండి.
                    బిల్లు, లోపం ఫొటోలు, ఆర్డర్ వివరాలు, విక్రేత సమాధానం భద్రపరచండి.
                    ఫిర్యాదుకు సహాయం కోసం జాతీయ వినియోగదారుల హెల్ప్‌లైన్‌ను సంప్రదించండి.
                    నా ఫిర్యాదును ఎలా, ఎప్పటిలోగా పరిష్కరిస్తారో చెప్పండి.
                    ఫిర్యాదు సంఖ్య దాచుకోండి. సమస్య తీరకపోతే ఏ వినియోగదారుల కమిషన్‌లో కేసు వేయాలో తెలుసుకోండి. హెల్ప్‌లైన్‌కు ఫిర్యాదు చేయడం వేరు, కేసు వేయడం వేరు.
                    మీరు ఏమి కొన్నారు? విక్రేత ఏమన్నారు?
                    """, """
                    Repair leda refund kosam seller ki raasi ivvandi.
                    Billu, lopam photolu, order vivaraalu, seller samaadhaanam daachukondi.
                    National Consumer Helpline ni sampradinchandi.
                    Naa firyaadunu ela, eppatiki parishkaristhaaro cheppandi.
                    Firyaadu sankhya daachukondi. Samasya theerakapothe e Consumer Commission lo case veyyaalo adagandi.
                    Emi konnaaru? Seller emannaaru?
                    """);
            case "fir" -> lang.pick("""
                    Write down the incident and when the police refused to record your complaint.
                    Keep a signed copy, supporting records and proof of delivery.
                    For a cognizable offence, send the facts by post to the Superintendent of Police concerned.
                    Please review the refusal to record my complaint and acknowledge receipt.
                    If there is still no action, ask a legal aid lawyer about applying to the Magistrate under BNSS 173(4).
                    Which district did you approach, and did you get an acknowledgement?
                    """, """
                    ఘటన వివరాలు, పోలీసులు ఎప్పుడు ఫిర్యాదు తీసుకోలేదో రాయండి.
                    సంతకం చేసిన ప్రతి, ఆధారాలు, పోస్టు రసీదు దాచుకోండి.
                    కాగ్నిజబుల్ నేరానికి సంబంధించిన సమాచారాన్ని సంబంధిత జిల్లా పోలీసు సూపరింటెండెంట్‌కు పోస్టులో పంపవచ్చు.
                    నా ఫిర్యాదు నమోదు చేయకపోవడాన్ని పరిశీలించి, ఫిర్యాదు అందినట్లు రసీదు ఇవ్వండి.
                    ఇంకా చర్య లేకపోతే బీఎన్‌ఎస్‌ఎస్ 173(4) ప్రకారం మేజిస్ట్రేట్‌ను ఎలా ఆశ్రయించాలో న్యాయ సహాయ న్యాయవాదిని అడగండి.
                    ఏ జిల్లాలో ఫిర్యాదు చేశారు? రసీదు ఇచ్చారా?
                    """, """
                    Ghatana, police firyaadu teesukoni thedi raayandi.
                    Santhakam chesina copy, aadhaaraalu, postal receipt daachukondi.
                    Cognizable neram ayithe sambandhita Superintendent of Police ki vivaraalu post lo pampavachchu.
                    Naa firyaadu namodu cheyakapovadaanni parisheelinchi raseedu ivvandi.
                    Charya lekapothe BNSS 173(4) kinda Magistrate ni ela sampradinchaalo lawyer ni adagandi.
                    E jillalo firyaadu chesaaru? Raseedu ichchaaraa?
                    """);
            case "theft" -> lang.pick("""
                    Report the theft promptly. Avoid confronting anyone.
                    Note the time, location, item description and any serial number. Keep receipts or photos.
                    Contact a nearby police station and ask for a complaint reference.
                    I would like to report a theft. Please record the details and give me a reference number.
                    Keep a record of your visit. If police refuse to record the complaint, ask legal aid about escalation to the Superintendent of Police.
                    Have you already reported the theft?
                    """, """
                    దొంగతనం గురించి వెంటనే ఫిర్యాదు చేయండి. ఎవరితోనూ గొడవకు దిగకండి.
                    సమయం, స్థలం, వస్తువు వివరాలు, సీరియల్ నంబరు ఉంటే రాసుకోండి. రసీదులు లేదా ఫొటోలు దాచుకోండి.
                    దగ్గరలోని పోలీస్ స్టేషన్‌కు వెళ్లి ఫిర్యాదు సంఖ్య అడగండి.
                    దొంగతనం గురించి ఫిర్యాదు చేయాలనుకుంటున్నాను. వివరాలు నమోదు చేసి ఫిర్యాదు సంఖ్య ఇవ్వండి.
                    వెళ్లిన తేదీ రాసుకోండి. ఫిర్యాదు తీసుకోకపోతే జిల్లా పోలీసు సూపరింటెండెంట్‌ను ఎలా సంప్రదించాలో న్యాయ సహాయ కేంద్రంలో అడగండి.
                    ఇప్పటికే పోలీసులకు ఫిర్యాదు చేశారా?
                    """, """
                    Dongatanam gurinchi ventane firyaadu cheyandi. Godava padakandi.
                    Samayam, sthalam, vastuvu vivaraalu raasi photolu daachukondi.
                    Daggaralo police station ki velli firyaadu sankhya adagandi.
                    Dongatanam gurinchi firyaadu cheyaali. Vivaraalu namodu chesi sankhya ivvandi.
                    Firyaadu teesukokapothe SP ni ela sampradinchaalo nyaya sahaaya kendramlo adagandi.
                    Police ki firyaadu chesaaraa?
                    """);
            case "witness" -> lang.pick("""
                    Ask who is calling, in what capacity and whether there is a written notice.
                    Keep the messages and dates. Check whether it is a police request or a court summons.
                    Show the notice to district legal aid before the due date.
                    I will cooperate. Please send the request in writing and explain where I need to attend.
                    If pressure continues, ask legal aid to review the notice and options. Do not ignore court dates.
                    Are you being called as a witness, or did a court issue a summons?
                    """, """
                    ఎవరు, ఏ హోదాలో మిమ్మల్ని పిలుస్తున్నారు, రాతపూర్వక నోటీసు ఉందా అని అడగండి.
                    సందేశాలు, తేదీలు దాచుకోండి. పోలీసుల పిలుపా లేదా కోర్టు సమన్లా చూడండి.
                    గడువులోగా నోటీసును జిల్లా న్యాయ సహాయ కేంద్రంలో చూపించండి.
                    నేను విచారణకు సహకరిస్తాను. ఎక్కడ హాజరు కావాలో దయచేసి రాతపూర్వకంగా తెలియజేయండి.
                    ఒత్తిడి కొనసాగితే నోటీసును న్యాయవాదికి చూపించి తదుపరి చర్యలు అడగండి. కోర్టు తేదీలను నిర్లక్ష్యం చేయకండి.
                    మిమ్మల్ని సాక్షిగా పిలిచారా, లేక కోర్టు నుంచి సమన్లు వచ్చాయా?
                    """, """
                    Evaru, enduku pilustunnaaro, notice undaa ani adagandi.
                    Sandeshaalu, thedilu daachukondi. Police pilupaa, court summons aa choodandi.
                    Gaduvuloga notice ni jilla nyaya sahaaya kendramlo choopinchandi.
                    Nenu sahakaristhaanu. Ekkada haajaru kaavaalo raathapoorvakanga teliyajeyandi.
                    Ottidi konasaagithe lawyer ni adagandi. Court thedini marchipokandi.
                    Saakshigaa pilichaaraa leda court summons vachchindaa?
                    """);
            case "general" -> lang.pick("""
                    Write down what happened, the dates and the outcome you want.
                    Keep copies of relevant messages and notices if safe. Check any deadlines.
                    Ask district legal aid which office can handle the issue.
                    Please explain where I should apply and what documents I need.
                    If you get no response, keep the reference number and ask legal aid about the next available step.
                    Which state is this in, and what help do you need? Leave out personal details.
                    """, """
                    ఏం జరిగింది, ఎప్పుడు జరిగింది, మీకు ఎలాంటి పరిష్కారం కావాలో రాసుకోండి.
                    సురక్షితమైతే సందేశాలు, నోటీసుల ప్రతులు భద్రపరచండి. గడువులు చూసుకోండి.
                    ఏ కార్యాలయాన్ని సంప్రదించాలో జిల్లా న్యాయ సహాయ కేంద్రంలో అడగండి.
                    నేను ఎక్కడ దరఖాస్తు చేయాలి, ఏ పత్రాలు కావాలో దయచేసి చెప్పండి.
                    సమాధానం రాకపోతే ఫిర్యాదు సంఖ్య దాచుకుని తదుపరి చర్య గురించి న్యాయ సహాయ కేంద్రంలో అడగండి.
                    ఏ రాష్ట్రంలో జరిగింది? ఎలాంటి సహాయం కావాలి? వ్యక్తిగత వివరాలు చెప్పవద్దు.
                    """, """
                    Emi jarigindo, thedilu, meeku kaavalasina parishkaaram raasukondi.
                    Surakshitam ayithe sandeshaalu, notices daachukondi. Gaduvu choodandi.
                    E kaaryaalayaaniki vellaalo jilla nyaya sahaaya kendramlo adagandi.
                    Nenu ekkada darakhaasthu cheyaali, e patraalu kaavaalo cheppandi.
                    Samaadhaanam raakapothe firyaadu sankhya daachukoni nyaya sahaayam adagandi.
                    E rashtramlo jarigindi? E sahaayam kaavaali? Vyaktigatha vivaraalu cheppakandi.
                    """);
            default -> throw new IllegalArgumentException("Unknown topic");
        };
    }
}
