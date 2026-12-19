package nyaya;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.*;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;

@SpringBootApplication
@RestController
@RequestMapping("/api")
public class App {
    public static void main(String[] args) { SpringApplication.run(App.class,args); }
    final JdbcTemplate db;
    final Model model;
    final org.springframework.transaction.support.TransactionTemplate tx;
    private long windowStart=System.nanoTime();
    private int attempts;
    synchronized void checkAuthLimit(){
        long now=System.nanoTime();
        if(now-windowStart>60_000_000_000L){windowStart=now;attempts=0;}
        if(++attempts>30)throw error(429,"Too many attempts. Try again in a minute.");
    }
    final SecureRandom random=new SecureRandom();
    private final java.util.concurrent.Semaphore dictation = new java.util.concurrent.Semaphore(1);

    @PostMapping(value="/dictate", consumes="application/octet-stream")
    Object dictate(HttpServletRequest req, @RequestParam String language) {
        if (!Set.of("en","te").contains(language)) throw error(400,"Unsupported language.");
        final int limit = 32000 * 61;
        if (req.getContentLengthLong() > limit) throw error(413,"Recording too long.");
        if (!dictation.tryAcquire()) throw error(429,"Another recording is being transcribed.");
        Process worker = null;
        try {
            byte[] pcm = req.getInputStream().readNBytes(limit+1);
            if (pcm.length > limit) throw error(413,"Recording too long.");
            if (pcm.length < 9600 || pcm.length%2 != 0) throw error(422,"Recording too short.");
            var builder = new ProcessBuilder(".venv/Scripts/python.exe","-X","utf8",
                    "tools/transcribe.py",language);
            builder.environment().remove("NYAYA_DB_PASSWORD");
            builder.environment().remove("GEMINI_API_KEY");
            builder.redirectError(ProcessBuilder.Redirect.DISCARD);
            worker = builder.start();
            try (var stream = worker.getOutputStream()) { stream.write(pcm); }
            if (!worker.waitFor(90,java.util.concurrent.TimeUnit.SECONDS))
                throw error(504,"Transcription timed out.");
            if (worker.exitValue()!=0) throw error(503,"Local speech model unavailable.");
            String text = new String(worker.getInputStream().readAllBytes(),StandardCharsets.UTF_8).strip();
            if (text.isBlank()) throw error(422,"No speech detected.");
            return Map.of("text",text);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw error(503,"Transcription interrupted.");
        } catch (java.io.IOException e) {
            throw error(503,"Cannot start local speech recognition.");
        } finally {
            if (worker!=null && worker.isAlive()) worker.destroyForcibly();
            dictation.release();
        }
    }
    final Pbkdf2PasswordEncoder passwords=new Pbkdf2PasswordEncoder("",16,600000,
        Pbkdf2PasswordEncoder.SecretKeyFactoryAlgorithm.PBKDF2WithHmacSHA256);
    final String dummy=passwords.encode(UUID.randomUUID().toString());
    public App(JdbcTemplate db,Model model,org.springframework.transaction.support.TransactionTemplate tx){
        this.db=db;this.model=model;this.tx=tx;
    }

    static ResponseStatusException error(int code,String reason){
        return new ResponseStatusException(HttpStatus.valueOf(code),reason);
    }
    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<?> failure(ResponseStatusException e){
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("error",e.getReason()));
    }
    @org.springframework.context.annotation.Bean
    Filter apiFilter(){
        return (request,response,chain)->{
            var req=(HttpServletRequest)request;
            var res=(HttpServletResponse)response;
            if(!Set.of("localhost","127.0.0.1").contains(req.getServerName())){
                res.sendError(403);return;
            }
            res.setHeader("X-Frame-Options","DENY");
            res.setHeader("X-Content-Type-Options","nosniff");
            res.setHeader("Referrer-Policy","no-referrer");
            if(req.getRequestURI().startsWith("/api/")){
                res.setHeader("Cache-Control","no-store");
                if(!req.getMethod().equals("GET") && !"1".equals(req.getHeader("X-Nyaya"))){
                    res.sendError(403);return;
                }
            }
            chain.doFilter(request,response);
        };
    }
    String token(){
        byte[] b=new byte[32];random.nextBytes(b);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }
    String hash(String value){
        try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));}
        catch(NoSuchAlgorithmException ex){throw new IllegalStateException(ex);}
    }
    String cookie(HttpServletRequest req){
        if(req.getCookies()!=null) for(var c:req.getCookies()) if(c.getName().equals("nyaya_sid")) return c.getValue();
        return "";
    }
    void setCookie(HttpServletResponse res,String value,long age){
        res.addHeader("Set-Cookie",ResponseCookie.from("nyaya_sid",value).httpOnly(true)
                .sameSite("Strict").path("/api").maxAge(age).build().toString());
    }
    record User(long id,String name){}
    User current(HttpServletRequest req){
        var key=cookie(req);
        if(key.isEmpty())return null;
        return db.query("select a.id,a.name from accounts a join sessions s on s.owner=a.id where token_hash=? and expires>now()",
            (rs,n)->new User(rs.getLong(1),rs.getString(2)),hash(key)).stream().findFirst()
            .orElseThrow(()->error(401,"Session expired. Log in again."));
    }
    long owner(HttpServletRequest req){
        var u=current(req);if(u==null)throw error(401,"Please log in.");return u.id;
    }
    @GetMapping("/providers") Object providers(){
        return Map.of("gemini", model.cloudAvailable());
    }
    @GetMapping("/me") Object me(HttpServletRequest req){
        User u=current(req);return u==null?Map.of():u;
    }
    @PostMapping("/logout") Object logout(HttpServletRequest req,HttpServletResponse res){
        db.update("delete from sessions where token_hash=? or expires<=now()",hash(cookie(req)));
        setCookie(res,"",0);return Map.of();
    }
    record Credentials(String name,String email,String password,String recovery,boolean remember){}
    @Transactional
    @PostMapping("/{mode:register|login|forgot}")
    public Object auth(@PathVariable String mode,@RequestBody Credentials c,HttpServletRequest req,HttpServletResponse res){
        checkAuthLimit();
        String email=Objects.toString(c.email,"").strip().toLowerCase(Locale.ROOT);
        String name=Objects.toString(c.name,"").strip();
        if(email.length()>254||!email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")||c.password==null||c.password.length()<8||c.password.length()>256)
            throw error(400,"Enter a valid email and a password of 8–256 characters.");
        String code=token();
        long id;
        if(mode.equals("register")){
            if(name.isBlank()||name.length()>100)throw error(400,"Enter a valid name.");
            var ids=db.queryForList("insert into accounts(name,email,password_hash,recovery_hash) values (?,?,?,?) on conflict do nothing returning id",
                Long.class,name,email,passwords.encode(c.password),hash(code));
            if(ids.isEmpty())throw error(409,"This email is already registered.");
            id=ids.get(0);
        }else if(mode.equals("forgot")){
            var ids=db.queryForList("update accounts set password_hash=?,recovery_hash=? where email=? and recovery_hash=? returning id",
                Long.class,passwords.encode(c.password),hash(code),email,hash(Objects.toString(c.recovery,"").strip()));
            if(ids.isEmpty())throw error(400,"Invalid email or recovery code.");
            id=ids.get(0);
            db.update("delete from sessions where owner=?",id);
        }else{
            var rows=db.queryForList("select id,password_hash from accounts where email=? for update",email);
            if(!passwords.matches(c.password,rows.isEmpty()?dummy:(String)rows.get(0).get("password_hash"))||rows.isEmpty())
                throw error(401,"Incorrect email or password.");
            id=(Long)rows.get(0).get("id");
        }
        db.update("delete from sessions where token_hash=? or expires<=now()",hash(cookie(req)));
        String sid=token();
        int age=c.remember?2592000:43200;
        db.update("insert into sessions values (?,?,now()+? * interval '1 second')",hash(sid),id,age);
        setCookie(res,sid,c.remember?age:-1);
        return mode.equals("login")?Map.of():Map.of("recovery",code);
    }
    @GetMapping("/chats") Object chats(HttpServletRequest req){
        return db.queryForList("select id,title,updated from chats where owner=? order by updated desc",owner(req));
    }
    List<Map<String,Object>> history(long user,UUID id){
        if(db.queryForObject("select count(*) from chats where id=? and owner=?",Integer.class,id,user)==0)
            throw error(404,"Conversation not found.");
        return db.queryForList("select role,content from messages where chat=? order by id",id);
    }
    @GetMapping("/chats/{id}") Object read(HttpServletRequest req,@PathVariable UUID id){return history(owner(req),id);}
    @DeleteMapping("/chats/{id}") Object delete(HttpServletRequest req,@PathVariable UUID id){
        db.update("delete from chats where id=? and owner=?",id,owner(req));return Map.of();
    }
    @PatchMapping("/chats/{id}") Object rename(HttpServletRequest req,@PathVariable UUID id,@RequestBody Map<String,String> body){
        String title=body.getOrDefault("title","").strip();
        if(title.isBlank()||title.length()>160)throw error(400,"Use 1–160 characters.");
        db.update("update chats set title=? where id=? and owner=?",title,id,owner(req));return Map.of();
    }
    record Ask(boolean cloud, UUID id,String message,String language,boolean save,List<Map<String,String>> context){}
    @GetMapping("/laws") Object laws(){return model.legal.call("list_sources",Map.of());}
    @GetMapping("/laws/{code}") Object law(@PathVariable String code){
        var hit=model.legal.call("get_provision",Map.of("code",code));
        if(hit.isNull())throw error(404,"Not indexed.");
        return hit;
    }
    @PostMapping("/preview")
    Object preview(@RequestBody Ask ask){
        String q=Objects.toString(ask.message,"").strip();
        if(q.isEmpty()||q.length()>3000||ReplyLanguage.EMERGENCY.matcher(q).find())return Map.of();
        var hits=model.lookup(q);
        if(hits.isEmpty())return Map.of();
        var hit=hits.get(0);
        return Map.of("code",hit.path("code").asText(),"title",hit.path("title").asText(),
            "url",hit.path("url").asText(),"page",hit.path("page").asInt());
    }
    @PostMapping("/chat")
    Object answer(HttpServletRequest req,@RequestBody Ask ask){
        var user=current(req);
        String q=Objects.toString(ask.message,"").strip();
        if(q.isEmpty()||q.length()>3000)throw error(400,"Enter up to 3000 characters.");
        var turns=new ArrayList<Map<String,Object>>();
        if(ask.id!=null)turns.addAll(history(owner(req),ask.id));
        else if(ask.context!=null)for(var turn:ask.context){
            String role=turn.get("role"),content=turn.get("content");
            if(("assistant".equals(role)||"user".equals(role))&&content!=null&&content.length()<=4000)
                turns.add(Map.of("role",role,"content",content));
        }
        Model.Result result=model.generate(turns,q,ask.language,ask.cloud);
        String reply=result.text();
        if(ask.save && user!=null){
            UUID id=ask.id==null?UUID.randomUUID():ask.id;
            tx.executeWithoutResult(status->{
                if(ask.id==null)db.update("insert into chats(id,owner,title) values (?,?,left(?,80))",id,user.id,q);
                else if(db.update("update chats set updated=now() where id=? and owner=?",id,user.id)==0)
                    throw error(404,"Conversation deleted.");
                db.update("insert into messages(chat,role,content) values (?,'user',?),(?,'assistant',?)",id,q,id,reply);
            });
            return Map.of("reply",reply,"id",id,"language",result.language(),"route",result.route());
        }
        return Map.of("reply",reply,"language",result.language(),"route",result.route());
    }
}
