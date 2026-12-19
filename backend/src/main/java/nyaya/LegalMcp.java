package nyaya;

import com.fasterxml.jackson.databind.*;
import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Component;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;

@Component
class LegalMcp {
    private final ObjectMapper json;
    private final ExecutorService reader=Executors.newSingleThreadExecutor();
    private Process server;
    private BufferedReader input;
    private BufferedWriter output;
    private long id;
    LegalMcp(ObjectMapper json){this.json=json;}

    // Start the local worker before accepting traffic. Guidance and drafts
    // should still open if the worker is temporarily unavailable.
    @jakarta.annotation.PostConstruct
    synchronized void warmUp(){
        try { connect(); }
        catch(Exception unavailable){
            if(server!=null)server.destroyForcibly();
            server=null;
            System.err.println("MCP unavailable at startup. Will retry on request.");
        }
    }

    private void send(Object message)throws IOException{
        output.write(json.writeValueAsString(message));
        output.newLine();
        output.flush();
    }
    private JsonNode rpc(String method,Object params)throws Exception{
        long serial=++id;
        send(Map.of("jsonrpc","2.0","id",serial,"method",method,"params",params));
        Future<JsonNode> read=reader.submit(()->{
            for(String line;(line=input.readLine())!=null;){
                var node=json.readTree(line);
                if(node.path("id").asLong(-1)==serial){
                    if(node.has("error"))throw new IOException("MCP protocol error");
                    return node.path("result");
                }
            }
            throw new EOFException();
        });
        return read.get(65,TimeUnit.SECONDS);
    }
    private void connect()throws Exception{
        if(server!=null&&server.isAlive())return;
        var pb=new ProcessBuilder(".venv/Scripts/python.exe","-X","utf8","tools/legal_mcp.py");
        pb.environment().remove("GEMINI_API_KEY");
        pb.redirectError(ProcessBuilder.Redirect.DISCARD);
        server=pb.start();
        input=server.inputReader(StandardCharsets.UTF_8);
        output=server.outputWriter(StandardCharsets.UTF_8);
        var hello=rpc("initialize",Map.of("protocolVersion","2025-06-18","capabilities",Map.of(),
                      "clientInfo",Map.of("name","nyaya-api","version","1.0")));
        if(!hello.path("capabilities").has("tools"))throw new IOException("MCP tools unavailable");
        send(Map.of("jsonrpc","2.0","method","notifications/initialized"));
    }
    synchronized JsonNode call(String tool,Map<String,String> args){
        try{
            connect();
            var result=rpc("tools/call",Map.of("name",tool,"arguments",args));
            if(result.path("isError").asBoolean())throw new IOException("Tool unavailable");
            return json.readTree(result.path("content").get(0).path("text").asText());
        }catch(Exception e){
            if(server!=null)server.destroyForcibly();
            server=null;
            System.err.println("Legal MCP failure: "+e.getClass().getSimpleName());
            throw App.error(503,"Legal sources unavailable. Check MCP, PostgreSQL and Ollama embeddings.");
        }
    }
    @PreDestroy synchronized void stop(){
        if(server!=null)server.destroy();
        reader.shutdownNow();
    }
}
