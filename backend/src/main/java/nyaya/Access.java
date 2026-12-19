package nyaya;

import jakarta.servlet.http.*;
import java.util.*;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.*;
import org.springframework.web.servlet.config.annotation.*;

@Component
class Access implements WebMvcConfigurer, HandlerInterceptor {
    private final App app;
    Access(App app) { this.app = app; }

    @Override public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(this).addPathPatterns("/api/**");
    }

    // Match Spring's resolved route so a path variable cannot create a fresh quota.
    private record Bucket(long start, int count) {}
    private final Map<String,Bucket> buckets = new HashMap<>();
    private synchronized void limit(String key, int max, HttpServletResponse response) {
        long now = System.nanoTime();
        long minute = 60_000_000_000L;
        buckets.values().removeIf(b -> now - b.start >= minute);
        Bucket b = buckets.getOrDefault(key, new Bucket(now, 0));
        if (b.count >= max) {
            response.setHeader("Retry-After", Long.toString(60-(now-b.start)/1_000_000_000L));
            throw App.error(429,"Too many requests. Try again in a minute.");
        }
        buckets.put(key, new Bucket(b.start, b.count+1));
    }

    @Override public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
        String route = String.valueOf(req.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE));
        String ip = req.getRemoteAddr();
        limit(ip, 240, res);
        if (!req.getMethod().equals("GET") && !"1".equals(req.getHeader("X-Nyaya")))
            throw App.error(403,"Invalid request.");
        if (req.getMethod().matches("POST|PATCH") && !route.equals("/api/dictate")) {
            long size = req.getContentLengthLong();
            if (size < 0 || size > 131072) throw App.error(413,"Request too large or missing length.");
        }
        switch (route) {
            case "/api/{mode:register|login|forgot}" -> limit(ip+"/auth", 15, res);
            case "/api/chat", "/api/preview", "/api/dictate", "/api/speak" ->
                limit(ip+route, 60, res);
            case "/api/me", "/api/logout", "/api/providers", "/api/laws", "/api/laws/{code}" -> {}
            case "/api/chats", "/api/chats/{id}" -> app.owner(req);
            case "/api/activity", "/api/audit" -> {
                var user = app.current(req);
                if (user == null) throw App.error(401,"Please log in.");
                if (!user.role().equals("admin") &&
                    !(route.equals("/api/activity") && user.role().equals("volunteer")))
                    throw App.error(403,"This role does not have access.");
            }
            default -> throw App.error(404,"Unknown endpoint.");
        }
        return true;
    }
}
