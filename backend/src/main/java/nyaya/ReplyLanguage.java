package nyaya;

import java.util.Locale;
import java.util.regex.Pattern;

/** An explicit answer choice wins over the keyboard script. UI locale stays independent. */
enum ReplyLanguage {
    EN("en","Write in clear, simple English."),
    HI("hi","Answer in simple Hindi using Devanagari."),
    TA("ta","Answer in simple Tamil using Tamil script."),
    TE("te","Write only in conversational Telugu script, not English. తెలుగులో సులభంగా రాయండి. నేరుగా జవాబు చెప్పండి."),
    ROMAN("te-Latn","Reply in natural Roman Telugu. Telugu language, Latin letters only. Use everyday wording like 'Meeru ila adagavachchu'. Never switch to English, Hindi or Telugu script.");

    final String tag;
    final String prompt;
    ReplyLanguage(String tag,String prompt){this.tag=tag;this.prompt=prompt;}

    static final Pattern TELUGU=Pattern.compile("[\u0c00-\u0c7f]");
    static final Pattern ROMAN_CUES=Pattern.compile(
        "\\b(?:ippinch\\w*|pampav\\w*|patinch\\w*|rajyang\\w*|nishedhi\\w*|ante|emi|enti|ivvala|untunda|untundi|cheyala|avuthunda|kavala|evari|istara|lekunda|tarvata|vasthunda|vastunda|ayithe|aithe|avutunda|valla|unna|unte|evaru|entha|meeda|nenu|naaku|naku|nannu|naa|naatho|meeru|miru|mee|maaku|memu|vaallu|vallu|mana|manam|maa|idi|adi|ilaa|ippudu|aite|aithe|emiti|enti|emaina|emcheyali|elaa?|emi|evaru|evariki|evarini|eppudu|enduku|ekkada|evaraina|chepp\\w*|cheyy\\w*|chey\\w*|ches\\w*|chest\\w*|chusa\\w*|cheyal\\w*|chese\\w*|teliy\\w*|telugu\\w*|prakaar?am|prakaram|ivval\\w*|ivva\\w*|ivat\\w*|ivvo\\w*|ivvu\\w*|ivvaali|ravali|raavaali|raavaalaa|vell\\w*|vach\\w*|kavali|kaavali|kudaa?|led[au]|ledu|lekapothe|avuth\\w*|avun\\w*|kaadu|undi|untund\\w*|undoch\\w*|undal\\w*|unn(?!ecess)[aeiu]\\w*|avut\\w*|ayind\\w*|pilich\\w*|pilust\\w*|ramman\\w*|teesk\\w*|teesuk\\w*|hakku\\w*|vichaar\\w*|vicharan\\w*|saaksh\\w*|sakshi\\w*|pillal\\w*|uchit\\w*|bediri\\w*|balavanth\\w*|adag\\w*|pettal\\w*|petto\\w*|kalav\\w*|doruku\\w*|avakaasam|gurinchi|jarugut\\w*)\\b",
        Pattern.CASE_INSENSITIVE);
    private static final Pattern EMERGENCY=Pattern.compile(
        "\\b(?:immediate danger|in danger (?:right )?now|(?:attacking|hitting|beating|strangling|choking) (?:me|us)|being attacked|kill me (?:right )?now)\\b"+
        "|ప్రస్తుతం ప్రమాదం|ఇప్పుడు ప్రమాదం|ప్రమాదంలో ఉన్నా|దాడి చేస్తున్నారు|చంపేస్తున్నారు|ippudu (?:prama+dam|danger)|prama+damlo unna|da+di chestunn|champestunn|attack chestunn",
        Pattern.CASE_INSENSITIVE);

    static boolean urgentMessage(String message){
        // Remove only explicitly negated phrases. A second danger signal must still win.
        String rest=message.toLowerCase(Locale.ROOT).replaceAll("\\s+"," ")
            .replaceAll("\\b(?:not|never|no longer) in (?:immediate )?danger\\b|\\bno immediate danger\\b"," ")
            .replaceAll("\\bnot (?:being attacked|attacking me)\\b"," ")
            .replaceAll("ఇప్పుడు ప్రమాదం లేదు|ippudu (?:danger|prama+dam) (?:ledu|ledhu)"," ");
        return EMERGENCY.matcher(rest).find() ||
            rest.matches("(?s).*(अभी खतरे में हूँ|मुझ पर हमला हो रहा|मुझे मार रहे|तुरंत खतरा है|என்னை தாக்குகிற|என்னை அடிக்கிற|உடனடி ஆபத்தில் இருக்கிறேன்).*");
    }

    static ReplyLanguage resolve(String choice,String question){
        String mode=choice==null?"auto":choice.toLowerCase(Locale.ROOT);
        return switch(mode){
            case "hi" -> HI;
            case "ta" -> TA;
            case "te","telugu" -> TE;
            case "en","english" -> EN;
            case "te-latn","roman","roman-telugu" -> ROMAN;
            default -> {
                if(question.matches("(?s).*[\\u0900-\\u097f].*"))yield HI;
                if(question.matches("(?s).*[\\u0b80-\\u0bff].*"))yield TA;
                if(TELUGU.matcher(question).find())yield TE;
                if(ROMAN_CUES.matcher(question).find()||question.matches("(?i).*\\b(?:roman telugu|teluglish|tinglish)\\b.*"))yield ROMAN;
                yield EN;
            }
        };
    }

    String pick(String english,String telugu,String roman){
        return switch(this){case EN->english;case TE->telugu;case ROMAN->roman;case HI->"सेवा उपलब्ध नहीं। फिर प्रयास करें।";case TA->"சேவை இல்லை. மீண்டும் முயலவும்.";};
    }
    // Script checks are presentation safeguards, not legal or translation validation.
    boolean accepts(String answer){
        if(this==HI || this==TA || this==TE) {
            var script=switch(this){
                case HI -> Character.UnicodeScript.DEVANAGARI;
                case TA -> Character.UnicodeScript.TAMIL;
                default -> Character.UnicodeScript.TELUGU;
            };
            long nativeLetters=answer.codePoints().filter(Character::isLetter)
                .filter(c->Character.UnicodeScript.of(c)==script).count();
            // Allow acronyms like FIR but reject an English answer with a regional prefix.
            return nativeLetters>=4 && nativeLetters*2>answer.codePoints().filter(Character::isLetter).count();
        }
        if(answer.codePoints().filter(Character::isLetter).anyMatch(c->
                Character.UnicodeScript.of(c)!=Character.UnicodeScript.LATIN &&
                Character.UnicodeScript.of(c)!=Character.UnicodeScript.TELUGU))return false;
        long telugu=TELUGU.matcher(answer).results().count();
        if(telugu!=0)return false;
        if(this==EN)return true;
        return ROMAN_CUES.matcher(answer).find() ||
            Pattern.compile("(?i)\\b[a-z]+(?:andi|aali|aadu|chchu|vachu|aledu|aayi|untundi|thundi|tundi|amaina|tharu|aaru|aala|alani|ina|ithe|adaniki|alante|nundi|laku|kunda|nni|kunte|adhu|ledu|chali|avachu|sukoni|gala|aniki|unnaru|amani|aavu)\\b").matcher(answer).find();
    }

    String urgent(){
        if(this==HI)return "सुरक्षित जगह जा सकें तो जाएँ। भारत में तुरंत 112 पर कॉल करें।";
        if(this==TA)return "முடிந்தால் பாதுகாப்பான இடம் செல்லவும். இந்தியாவில் உடனே 112 அழைக்கவும்.";
        return pick("If safe, move away from danger. In India call 112 now.",
           "సురక్షిత ప్రదేశానికి వెళ్లగలిగితే వెళ్లండి. భారత్‌లో వెంటనే 112కు కాల్ చేయండి.",
           "Surakshitamaina chotiki vellagaligithe vellandi. India lo ventane 112 ki call cheyandi.");
    }
    String missing(){
        if(this==HI)return "विश्वसनीय स्रोत नहीं मिला। कानून और धारा बताएं या जिला विधिक सेवा प्राधिकरण से मदद लें।";
        if(this==TA)return "நம்பகமான ஆதாரம் கிடைக்கவில்லை. சட்டம் மற்றும் பிரிவைக் கூறவும் அல்லது மாவட்ட சட்ட சேவைகள் ஆணையத்தை அணுகவும்.";
        return pick("Please contact district legal aid if uncertain. I couldn't find a reliable match in the indexed sections. Please give the Act name and section or describe what happened. A missing match does not mean you have no rights.",
           "ఈ ప్రశ్నకు సరైన చట్ట ఆధారం నా దగ్గర దొరకలేదు. చట్టం పేరు, సెక్షన్ లేదా ఏం జరిగిందో మరికొంచెం వివరంగా చెప్పండి. ఆధారం దొరకనంత మాత్రాన మీకు హక్కులు లేవని కాదు.",
           "Ee prashnaku saraina chatta aadharam dorakaledu. Chattam peru, section leda em jarigindo konchem vivaranga cheppandi. Aadharam dorakanantha matrana meeku hakkulu levani kaadu.");
    }
    String review(){
        if(this==HI)return "नीचे मूल धारा और PDF वकील के साथ जाँचें। पाठ अधूरा या पुराना हो सकता है।";
        if(this==TA)return "கீழே உள்ள மூலப் பிரிவையும் PDF ஆவணத்தையும் வழக்கறிஞருடன் சரிபார்க்கவும். உரை முழுமையாக இல்லாமல் இருக்கலாம்.";
        return pick("Check the full provision and original PDF below with a lawyer. The extract may be incomplete, OCR-derived or affected by changes.",
           "కింద ఉన్న చట్ట పాఠం, అసలు PDFను న్యాయవాదితో కలిసి పరిశీలించండి. పాఠంలో కొన్ని వివరాలు తప్పి ఉండవచ్చు లేదా చట్టంలో మార్పులు వచ్చి ఉండవచ్చు.",
           "Kindunna chattam, asalu PDF ni lawyer tho kalisi chudandi. Konni vivaralu asampurnanga undavachchu leda chattamlo marpulu vachi undavachchu.");
    }
    String unverified(){
        if(this==HI)return "उत्तर सत्यापित नहीं हुआ। जिला विधिक सेवा प्राधिकरण से सहायता लें।";
        if(this==TA)return "பதிலைச் சரிபார்க்க முடியவில்லை. மாவட்ட சட்ட சேவைகள் ஆணையத்தை அணுகவும்.";
        return pick("I could not validate the generated response. Review the linked provisions with a lawyer.",
           "సమాధానాన్ని నిర్ధారించలేకపోయాను. కింద ఇచ్చిన చట్ట ఆధారాలను న్యాయవాదితో కలిసి పరిశీలించండి.",
           "Samadhananni nirdharinchalekapoyanu. Kindunna chatta aadharalanu lawyer tho kalisi chudandi.");
    }
}
