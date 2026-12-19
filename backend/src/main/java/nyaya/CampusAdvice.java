package nyaya;

import java.util.ArrayList;

/** Sections are stored with the message so guest and saved conversations have the same advice. */
final class CampusAdvice {
    static boolean isReply(String text) {
        return text.startsWith("Campus participation rights\n") ||
               text.startsWith("క్యాంపస్‌లో మీ హక్కులు\n") ||
               text.startsWith("Campus lo mee hakkulu\n");
    }

    static Model.Result reply(ReplyLanguage lang, String question) {
        return reply(lang,question,"");
    }

    static Model.Result reply(ReplyLanguage lang, String question, String previous) {
        var sections = new ArrayList<String>();
        sections.add(lang.pick("""
            Campus participation rights
            Two adults walking or talking together by consent is not by itself a criminal offence. Ask which event rule you broke and whether it applies equally. Being an adult does not guarantee access to every campus area. A rude comment or instruction to leave alone does not establish a criminal case.""","""
            క్యాంపస్‌లో మీ హక్కులు
            ఇద్దరు వయోజనులు పరస్పర అంగీకారంతో కలిసి నడవడం లేదా మాట్లాడటం మాత్రమే నేరం కాదు. మీరు ఏ నియమం ఉల్లంఘించారో, అందరికీ అదే నియమం వర్తిస్తుందో అడగవచ్చు. పెద్దవారైనా క్యాంపస్‌లోని ప్రతి ప్రదేశానికి ప్రవేశ హక్కు ఉండదు. దురుసుగా మాట్లాడటం లేదా బయటకు వెళ్లమనడం ఒక్కటే క్రిమినల్ కేసుకు సరిపోదు.""","""
            Campus lo mee hakkulu
            Iddaru adults ishtamtho kalisi nadavadam leda maatlaadadam maatrame neram kaadu. Campus access rules undavachchu. Bayataku vellamanadam leda durusugaa maatlaadadam okkate criminal case ki saripodu."""));
        String police=lang.pick("""
            What to say at the police station
            “I attended an event at [place] on [date and time]. [Role of person] said [exact words] and did [specific acts]. These are my records and witnesses. Please receive my complaint, give me an acknowledgement and explain the next step.”
            You can report facts without a lawyer or choosing charges. Mention force, injuries, threats or being blocked only if they happened. Ask for a free FIR copy if registered.""","""
            పోలీస్ స్టేషన్‌లో ఇలా చెప్పండి
            “నేను [తేదీ, సమయం] నాడు [స్థలం]లో కార్యక్రమానికి వెళ్లాను. అక్కడ [అధికారి హోదా] నాతో [అన్న మాటలు] అని చెప్పి [జరిగిన చర్య] చేశారు. ఇవి నా దగ్గరున్న ఆధారాలు, సాక్షుల వివరాలు. నా ఫిర్యాదు స్వీకరించి రసీదు ఇవ్వండి. తర్వాత ఏం చేయాలో చెప్పండి.”
            లాయర్ లేకుండానే ఫిర్యాదు ఇవ్వవచ్చు. ఏ సెక్షన్ పెట్టాలో మీరే నిర్ణయించాల్సిన అవసరం లేదు. తోసివేయడం, గాయం, బెదిరింపు లేదా దారి అడ్డుకోవడం నిజంగా జరిగితేనే చెప్పండి. ఎఫ్‌ఐఆర్ నమోదైతే ఉచిత ప్రతిని అడగండి.""","""
            Police station lo ila cheppandi
            “Nenu [thedee, samayam] na [chotu] lo event ki vellaanu. [Adhikaari] ila annaru [maatalu], ila chesaaru [jarigindi]. Ivi naa aadhaaraalu. Firyaadu teesukuni raseedu ivvandi.”
            Lawyer lekunda firyaadu ivvavachchu. Jarigina vishayaale cheppandi. FIR namodaithe uchitha copy adagandi.""");
        String complaint=lang.pick("""
            Written complaint to the principal or event head
            “Please review my removal or the warning at [time and place]. The staff member said [exact words]. I request preservation of CCTV, a copy of the rule, a review of unequal treatment and written reasons. Please allow me to continue if I have complied and protect my participation record.”
            Attach copies of your registration, messages and witness notes. Keep the originals and get a receipt or email confirmation.""","""
            ప్రిన్సిపల్‌కి లేదా కార్యక్రమ నిర్వాహకుడికి రాసే ఫిర్యాదు
            “[సమయం, స్థలం]లో నన్ను హెచ్చరించిన లేదా బయటకు పంపిన తీరును సమీక్షించండి. సిబ్బంది నాతో [అన్న మాటలు] అన్నారు. దయచేసి సీసీటీవీ దృశ్యాలను భద్రపరచండి. నిబంధన ప్రతిని ఇచ్చి, వివక్ష జరిగిందేమో పరిశీలించి కారణాలను రాతపూర్వకంగా తెలియజేయండి. నియమాలు పాటించినట్లయితే కార్యక్రమంలో కొనసాగనివ్వండి. నా హాజరు, పాల్గొన్న వివరాలకు నష్టం కలగకుండా చూడండి.”
            రిజిస్ట్రేషన్, సందేశాలు, సాక్షుల వివరాల ప్రతులు జత చేయండి. అసలు పత్రాలు దగ్గర ఉంచుకుని రసీదు లేదా ఈమెయిల్ నిర్ధారణ తీసుకోండి.""","""
            Principal ki raase firyaadu
            “[Samayam, chotu] lo nannu heccharinchina leda pampina theeru parisheelinchandi. CCTV bhadraparachandi. Rule copy ichi vivaksha jarigindemo choodandi. Kaaranaalu raasi ivvandi. Niyamaalu paatisthe event konasaaginchanivvandi.”
            Registration, messages, saakshula vivaraala copies jatha chesi raseedu teesukondi.""");
        boolean shortReply=question.length()<180 && !"campus".equals(ActionPlan.topic(question));
        boolean policeFirst=shortReply && question.matches("(?is).*(police|పోలీస|పోలిస్|FIR|కేసు).*");
        boolean complaintFirst=shortReply && !policeFirst && question.matches("(?is).*(complain|ఫిర్యాదు|principal|ఎవరికి).*");
        if(policeFirst)sections.add(police);
        if(complaintFirst)sections.add(complaint);
        int administrator=sections.size();
        sections.add(lang.pick("""
            Say this to the administrator
            “I’m a registered participant and want to follow the rules. Could you show me the written restriction on walking together? If this area is restricted, where may we sit? Please let me explain to the event coordinator before deciding to remove me.”""","""
            నిర్వాహకుడితో ఇలా మాట్లాడండి
            “సార్ లేదా మేడమ్, నేను ఈ కార్యక్రమంలో పాల్గొనడానికి వచ్చాను. నియమాలు పాటిస్తాను. మేమిద్దరం కలిసి నడవకూడదని ఏ నిబంధనలో ఉందో చూపిస్తారా? ఇక్కడ ఉండకూడదంటే ఎక్కడ కూర్చోవచ్చో చెప్పండి. నన్ను బయటకు పంపే ముందు కోఆర్డినేటర్‌కి నా వైపు విషయం చెప్పే అవకాశం ఇవ్వండి.”""","""
            Nirvaahakuditho ila maatlaadandi
            “Nenu participant ni. Rules paatisthaanu. Iddaram kalisi nadavakoodadane rule choopisthaara? Ikkada undakoodadante ekkada koorchovachchu? Coordinator tho maatlaadanivvandi.”"""));
        sections.add(lang.pick("""
            If they insist you leave
            Move to a safe public place without resisting. Ask for the decision and reasons in writing. Note the time, location, staff role, exact words and how others were treated. Request prompt review before the event ends.""","""
            అయినా బయటకు వెళ్లమంటే
            గొడవ పడకుండా సురక్షితమైన బహిరంగ ప్రదేశానికి వెళ్లండి. నిర్ణయం, కారణం రాతపూర్వకంగా అడగండి. సమయం, స్థలం, అధికారి హోదా, అన్న మాటలు, ఇతరులకు అదే నియమం అమలు చేశారో రాసుకోండి. కార్యక్రమం ముగిసేలోపు నిర్ణయాన్ని సమీక్షించమని కోరండి.""","""
            Ayinaa bayataku vellamante
            Godava padakunda surakshitha chotuki vellandi. Kaaranam raasi ivvamanandi. Samayam, maatalu, saakshulu, itarulaku ade rule pettaaro raasukondi. Event mugise lopu review adagandi."""));
        if(!complaintFirst)sections.add(complaint);
        int escalation=sections.size();
        sections.add(lang.pick("""
            Where to escalate
            Visiting participant — contact the host’s event head and principal, copying your own college coordinator. Ask for a review of staff conduct and your participation status.
            Enrolled student — for covered grievances such as alleged discrimination against women or harassment, use your institution’s Students’ Grievance Redressal Committee (SGRC). Appeal its decision to the university Ombudsperson within 15 days of receiving it. UGC e-Samadhan is another grievance channel.
            A review may lead to a corrected decision or staff inquiry. Sanctions depend on evidence and applicable rules.""","""
            ఎవరికి ఫిర్యాదు చేయాలి?
            వేరే కాలేజీ నుంచి వచ్చిన పార్టిసిపెంట్ అయితే — ఆతిథ్య కళాశాల నిర్వాహకుడికి, ప్రిన్సిపల్‌కి పంపండి. మీ కాలేజీ కోఆర్డినేటర్‌కి కూడా ప్రతి పంపండి. సిబ్బంది ప్రవర్తన, మీ పాల్గొనే అవకాశంపై సమీక్ష కోరండి.
            అక్కడ చదువుతున్న విద్యార్థి అయితే — మహిళలపై వివక్ష, వేధింపుల వంటి పరిధిలోకి వచ్చే అంశాలపై కళాశాల విద్యార్థుల ఫిర్యాదుల పరిష్కార కమిటీకి (SGRC) ఫిర్యాదు చేయండి. నిర్ణయం అందిన 15 రోజుల్లో యూనివర్సిటీ అంబుడ్స్‌పర్సన్‌కి అప్పీల్ చేయవచ్చు. యూజీసీ ఈ-సమాధాన్‌లో కూడా సమస్య తెలియజేయవచ్చు.
            నిర్ణయాన్ని మార్చవచ్చు లేదా సిబ్బందిపై విచారణ జరగవచ్చు. చర్యలు ఆధారాలు, నియమాలపై ఆధారపడతాయి.""","""
            Evariki firyaadu cheyaali?
            Visitor ayithe host principal, event head ki raasi mee college coordinator ki copy pampandi.
            Akkada chaduvuthunte vivaksha leda vedhimpula vanti arhatha unna firyaadulu SGRC ki ivvandi. Nirnayam andina 15 rojullo university Ombudsperson ki appeal cheyavachchu. UGC e-Samadhan kooda undi. Charya aadhaaraalapai aadhaarapaduthundi."""));
        sections.add(lang.pick("""
            When could this become a police matter?
            A threat of harm intended to cause alarm or compel an act may involve BNS 351. Physically blocking a path you have a right to use may involve BNS 126. Being denied entry to a restricted area is different. Report any assault promptly. Call 112 for immediate danger.""","""
            ఎప్పుడు పోలీసులను ఆశ్రయించవచ్చు?
            భయపెట్టడానికి లేదా బలవంతంగా పని చేయించడానికి హాని చేస్తామని బెదిరిస్తే బీఎన్‌ఎస్ సెక్షన్ 351 వర్తించవచ్చు. వెళ్లే హక్కున్న దారిలో మిమ్మల్ని అడ్డుకుంటే సెక్షన్ 126 వర్తించవచ్చు. ప్రవేశం పరిమితమైన ప్రదేశంలోకి అనుమతించకపోవడం వేరు. దాడి జరిగితే వెంటనే ఫిర్యాదు చేయండి. తక్షణ ప్రమాదంలో 112కు కాల్ చేయండి.""","""
            Police ni eppudu sampradinchaali?
            Bhayapettadaaniki haani chesthaamani bediristhe BNS 351, velle hakku unna daarini aapithe BNS 126 varthinchavachchu. Restricted area loki anumathinchakapovadam veru. Daadi jarigithe firyaadu ivvandi. Pramaadamlo 112 ki call cheyandi."""));
        if(!policeFirst)sections.add(police);
        sections.add(lang.pick("""
            If police refuse to record a cognizable offence
            Under BNSS 173(4), post the facts in writing to the district Superintendent of Police and retain proof. If that fails, ask district legal aid (15100) about applying to the Magistrate.""","""
            పోలీసులు ఫిర్యాదు నమోదు చేయకపోతే
            పోలీసులకు వారెంట్ లేకుండా అరెస్టు చేసే అధికారం ఉన్న నేరం గురించి సమాచారం నమోదు చేయడానికి నిరాకరిస్తే బీఎన్‌ఎస్‌ఎస్ సెక్షన్ 173(4) ప్రకారం జిల్లా ఎస్పీకి వివరాలు రాసి పోస్టులో పంపండి. రసీదు దాచుకోండి. ఫలితం లేకపోతే మేజిస్ట్రేట్‌కి దరఖాస్తు గురించి జిల్లా న్యాయ సహాయ కేంద్రాన్ని (15100) సంప్రదించండి.""","""
            Police namodu cheyakapothe
            Cognizable offence vivaraalu namodu cheyakapothe BNSS 173(4) prakaaram SP ki raasi post lo pampandi. Raseedu daachukondi. Phalitham lekapothe Magistrate ki apply cheyadaaniki 15100 ni sampradinchandi."""));
        boolean visitor=question.matches("(?is).*(visitor|visiting|another college|different college|guest participant|బయటి కాలేజీ|వేరే కాలేజీ|వేరే కళాశాల|పార్టిసిపెంట్ మాత్రమే|vere college).*");
        boolean enrolled=question.matches("(?is).*(enrolled|study here|study there|my own college|same college|ఇక్కడే చదువు|అక్కడే చదువు|ఇదే కాలేజీ|మా కాలేజీ|ikkade chaduvu).*");
        boolean removed=question.matches("(?is).*(removed|sent me out|made me leave|kicked me out|పంపేశారు|పంపారు|గెంటేశారు|pampesaru).*");
        boolean warning=question.matches("(?is).*(warn|హెచ్చరి|వార్నింగ్|warn chesaru).*");
        boolean continuing=!previous.isEmpty();
        String next=lang.pick("Are you visiting for the event or enrolled at this college?",
            "మీరు వేరే కాలేజీ నుంచి కార్యక్రమానికి వచ్చారా లేదా ఇక్కడే చదువుతున్నారా?",
            "Meeru vere college nunchi vachchaaraa leda ikkade chaduvuthunnaaraa?");
        if(continuing && (visitor || enrolled || removed || warning || policeFirst || complaintFirst)){
            var focused=new ArrayList<String>();
            // Keep the topic heading for unsaved conversations, which only send role and text.
            String title=sections.get(0).split("\n")[0];
            if(removed || warning){
                focused.add(title+"\n"+(removed ? lang.pick(
                    "Since you were sent out, ask the event head today to preserve your attendance and review the removal before results are finalised.",
                    "మిమ్మల్ని బయటకు పంపారు కాబట్టి, హాజరును భద్రపరచి ఫలితాలు ప్రకటించేలోపు నిర్ణయాన్ని సమీక్షించమని ఈరోజే నిర్వాహకుడిని అడగండి.",
                    "Bayataku pampaaru kaabatti haajaru bhadraparachi results mundu review cheyamani adagandi.") : lang.pick(
                    "Since it was a warning, ask the coordinator to clarify where you may participate and confirm that your registration remains active.",
                    "హెచ్చరిక మాత్రమే కాబట్టి ఎక్కడ పాల్గొనవచ్చో, మీ రిజిస్ట్రేషన్ కొనసాగుతోందో కోఆర్డినేటర్‌ని అడగండి.",
                    "Warning maatrame kaabatti registration undaa, ekkada paalgonavachcho adagandi.")));
                focused.add(removed?complaint:sections.get(administrator));
            }else if(visitor || enrolled){
                String[] routes=sections.get(escalation).split("\n");
                focused.add(title+"\n"+routes[visitor?1:2]);
                focused.add(complaint);
                next=lang.pick("Did they only warn you or actually make you leave?",
                    "హెచ్చరించారా లేదా నిజంగా బయటకు పంపేశారా?",
                    "Warning ichchaaraa leda bayataku pampesaaraa?");
            }else{
                focused.add(title+"\n"+lang.pick("Use only the facts you can confirm.","మీకు తెలిసిన నిజమైన వివరాలు మాత్రమే చెప్పండి.","Meeku thelisina nijamaina vivaraale cheppandi."));
                focused.add(policeFirst?police:complaint);
                if(policeFirst)focused.add(sections.get(sections.size()-1));
            }
            if(removed || warning || (!visitor && !enrolled))next=lang.pick("What would you like help with next?",
                "తర్వాత మీకు ఏ విషయంలో సహాయం కావాలి?","Tharuvatha emi sahaayam kaavaali?");
            sections=focused;
        }
        sections.add(lang.pick("One question for you","మీకు ఒక ప్రశ్న","Meeku oka prashna")+"\n"+next);
        return new Model.Result(String.join("\n\n",sections),"campus",lang.tag);
    }
}
