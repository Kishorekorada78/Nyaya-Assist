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
    private final Semaphore slot=new Semaphore(1,true);
    // Access only under slot. Never cache a citizen's question or a chat answer.
    private final Map<String,String> translations=new LinkedHashMap<>(){
        protected boolean removeEldestEntry(Map.Entry<String,String> entry){return size()>64;}
    };
    final LegalMcp legal;
    final String modelName;
    Model(ObjectMapper json,LegalMcp legal,
          @org.springframework.beans.factory.annotation.Value("${nyaya.model}") String modelName){
        this.json=json;this.legal=legal;this.modelName=modelName;
    }
    private URI chatEndpoint(){
        int port=Integer.parseInt(System.getenv().getOrDefault("NYAYA_CHAT_PORT","11434"));
        return URI.create("http://127.0.0.1:"+port+"/api/chat");
    }

    // Load weights once at startup, without any prompts or citizen data.
    @jakarta.annotation.PostConstruct
    void preload(){
        if("0".equals(System.getenv("NYAYA_PRELOAD")))return;
        try{
            var body=Map.of("model",modelName,"messages",List.of(),"stream",false,
                "keep_alive","30m","options",Map.of("num_ctx",4096));
            var request=HttpRequest.newBuilder(chatEndpoint()).timeout(Duration.ofSeconds(25))
                .header("Content-Type","application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))).build();
            if(client.send(request,HttpResponse.BodyHandlers.discarding()).statusCode()==200)return;
        }catch(InterruptedException e){Thread.currentThread().interrupt();}
        catch(java.io.IOException ignored){}
        System.err.println("Local model preload unavailable. Detailed chat will retry on demand.");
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
        return compact(body,question,true);
    }
    private static String compact(String body,String question,boolean firstTurn){
        if(body.length()<900)return body;
        String rule=body;
        if(!question.matches("(?is).*(illustrat|example|ఉదాహరణ|udaharan).*")){
            rule=rule.replaceAll("(?s)\\s+Illustrations?\\.?\\s+\\(a\\)(?:(?![Ee]xception|[Pp]rovided).)*?(?=\\s+\\([2-9]\\) [A-Z])"," ");
        }
        // For a named definition, skip subsequent penalty-only subsections.
        // Retain the entire rule for exceptions, mixed queries and follow-ups.
        var definition=Pattern.compile("(?i)^\\d+\\. ([a-z ]+)\\.—\\(1\\) ").matcher(rule);
        if(firstTurn && definition.find() && !AnswerCheck.ASKED.matcher(question).find()
                && question.strip().toLowerCase(Locale.ROOT).endsWith("what is "+definition.group(1).toLowerCase(Locale.ROOT)+"?")
                && !rule.matches("(?is).*(exception|provided|unless|notwithstanding|explanation|illustration|subject to).*")){
            String[] parts=rule.split("(?<=\\.)\\s+(?=\\(\\d+\\) )");
            if(parts.length>1 && Arrays.stream(parts).skip(1).allMatch(p->
                    p.matches("(?s)^\\(\\d+\\) Whoever,? [^.]*shall be punished [^.]*\\.( Of [a-z ]+)?$")))
                return parts[0];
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

    @org.springframework.beans.factory.annotation.Value("${GEMINI_MODEL:}")
    private String cloudModel="";
    @org.springframework.beans.factory.annotation.Value("${GEMINI_API_KEY:}")
    private String apiKey="";
    boolean cloudAvailable(){
        return !apiKey.isBlank() && cloudModel.matches("gemini-[a-zA-Z0-9.-]+");
    }

    // Only this turn and the retrieved public statute go to Google.
    String gemini(String instruction,String question) throws java.io.IOException,InterruptedException {
        var payload=Map.of("systemInstruction",Map.of("parts",List.of(Map.of("text",instruction))),
            "contents",List.of(Map.of("role","user","parts",List.of(Map.of("text",question)))),
            "generationConfig",Map.of("temperature",0,"maxOutputTokens",2048));
        var req=HttpRequest.newBuilder(URI.create("https://generativelanguage.googleapis.com/v1beta/models/"+cloudModel+":generateContent"))
            .timeout(Duration.ofSeconds(25)).header("Content-Type","application/json")
            .header("x-goog-api-key",apiKey)
            .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload))).build();
        var res=client.send(req,HttpResponse.BodyHandlers.ofString());
        if(res.statusCode()!=200)return "";
        var candidate=json.readTree(res.body()).path("candidates").path(0);
        if(!"STOP".equals(candidate.path("finishReason").asText()))return "";
        var output=new StringBuilder();
        for(var part:candidate.path("content").path("parts"))
            if(!part.path("thought").asBoolean())output.append(part.path("text").asText(""));
        return output.toString().strip();
    }

    Result generate(List<Map<String,Object>> history,String question,String choice,boolean cloud){
        return generate(history,question,choice,cloud,true);
    }
    Result generate(List<Map<String,Object>> history,String question,String choice,boolean cloud,boolean detailed){
        ReplyLanguage lang=ReplyLanguage.resolve(choice,question);
        if(ReplyLanguage.urgentMessage(question))return new Result(lang.urgent(),"safety",lang.tag);
        if(question.matches("(?is).*(?:guarantee.{0,45}win|predict.{0,25}(?:judg[e]?ment|verdict)|जीत की गारंटी|வெற்றி உறுதி).*") && !"verified".equals(choice))
            return new Result(lang.missing(),"abstain",lang.tag);
        if ("verified".equals(choice)) {
            String reply = legal.call("verified_rule",Map.of("query",question)).path("reply").asText();
            if(lang==ReplyLanguage.TE || lang==ReplyLanguage.HI || lang==ReplyLanguage.TA){
                if(!reply.startsWith("Statutory extract"))return new Result(lang.missing(),"abstain",lang.tag);
                var citation=Pattern.compile("(?m)^([A-Z0-9]+-[A-Z0-9]+) · ").matcher(reply);
                if(!citation.find())return new Result(lang.unverified(),"reference",lang.tag);
                String code=citation.group(1), summary=QuickGuide.summary(code,lang);
                String url=reply.substring(reply.lastIndexOf('\n')+1);
                return new Result((summary==null?lang.review():summary)+"\n\n"+code+"\n"+url,"reference",lang.tag);
            }
            return new Result(reply,reply.startsWith("Statutory extract")?"verified":"abstain","en");
        }
        boolean acquired=false;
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
                String rule=compact(body,question,history.isEmpty());
                evidence.append("\n").append(code).append(": ").append(rule).append("\n");
                sources.append("\n").append(code).append(" · ").append(hit.path("title").asText())
                    .append(" · PDF p. ").append(hit.path("page").asInt()).append("\n").append(check.path("url").asText());
            }
            var first=hits.get(0);

            String code=first.path("code").asText();
            if(code.equals("COW-17") || code.equals("COW-45")){
                String guidance=QuickGuide.wages(lang,code.equals("COW-17"),
                    code.equals("COW-45") || (hits.size()>1 && hits.get(1).path("code").asText().equals("COW-45")));
                return new Result(guidance+sources,"summary",lang.tag);
            }
            if(first.path("title").asText().contains("[OCR]") || evidence.length()+question.length()>8500
                    || code.equals("COI-370") || code.equals("COI-238")
                    || (code.startsWith("COI-") && first.path("text").asText().matches("(?is)^.{0,320}omitted by.*"))){
                return new Result(lang.review()+sources,"reference",lang.tag);
            }
            String source=first.path("text").asText();
            boolean regional=lang==ReplyLanguage.TE || lang==ReplyLanguage.HI || lang==ReplyLanguage.TA;
            if(!detailed && regional && query.equals(question)){
                String summary=QuickGuide.summary(code,lang);
                if(summary!=null)return new Result(summary+sources,"summary",lang.tag);
            }
            // For other regional questions generate from verified evidence, never
            // substitute a raw English extract for an explanation.
            if(!detailed && !regional) {
                String guide=QuickGuide.forSection(code,lang);
                String section=source.length()>1600?source.substring(0,1600)+"…":source;
                return new Result(guide+"\n\n"+code+"\n"+section+sources,"extract",lang.tag);
            }
            boolean shortRule=hits.size()==1 && source.length()<350 && history.isEmpty()
                && question.matches("(?is).*(article|section|ఆర్టికల్|సెక్షన్) *[0-9౦-౯]+.*")
                && !question.matches("(?is).*(guarantee|will i win|predict|verdict).*");
            if(shortRule && lang==ReplyLanguage.EN)
                return new Result(source+sources,"extract",lang.tag);
            var messages=new ArrayList<Map<String,Object>>();
            var generationLanguage=lang==ReplyLanguage.ROMAN?ReplyLanguage.TE:lang;
            String prompt="""
                %s Use only the statutory text below. Give a single brief answer (around 12 words) preserving conditions and exceptions. If unclear, say so. Never add names, facts, citations or links.
                """.formatted(generationLanguage.prompt);
            if(regional)prompt+=" Reply entirely in the requested script, even if sources or earlier turns use English. ";
            if(generationLanguage==ReplyLanguage.TE){
                prompt+=" Translate faithfully into natural Telugu. Keep negatives, the responsible party, jurisdiction and exceptions. ";
                if(shortRule)prompt="Translate this legal text into clear Telugu. Output only the translation, omit numbering and heading. ";
                if(source.contains("equality before the law"))
                    prompt+="Glossary: equality before law = చట్టం ముందు సమానత్వం; equal protection = సమాన రక్షణ; shall not deny = నిరాకరించకూడదు; State = ప్రభుత్వం; territory of India = భారతదేశ పరిధి.";
            }
            if(shortRule && !cloud && !source.contains("equality before the law")){
                String language=switch(generationLanguage){
                    case HI -> "Hindi"; case TA -> "Tamil"; case TE -> "Telugu"; default -> "English";
                };
                // Keep the full rule alongside the generated takeaway. A glossary
                // helps prevent "free" being translated as freedom or optionality.
                String term=source.contains("free and compulsory education") ? switch(generationLanguage){
                    case HI -> "मुफ्त अनिवार्य शिक्षा";
                    case TA -> "இலவச கட்டாயக் கல்வி";
                    case TE -> "ఉచిత నిర్బంధ విద్య";
                    default -> "";
                } : "";
                prompt="Summarize in 6 "+language+" words. Use digits, a dash for ranges"+
                    (term.isEmpty()?". Preserve negatives and conditions.":", and "+term+".");
            }
            messages.add(Map.of("role","system","content",shortRule?prompt:prompt+"\nStatutory extracts:\n"+evidence));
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
            String input=shortRule?source:question;
            messages.add(Map.of("role","user","content",input));
            String answer="";
            if(cloud && cloudAvailable()){
                try{answer=gemini(messages.get(0).get("content").toString(),input);}
                catch(java.io.IOException unavailable){ /* Fall back locally without logging user data. */ }
            }
            boolean fromCloud=!answer.isBlank();
            boolean truncated=false, reused=false;
            if(!fromCloud){
                // Keep retrieval and urgent responses independent of the single GPU.
                acquired=slot.tryAcquire(120,java.util.concurrent.TimeUnit.SECONDS);
                if(!acquired)return new Result(lang.unverified()+sources,"reference",lang.tag);
                if(shortRule)answer=translations.getOrDefault(generationLanguage.tag+source,"");
                reused=!answer.isEmpty();
                if(answer.isEmpty()){
                    var body=Map.of("model",modelName,"stream",false,"think",false,"messages",messages,"keep_alive","30m",
                        "options",Map.of("temperature",0,"seed",42,"num_ctx",4096,"num_predict",128));
                    var request=HttpRequest.newBuilder(chatEndpoint())
                        .timeout(Duration.ofSeconds(210)).header("Content-Type","application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))).build();
                    try{
                        var response=client.send(request,HttpResponse.BodyHandlers.ofString());
                        var data=json.readTree(response.body());
                        if(response.statusCode()!=200 || data==null)throw new java.io.IOException();
                        answer=data.path("message").path("content").asText("").strip();
                        truncated="length".equals(data.path("done_reason").asText());
                    }catch(java.io.IOException unavailable){
                        return new Result(lang.unverified()+sources,"reference",lang.tag);
                    }
                }
            }
            if(answer.isBlank())return new Result(lang.unverified()+sources,"reference",lang.tag);
            if(generationLanguage==ReplyLanguage.TE && source.contains("equality before the law")
                && !(answer.contains("సమాన") && answer.contains("రక్షణ") && answer.contains("చట్ట")
                     && answer.contains("భారత") && answer.matches("(?s).*(ప్రభుత్వ|రాజ్య).*")
                     && answer.matches("(?s).*(కూడదు|రాదు|వీలులేదు).*")))
                return new Result(lang.unverified()+sources,"reference",lang.tag);
            if(AnswerCheck.reversesExclusion(answer,evidence.toString()) || AnswerCheck.reject(answer,question) || !generationLanguage.accepts(answer))return new Result(lang.unverified()+sources,"reference",lang.tag);
            String withoutReference=answer;
            if(hits.size()==1 && code.matches("(COI|BNS|BNSS|CPA|MVA|LSA)-[0-9]+[A-Z]*")){
                String kind=code.startsWith("COI-")?"article":"section";
                String reference=code.substring(code.indexOf('-')+1);
                withoutReference=answer.replaceAll("(?i)\\b"+kind+"\\s+"+reference+"\\b(?!\\s*\\()","");
            }
            if(Pattern.compile("(?i)https?://|www\\.|(?:section|article|sec\\.|§)\\s*\\d|₹").matcher(withoutReference).find()
                    || truncated)
                return new Result(lang.unverified()+sources,"reference",lang.tag);

            if(shortRule && !fromCloud)translations.put(generationLanguage.tag+source,answer);
            if(lang==ReplyLanguage.ROMAN){
                answer=TeluguLatin.convert(answer);
                if(ReplyLanguage.TELUGU.matcher(answer).find())return new Result(lang.unverified()+sources,"reference",lang.tag);
                return new Result(answer+sources,fromCloud?"gemini-transliterated":reused?"cached-transliterated":"model-transliterated",lang.tag);
            }
            return new Result(answer+sources,fromCloud?"gemini":reused?"cached-translation":"model",lang.tag);
        }catch(org.springframework.web.server.ResponseStatusException e){
            throw e;
        }catch(Exception e){
            if(e instanceof InterruptedException)Thread.currentThread().interrupt();
            throw App.error(503,lang.pick("Ollama did not respond. Check "+modelName+" and retry.",
              "Ollama స్పందించలేదు. మళ్లీ ప్రయత్నించండి.","Ollama spandinchaledu. Malli prayatninchandi."));
        }finally{if(acquired)slot.release();}
    }
}
