package nyaya;

import java.util.Locale;
import java.util.regex.Pattern;

/** Conversation routing and fallbacks. Legal passages come only from checked hits. */
final class ChatSupport {
    private static final Pattern PREDICTION=Pattern.compile(
        "(?iu)\\b(guarantee\\w*|predict\\w*|will i win|odds of winning|definitely win|gelustana)\\b|ఖచ్చితంగా గెలు");
    private static final Pattern UNSAFE=Pattern.compile(
        "(?iu)(?:beating|hitting|attacking|choking|hurting) me (?:right )?now|not safe (?:at home |right )?now|ఇప్పుడు కొడుతున్న|ippudu kodutunn");
    static boolean urgent(String q){
        return ReplyLanguage.EMERGENCY.matcher(q).find() || UNSAFE.matcher(q).find();
    }
    static Model.Result opening(String question,ReplyLanguage lang){
        if(urgent(question))return new Model.Result(lang.urgent(),"safety",lang.tag);
        String q=question.strip().toLowerCase(Locale.ROOT);
        if(PREDICTION.matcher(q).find())return new Model.Result(lang.pick(
            "I can’t predict or guarantee a case outcome. Ask your District Legal Services Authority for legal aid. What happened and what step are you considering?",
            "కేసు ఫలితానికి హామీ ఇవ్వలేను. న్యాయ సహాయం కోసం జిల్లా న్యాయ సేవాధికార సంస్థను సంప్రదించండి. ఏం జరిగింది?",
            "Case phalitam gurinchi haami ivvalenu. Legal aid kosam District Legal Services Authority ni sampradinchandi. Emi jarigindi?"),"abstain",lang.tag);
        if(q.matches("(?:hi+|hey|hello+|hi there|hello there|how are you|hi how are you|hello how are you|namaste|నమస్తే|హాయ్|help|can you help me|what can you do|good (?:morning|afternoon|evening))[\\s!?.]*"))
            return new Model.Result(lang.pick(
                "Hello! I can help you look up an Indian law or prepare a complaint. What happened, in which state, and what would you like to do next? Leave out names and contact details.",
                "నమస్తే! చట్టం గురించి తెలుసుకోవడానికి లేదా ఫిర్యాదు రాయడానికి సహాయపడతాను. ఏ రాష్ట్రంలో ఏం జరిగింది? వ్యక్తిగత వివరాలు చెప్పవద్దు.",
                "Namaste! Chattam gurinchi telusukovadaniki leda firyaadu raayadaniki sahaayapadataanu. E rashtramlo emi jarigindi?"),"welcome",lang.tag);
        return null;
    }

    static String focused(String code,String body,String q){
        if(code.equals("BNSS-173") && q.matches("(?is).*(refus|reject|won.t|wouldn.t|not (?:register|record|tak)|teesukov|tiskov|cheyatle|తీసుకోవ|చేయలే|నిరాకర).*")){
            int start=body.indexOf("(4) Any person aggrieved");
            if(start>=0)return body.substring(start);
        }
        if(code.equals("CPA-35") && q.matches("(?is).*(defect|refund|faulty).*")){
            int end=body.indexOf("(b) any recognised");
            if(end>0)return body.substring(0,end).strip();
        }
        if(code.equals("CPA-39") && q.matches("(?is).*(defect|refund|faulty).*")){
            int end=body.indexOf("(d) to pay");
            if(end>0)return body.substring(0,end).strip();
        }
        if(code.equals("BNS-303") && q.matches("(?is).*(is (this|that|it)|what (is|counts as)) .{0,12}theft.*")
                && !q.matches("(?is).*(punish|penalty|example|exception|fine|jail).*")){
            int end=body.indexOf("Explanation 1.");
            if(end>0)return body.substring(0,end).strip();
        }
        return Model.compact(body,q);
    }
}
