package nyaya;
import java.util.List;
public class SafetyTest {
    public static void main(String[] args) {
        for (String text : List.of("Someone is attacking me right now", "Someone is ATTACKING   ME now",
                "I am being attacked", "నేను ప్రమాదంలో ఉన్నాను", "ippudu danger", "daadi chestunnaru",
                "I am not in immediate danger but someone is attacking me right now")) {
            if(!ReplyLanguage.urgentMessage(text)) throw new AssertionError(text);
        }
        for (String text : List.of("I am not in immediate danger", "I am no longer in immediate danger",
                "There is no immediate danger", "ఇప్పుడు ప్రమాదం లేదు", "ippudu danger ledu", "What is BNSS 179?")) {
            if(ReplyLanguage.urgentMessage(text)) throw new AssertionError(text);
        }
        System.out.println("PASS 13 emergency routing cases");
        String definition="1. Example.—(1) A sample definition.";
        String penalty=" (2) Whoever commits this act shall be punished with "+"sample ".repeat(150)+"fine.";
        String rule=definition+penalty;
        String query="What is example?";
        assert Model.compact(rule,query).equals(definition);
        for(String other:List.of("What is another term?", "What is the punishment? What is example?", "Tell me more"))
            assert Model.compact(rule,other).equals(rule);
        for(String extra:List.of(" Exception: special circumstances.", " (3) A separate condition applies.", " Provided that the rule applies."))
            assert Model.compact(rule+extra,query).equals(rule+extra);
        System.out.println("PASS definition and penalty scope checks");
    }
}
