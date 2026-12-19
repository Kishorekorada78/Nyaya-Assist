package nyaya;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Set;
import java.util.concurrent.*;
import java.nio.charset.StandardCharsets;
import java.io.IOException;

/** Offline fallback. No user text in command arguments, files, errors or logs. */
@RestController
@RequestMapping("/api")
class Speech {
    private final Semaphore slot=new Semaphore(1);
    record Request(String language,String text) {}
    @PostMapping(value="/speak",consumes="application/json")
    ResponseEntity<byte[]> synthesize(@RequestBody Request req) {
        if(req.language()==null || !Set.of("te","ta","hi","en").contains(req.language())
                ||req.text()==null || req.text().isBlank() || req.text().length()>700 || req.text().contains("\0"))
            throw App.error(400,"Invalid speech request.");
        if(!slot.tryAcquire())throw App.error(429,"Voice busy.");
        Process worker=null;
        try {
            var builder=new ProcessBuilder(".venv/Scripts/python.exe","-X","utf8","tools/speak.py",req.language());
            builder.environment().remove("NYAYA_DB_PASSWORD");
            builder.environment().remove("GEMINI_API_KEY");
            builder.redirectError(ProcessBuilder.Redirect.DISCARD);
            worker=builder.start();
            final Process child=worker;
            try(var pool=Executors.newSingleThreadExecutor()){
                var audio=pool.submit(()->child.getInputStream().readNBytes(6000001));
                try {
                    try(var input=child.getOutputStream()){
                        input.write(req.text().getBytes(StandardCharsets.UTF_8));
                    }
                    if(!child.waitFor(12,TimeUnit.SECONDS)||child.exitValue()!=0)
                        throw App.error(503,"Local voice unavailable.");
                    byte[] wav=audio.get(2,TimeUnit.SECONDS);
                    if(wav.length<44 || wav.length>6000000)throw App.error(503,"Voice unavailable.");
                    return ResponseEntity.ok().header("Content-Type","audio/wav").body(wav);
                } finally {if(child.isAlive())child.destroyForcibly();}
            }
        }catch(InterruptedException e){
            Thread.currentThread().interrupt();
            throw App.error(503,"Speech interrupted.");
        }catch(IOException|ExecutionException|TimeoutException e){
            throw App.error(503,"Voice unavailable.");
        }finally{
            if(worker!=null&&worker.isAlive())worker.destroyForcibly();
            slot.release();
        }
    }
}
