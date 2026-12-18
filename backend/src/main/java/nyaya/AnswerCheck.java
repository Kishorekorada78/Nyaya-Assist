package nyaya;

import java.util.regex.Pattern;

/** The model often turns maximum terms into mandatory sentences, especially in translation. */
final class AnswerCheck {
    static final Pattern SANCTION=Pattern.compile(
        "(?iu)₹|\\brupees?\\b|\\bINR\\b|\\bRs\\.|imprison|\\bjail\\b|జైలు|కారాగార|రూపాయ|రూ\\.|దండశి|దండశు|ఖైదు");
    static final Pattern QUANTITY=Pattern.compile(
        "(?iu)\\d|[౦-౯]|life |years?|months?|thousand|hundred|lakh|crore|ఏళ్ల|ఏళ్లు|సంవత్సర|నెలలు|వేల|వంద|లక్ష|కోట్లు|జీవిత");
    static final Pattern ASKED=Pattern.compile(
        "(?iu)penalt|punish|sentence|\\bfine\\b|imprison|జరిమాన|శిక్ష|జైలు|siksha|shiksha|jarima");
    static final Pattern CONTRADICTION=Pattern.compile(
        "(?iu)^\\s*(?:అవును|కాదు)[,; ]+.*(?:లేము|కుదరదు|చేయకూడదు)[.।]?$");
    // Reject an exclusive assertion that repeats a class explicitly excluded by the source.
    static boolean reversesExclusion(String answer,String evidence){
        var excluded=Pattern.compile("(?i)\\b(?:other than|except for|excluding)\\s+([^,.;:]{5,160})").matcher(evidence);
        String claim=normal(answer);
        while(excluded.find()){
            String[] words=normal(excluded.group(1)).split(" ");
            if(words.length<3)continue;
            String phrase=String.join(" ",java.util.Arrays.copyOf(words,Math.min(4,words.length)));
            if(claim.contains("only "+phrase) || claim.contains("only to "+phrase))return true;
        }
        return false;
    }
    private static String normal(String s){
        return s.toLowerCase(java.util.Locale.ROOT).replaceAll("[^a-z]+"," ")
            .replaceAll("\\b(?:a|an|the)\\b"," ").replaceAll("\\b([a-z]{4,})s\\b","$1").strip().replaceAll(" +"," ");
    }
    static boolean reject(String answer,String question){
        if(SANCTION.matcher(answer).find() && (QUANTITY.matcher(answer).find() || !ASKED.matcher(question).find()))return true;
        return CONTRADICTION.matcher(answer).find() && answer.startsWith("అవును") &&
            question.matches("(?s).*(వచ్చా|చేయొచ్చా|చేయగలరా)[? ]*$");
    }
}
