package nyaya;

/** Reading prompts for retrieved provisions. The quotation remains in its original language. */
final class QuickGuide {
    private QuickGuide() {}

    // Summaries are separate from the verbatim provision available via the citation.
    static String wages(ReplyLanguage lang,boolean timing,boolean claims){
        String time=switch(lang){
            case TE -> "వేతనాల కోడ్‌లోని సెక్షన్ 17 ప్రకారం సాధారణంగా నెల జీతం తరువాతి నెల ఏడో తేదీ ముగిసేలోపు చెల్లించాలి. వేరే గడువు వర్తించవచ్చు.";
            case HI -> "वेतन संहिता की धारा 17 के अनुसार आम तौर पर मासिक वेतन अगले महीने की सात तारीख समाप्त होने से पहले मिलना चाहिए। अलग समय सीमा भी लागू हो सकती है।";
            case TA -> "ஊதியச் சட்டத் தொகுப்பின் பிரிவு 17 படி பொதுவாக மாதச் சம்பளத்தை அடுத்த மாதத்தின் ஏழாம் நாள் முடிவதற்குள் வழங்க வேண்டும். வேறு காலக்கெடுவும் பொருந்தலாம்.";
            case ROMAN -> "Section 17 prakaaram saadharananga nela jeetam taruvaati nela edo tedi mugiselopu ivvaali. Vere gaduvu vartinchavachu.";
            case EN -> "Under section 17 of the Code on Wages, monthly wages are generally due before the end of the seventh day of the next month. Other deadlines can apply.";
        };
        String claim=switch(lang){
            case TE -> "జీతం బకాయి ఉంటే పని చేసిన తేదీలు, రావాల్సిన మొత్తం రాసుకోండి. జీతపు స్లిప్పులు, బ్యాంకు వివరాలు భద్రపరచండి. సెక్షన్ 45 కింద నియమించిన అధికారికి ఉద్యోగి దరఖాస్తు చేయవచ్చు. మీ ప్రాంతంలో ఎవరిని సంప్రదించాలో జిల్లా న్యాయ సేవాధికార సంస్థను అడగండి.";
            case HI -> "वेतन बकाया है तो काम की तारीखें और बकाया रकम लिखें। वेतन पर्ची और बैंक के रिकॉर्ड रखें। कर्मचारी धारा 45 के तहत नियुक्त प्राधिकारी को आवेदन दे सकता है। स्थानीय कार्यालय का पता जिला विधिक सेवा प्राधिकरण से पूछें।";
            case TA -> "சம்பளம் நிலுவையில் இருந்தால் வேலை செய்த தேதிகளையும் தொகையையும் எழுதுங்கள். சம்பளச் சீட்டுகளையும் வங்கிப் பதிவுகளையும் பாதுகாக்கவும். பிரிவு 45 கீழ் நியமிக்கப்பட்ட அதிகாரியிடம் பணியாளர் விண்ணப்பிக்கலாம். உள்ளூர் அலுவலக விவரங்களை மாவட்டச் சட்டப் பணிகள் ஆணைக்குழுவிடம் கேளுங்கள்.";
            case ROMAN -> "Bakaayi jeetam, pani chesina tedilu raasi, salary slips daachukondi. Section 45 kinda niyaminchina adhikaariki darakhaastu cheyavachu. Jilla nyaaya sevaa samsthanu sampradinchandi.";
            case EN -> "Record the dates worked and amount outstanding. Keep payslips and bank records. An employee can apply to the authority appointed under section 45. Ask district legal aid which office covers your workplace.";
        };
        return timing ? (claims ? time+" "+claim : time) : claim;
    }

    static String summary(String code, ReplyLanguage lang) {
        if(code.equals("COW-17") || code.equals("COW-45"))
            return wages(lang,code.equals("COW-17"),code.equals("COW-45"));
        int i=switch(lang){case TE->0; case HI->1; case TA->2; default->-1;};
        if(i<0)return null;
        String[] lines=switch(code){
            case "BNSS-173" -> new String[]{
                "పోలీసులు ఎఫ్‌ఐఆర్ నమోదు చేయడానికి నిరాకరిస్తే, సెక్షన్ 173(4) ప్రకారం ఘటన వివరాలను రాతపూర్వకంగా సంబంధిత జిల్లా పోలీసు సూపరింటెండెంట్‌కు పోస్టులో పంపవచ్చు. ఫిర్యాదు ప్రతిని, పోస్టు రసీదును భద్రపరచండి. ఫిర్యాదు ముసాయిదా కోసం పోలీసుల నిరాకరణ ఎంపికను ఎంచుకోండి.",
                "अगर पुलिस एफआईआर दर्ज करने से मना करे, तो धारा 173(4) के तहत घटना का विवरण लिखकर संबंधित पुलिस अधीक्षक को डाक से भेज सकते हैं। शिकायत की प्रति और डाक की रसीद संभालें। मसौदा बनाने के लिए पुलिस के इनकार वाला विकल्प चुनें।",
                "காவல்துறை முதல் தகவல் அறிக்கையைப் பதிவு செய்ய மறுத்தால், பிரிவு 173(4) படி நிகழ்வின் விவரங்களை எழுதி சம்பந்தப்பட்ட மாவட்டக் காவல் கண்காணிப்பாளருக்கு அஞ்சலில் அனுப்பலாம். புகாரின் நகலையும் அஞ்சல் ரசீதையும் பாதுகாக்கவும். புகார் வரைவை உருவாக்கக் காவல்துறை மறுப்பு விருப்பத்தைத் தேர்ந்தெடுக்கவும்."};
            case "BNS-303" -> new String[]{
                "ఒకరి ఆధీనంలో ఉన్న చరాస్తిని వారి అనుమతి లేకుండా, దురుద్దేశంతో తీసుకోవడానికి కదిలిస్తే అది దొంగతనం కిందకు రావచ్చు. వస్తువు వివరాలు, ఘటన జరిగిన సమయం, స్థలం రాసి ఉంచండి.",
                "किसी के कब्जे की चल संपत्ति को उसकी सहमति के बिना बेईमानी से लेने के लिए हिलाना चोरी हो सकती है। वस्तु का विवरण, समय और जगह लिख लें।",
                "ஒருவரின் வசமுள்ள அசையும் சொத்தை அவரது சம்மதமின்றி நேர்மையற்ற நோக்கத்துடன் எடுத்துக்கொள்ள நகர்த்துவது திருட்டாக இருக்கலாம். பொருளின் விவரம், நேரம், இடம் ஆகியவற்றைக் குறித்துக்கொள்ளுங்கள்."};
            case "COI-21A" -> new String[]{
                "రాజ్యాంగంలోని అధికరణం 21ఏ ప్రకారం ఆరు నుంచి పద్నాలుగు సంవత్సరాల పిల్లలందరికీ చట్టం నిర్దేశించిన విధంగా ఉచిత, నిర్బంధ విద్య అందించడం ప్రభుత్వ బాధ్యత.",
                "अनुच्छेद 21क के अनुसार छह से चौदह वर्ष तक के सभी बच्चों को कानून के अनुसार मुफ्त और अनिवार्य शिक्षा देना राज्य का दायित्व है।",
                "அரசியலமைப்பின் 21ஏ உறுப்பின்படி ஆறு முதல் பதினான்கு வயது வரையிலான அனைத்துக் குழந்தைகளுக்கும் சட்டப்படி இலவசக் கட்டாயக் கல்வி வழங்குவது அரசின் கடமை."};
            case "LSA-12" -> new String[]{
                "ఉచిత న్యాయ సహాయానికి మీ అర్హతను తెలుసుకోవడానికి జిల్లా న్యాయ సేవాధికార సంస్థను సంప్రదించండి. సహాయం విభాగంలో మీ జిల్లా పేరుతో వెతకండి.",
                "मुफ्त कानूनी मदद की पात्रता जाँचने के लिए जिला विधिक सेवा प्राधिकरण से संपर्क करें। सहायता अनुभाग में अपने जिले का नाम खोजें।",
                "இலவசச் சட்ட உதவிக்கான தகுதியை அறிய மாவட்டச் சட்டப் பணிகள் ஆணைக்குழுவை அணுகவும். உதவிப் பகுதியில் உங்கள் மாவட்டத்தின் பெயரைத் தேடவும்."};
            default -> null;
        };
        return lines==null?null:lines[i];
    }
    static String forSection(String code, ReplyLanguage lang) {
        int i=switch(lang){case EN->0;case TE->1;case HI->2;case TA->3;case ROMAN->4;};
        String[] topic=switch(code){
            case "BNSS-173" -> new String[]{"For FIR refusal, check subsection (4) and the guided police complaint.","ఎఫ్ఐఆర్ నమోదు చేయకపోతే ఉపవిభాగం (4), పోలీసు ఫిర్యాదు నమూనా చూడండి.","FIR दर्ज न हो तो उपधारा (4) और पुलिस शिकायत का मसौदा देखें।","FIR பதிவு மறுக்கப்பட்டால் உட்பிரிவு (4) மற்றும் காவல் புகார் வரைவைப் பாருங்கள்.","FIR namodu cheyakapothe subsection (4), police firyaadu namoona choodandi."};
            case "BNSS-179" -> new String[]{"Check the witness attendance rule and its exceptions.","సాక్షి హాజరు నిబంధన, మినహాయింపులు చూడండి.","गवाह की उपस्थिति के नियम और अपवाद देखें।","சாட்சி ஆஜராகும் விதியையும் விதிவிலக்குகளையும் பார்க்கவும்.","Saakshi haajaru niyamam, minahaayimpulu choodandi."};
            case "COI-21A" -> new String[]{"Read the education provision, including its age range.","విద్యా హక్కు, వయస్సు పరిమితి చూడండి.","शिक्षा के अधिकार और आयु सीमा को देखें।","கல்வி உரிமையையும் வயது வரம்பையும் பாருங்கள்.","Vidya hakku mariyu vayasu parimiti choodandi."};
            case "BNS-303" -> new String[]{"Check the definition of theft and its exceptions.","దొంగతనం నిర్వచనం చూడండి.","चोरी की परिभाषा देखें।","திருட்டின் வரையறையைப் பார்க்கவும்.","Dongatanam nirvachanam choodandi."};
            case "LSA-12" -> new String[]{"Check legal aid eligibility and use Find help to contact your district office.","న్యాయ సహాయ అర్హత చూసి జిల్లా కార్యాలయాన్ని సంప్రదించండి.","पात्रता जाँचकर जिला विधिक सेवा कार्यालय से संपर्क करें।","தகுதியைப் பார்த்து மாவட்ட சட்ட சேவைகள் அலுவலகத்தை அணுகவும்.","Arhata choosi jilla nyaya sahaaya kaaryaalayanni sampradinchandi."};
            default -> new String[]{"Possible match. Check the conditions before acting.","సరిపోలే చట్టం కావచ్చు. షరతులు చూడండి.","संभावित मिलान। लागू शर्तें जाँचें।","பொருந்தக்கூடிய சட்டம். நிபந்தனைகளைப் பாருங்கள்.","Saripoye chattam kaavachchu. Sharathulu choodandi."};
        };
        return topic[i]+" "+new String[]{"Original excerpt below. For help, contact district legal aid.","క్రింద అసలు పాఠం ఉంది. జిల్లా న్యాయ సహాయం పొందండి.","मूल अंश नीचे है। जिला विधिक सहायता से संपर्क करें।","மூல உரை கீழே உள்ளது. மாவட்ட சட்ட உதவியை அணுகவும்.","Asalu paatham kinda undi. Jilla nyaya sahaayam pondandi."}[i];
    }
}
