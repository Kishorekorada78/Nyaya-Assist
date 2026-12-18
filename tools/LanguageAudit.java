package nyaya;

import java.nio.file.Files;
import java.nio.file.Path;

public class LanguageAudit {
    public static void main(String[] args) throws Exception {
        int n=0,miss=0;
        String[] tags={"en","te","te-Latn"};
        for(String line:Files.readAllLines(Path.of("evaluation/questions.psv"))){
            String[] fields=line.split("[|]");
            for(int i=1;i<4;i++){
                n++;
                if(!ReplyLanguage.resolve("auto",fields[i]).tag.equals(tags[i-1])){
                    miss++;
                    System.out.println(fields[i]);
                }
            }
        }
        System.out.println((n-miss)+"/"+n+" language tags");
        if(!AnswerCheck.reject("You will pay 1000 rupees.", "What happened?") ||
           !AnswerCheck.reject("జైలు శిక్ష మూడు సంవత్సరాలు.", "శిక్ష ఏమిటి?") ||
           AnswerCheck.reject("You can apply for a copy.", "Can I get a copy?"))
           throw new AssertionError("Sanction check regression");
    }
}
