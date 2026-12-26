package dev.axiomatlas.controller;

import dev.axiomatlas.dto.ContentDto.*;
import dev.axiomatlas.service.ContentService;
import java.security.Principal;
import java.util.List;
import java.util.Map;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ApiController {
    private final ContentService service;

    public ApiController(ContentService service) {
        this.service = service;
    }

    @GetMapping("/auth/csrf")
    Map<String, String> csrf(CsrfToken csrf) {
        return Map.of("token", csrf.getToken(), "headerName", csrf.getHeaderName());
    }

    @GetMapping("/auth/me")
    Map<String, Boolean> me(Principal principal) {
        return Map.of("authenticated", principal != null);
    }

    @GetMapping("/posts")
    List<PostSummary> posts() {
        return service.posts();
    }

    @GetMapping("/posts/{slug}")
    PostDetail post(@PathVariable String slug) {
        return service.post(slug);
    }

    @GetMapping("/projects")
    List<ProjectView> projects() {
        return service.projects();
    }

}
