package nyaya;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.Semaphore;
import java.util.regex.Pattern;

@Component
class Model {
    private final ObjectMapper json;
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
    private final Semaphore slot=new Semaphore(1);
    final LegalMcp legal;
    final String modelName;
    Model(ObjectMapper json,LegalMcp legal,
          @org.springframework.beans.factory.annotation.Value("${nyaya.model}") String modelName){
        this.json=json;this.legal=legal;this.modelName=modelName;
    }
    // Coalesce a first-turn source preview and chat lookup. No answer or raw query is cached.
    private com.fasterxml.jackson.databind.JsonNode lastHits;
    private byte[] key;
    private long lastAt;
    synchronized com.fasterxml.jackson.databind.JsonNode lookup(String question){
        try{
            byte[] hash=java.security.MessageDigest.getInstance("SHA-256")
                .digest(question.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            if(lastHits!=null && System.nanoTime()-lastAt<5_000_000_000L && Arrays.equals(hash,key))return lastHits;
            var hits=legal.call("search_laws",Map.of("query",question));
            key=hash;lastAt=System.nanoTime();lastHits=hits;
            return hits;
        }catch(java.security.NoSuchAlgorithmException e){throw new IllegalStateException(e);}
    }

    record Result(String text,String route,String language){}
    // Skip examples only when a later numbered provision clearly terminates them.
    // Do not discard intervening exceptions or provisos.
    static String compact(String body,String question){
        if(body.length()<900)return body;
        String rule=body;
        if(!question.matches("(?is).*(illustrat|example|ఉదాహరణ|udaharan).*")){
            rule=rule.replaceAll("(?s)\\s+Illustrations?\\.?\\s+\\(a\\)(?:(?![Ee]xception|[Pp]rovided).)*?(?=\\s+\\([2-9]\\) [A-Z])"," ");
        }
        // In a long definition list select the named definition and its subclauses.
        if(rule.length()>8000 && rule.contains("unless the context otherwise requires")){
            String lower=question.toLowerCase(Locale.ROOT);
            if(lower.contains("వినియోగదారు"))lower+=" consumer";
            String[] parts=rule.split("(?=\\(\\d+\\) [\"“])");
            String best="";
            int size=0;
            for(String part:parts){
                var m=Pattern.compile("^\\(\\d+\\) [\"“]([^\"”]+)[\"”]").matcher(part);
                if(m.find() && lower.contains(m.group(1).toLowerCase(Locale.ROOT)) && m.group(1).length()>size){
                    best=part;size=m.group(1).length();
                }
            }
            if(size>0)return best;
        }
        return rule;
    }

    Result generate(List<Map<String,Object>> history,String question,String choice){
        ReplyLanguage lang=ReplyLanguage.resolve(choice,question);
        if(ReplyLanguage.EMERGENCY.matcher(question).find())return new Result(lang.urgent(),"safety",lang.tag);
        if ("verified".equals(choice)) {
            String reply = legal.call("verified_rule",Map.of("query",question)).path("reply").asText();
            return new Result(reply,reply.startsWith("Statutory extract")?"verified":"abstain","en");
        }
        if(!slot.tryAcquire())throw App.error(429,lang.pick("Local AI is busy. Try again shortly.","స్థానిక AI పని చేస్తోంది. కొద్దిసేపటి తర్వాత ప్రయత్నించండి.","Local AI busy ga undi. Konchem sepu ayyaka prayatninchandi."));
        try{
            String query=question;
            if(question.length()<110 && question.toLowerCase(Locale.ROOT).matches("(?s).*(what if|what about|they|that section|this case|what next|tell me more|then what|వాళ్లు|అప్పుడు|ఆ తర్వాత|వినకపోతే|inka cheppu|appudu|vinakapothe|tarvatha|taruvata).*")){
                for(int i=history.size()-1;i>=0;i--){
                    if("user".equals(history.get(i).get("role"))){
                        String prior=history.get(i).get("content").toString();
                        query=question+" "+prior.substring(0,Math.min(450,prior.length()));break;
                    }
                }
            }
            var hits=lookup(query);
            if(hits.isEmpty())return new Result(lang.missing(),"no-match",lang.tag);
            StringBuilder evidence=new StringBuilder(),sources=new StringBuilder("\n\nSources · check applicability and amendments");
            for(var hit:hits){
                String code=hit.path("code").asText(),body=hit.path("text").asText();
                var check=legal.call("verify_citation",Map.of("code",code,"excerpt",body));
                if(!check.path("matches").asBoolean())throw App.error(503,"Source text mismatch. Reindex required.");
                // Use a verbatim portion and omit unrelated illustrative stories.
                String rule=compact(body,question);
                evidence.append("\n").append(code).append(": ").append(rule).append("\n");
                sources.append("\n").append(code).append(" · ").append(hit.path("title").asText())
                    .append(" · PDF p. ").append(hit.path("page").asInt()).append("\n").append(check.path("url").asText());
            }
            var first=hits.get(0);

            String code=first.path("code").asText();
            if(first.path("title").asText().contains("[OCR]") || evidence.length()+question.length()>8500
                    || code.equals("COI-370") || code.equals("COI-238")
                    || (code.startsWith("COI-") && first.path("text").asText().matches("(?is)^.{0,320}omitted by.*"))){
                return new Result(lang.review()+sources,"reference",lang.tag);
            }
            var messages=new ArrayList<Map<String,Object>>();
            var generationLanguage=lang==ReplyLanguage.ROMAN?ReplyLanguage.TE:lang;
            String prompt="""
                %s Use only the statutory text below. Give a single brief answer (under 25 words) preserving conditions and exceptions. If unclear, say so. Never add names, facts, citations or links.
                """.formatted(generationLanguage.prompt);
            messages.add(Map.of("role","system","content",prompt+"\nStatutory extracts:\n"+evidence));
            int start=history.size(),remaining=1400;
            while(start>=2){
                remaining-=history.get(start-1).get("content").toString().length()+history.get(start-2).get("content").toString().length();
                if(remaining<0)break;
                start-=2;
            }
            for(var turn:history.subList(start,history.size())){
                String text=turn.get("content").toString().split("\n\nSources ·",2)[0];
                messages.add(Map.of("role",turn.get("role"),"content",text));
            }
            messages.add(Map.of("role","user","content",question));
            var body=Map.of("model",modelName,"stream",false,"think",false,"messages",messages,"keep_alive","15m",
                "options",Map.of("temperature",0,"seed",42,"num_ctx",4096,"num_predict",128));
            var request=HttpRequest.newBuilder(URI.create("http://127.0.0.1:"+Integer.parseInt(System.getenv().getOrDefault("NYAYA_CHAT_PORT","11434"))+"/api/chat"))
                .timeout(Duration.ofSeconds(210)).header("Content-Type","application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))).build();
            var r=client.send(request,HttpResponse.BodyHandlers.ofString());
            String answer=json.readTree(r.body()).path("message").path("content").asText("").strip();
            if(r.statusCode()!=200||answer.isEmpty())throw new java.io.IOException();
            if(AnswerCheck.reversesExclusion(answer,evidence.toString()) || AnswerCheck.reject(answer,question) || !generationLanguage.accepts(answer))return new Result(lang.unverified()+sources,"reference",lang.tag);
            String withoutReference=answer;
            if(hits.size()==1 && code.matches("(COI|BNS|BNSS|CPA|MVA|LSA)-[0-9]+[A-Z]*")){
                String kind=code.startsWith("COI-")?"article":"section";
                String reference=code.substring(code.indexOf('-')+1);
                withoutReference=answer.replaceAll("(?i)\\b"+kind+"\\s+"+reference+"\\b(?!\\s*\\()","");
            }
            if(Pattern.compile("(?i)https?://|www\\.|(?:section|article|sec\\.|§)\\s*\\d|₹").matcher(withoutReference).find()
                    || "length".equals(json.readTree(r.body()).path("done_reason").asText()))
                return new Result(lang.unverified()+sources,"reference",lang.tag);
            if(lang==ReplyLanguage.ROMAN){
                answer=TeluguLatin.convert(answer);
                if(ReplyLanguage.TELUGU.matcher(answer).find())return new Result(lang.unverified()+sources,"reference",lang.tag);
                return new Result(answer+sources,"model-transliterated",lang.tag);
            }
            return new Result(answer+sources,"model",lang.tag);
        }catch(org.springframework.web.server.ResponseStatusException e){
            throw e;
        }catch(Exception e){
            if(e instanceof InterruptedException)Thread.currentThread().interrupt();
            throw App.error(503,lang.pick("Ollama did not respond. Check "+modelName+" and retry.",
              "Ollama స్పందించలేదు. మళ్లీ ప్రయత్నించండి.","Ollama spandinchaledu. Malli prayatninchandi."));
        }finally{slot.release();}
    }
}
