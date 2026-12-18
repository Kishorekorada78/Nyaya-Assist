package nyaya;

import com.fasterxml.jackson.databind.*;
import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.io.IOException;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

// Run with -ea and NYAYA_CHAT_PORT set to an unused local port.
public class ProviderTest {
    public static void main(String[] args) throws Exception {
        ObjectMapper mapper=new ObjectMapper();
        var local=HttpServer.create(new InetSocketAddress("127.0.0.1",
            Integer.parseInt(System.getenv("NYAYA_CHAT_PORT"))),0);
        AtomicInteger calls=new AtomicInteger();
        local.createContext("/api/chat", exchange->{
            calls.incrementAndGet();
            exchange.getRequestBody().readAllBytes();
            try { Thread.sleep(250); } catch(InterruptedException e){ Thread.currentThread().interrupt(); }
            byte[] data=mapper.writeValueAsBytes(Map.of("message",Map.of("content","Local response.")));
            exchange.sendResponseHeaders(200,data.length);
            exchange.getResponseBody().write(data);
            exchange.close();
        });
        var legal=new LegalMcp(mapper){
            @Override JsonNode call(String tool,Map<String,String> args){
                if(tool.equals("search_laws"))return mapper.valueToTree(List.of(
                    Map.of("code","TEST-1","text","A synthetic public provision for testing only.")));
                return mapper.valueToTree(Map.of("matches",true,"url","https://example.invalid"));
            }
        };
        var model=new Model(mapper,legal,"test"){
            @Override boolean cloudAvailable(){return true;}
            @Override String gemini(String instruction,String question) throws IOException {
                assert !instruction.contains("private prior turn");
                if(question.equals("simulate outage"))throw new IOException();
                assert question.equals("allowed");
                return "Cloud response.";
            }
        };
        local.start();
        try(var pool=Executors.newFixedThreadPool(2)){
            var history=List.of(Map.<String,Object>of("role","user","content","private prior turn"),
                                Map.<String,Object>of("role","assistant","content","prior response"));
            var cloud=model.generate(history,"allowed","en",true);
            assert cloud.route().equals("gemini") && calls.get()==0;
            var a=pool.submit(()->model.generate(history,"private","en",false));
            var b=pool.submit(()->model.generate(history,"simulate outage","en",true));
            for(var pending:List.of(a,b))assert pending.get().text().startsWith("Local response.");
            assert calls.get()==2;
            System.out.println("PASS mock cloud consent, history isolation, outage fallback and concurrent requests");
        }finally{local.stop(0);legal.stop();}
    }
}
