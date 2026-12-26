package dev.axiomatlas;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class ApiController {
    private final PostRepository posts;
    private final ProjectRepository projects;

    public ApiController(PostRepository posts, ProjectRepository projects) {
        this.posts = posts;
        this.projects = projects;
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
        return posts.findByVisibilityOrderByCreatedAtDesc(Post.Visibility.PUBLIC).stream()
            .map(PostSummary::new).toList();
    }

    @GetMapping("/posts/{slug}")
    PostDetail post(@PathVariable String slug) {
        return posts.findBySlugAndVisibility(slug, Post.Visibility.PUBLIC)
            .map(PostDetail::new)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @GetMapping("/projects")
    List<ProjectView> projects() {
        return projects.findAllByOrderByCreatedAtDesc().stream().map(ProjectView::new).toList();
    }

    public record PostSummary(Long id, String slug, String title, String summary, String createdAt) {
        PostSummary(Post post) { this(post.id, post.slug, post.title, post.summary, post.createdAt.toString()); }
    }

    public record PostDetail(Long id, String slug, String title, String summary, String body,
                             String visibility, String createdAt) {
        PostDetail(Post post) {
            this(post.id, post.slug, post.title, post.summary, post.body,
                 post.visibility.name(), post.createdAt.toString());
        }
    }

    public record ProjectView(Long id, String slug, String name, String summary, String status,
                              String repositoryUrl) {
        ProjectView(Project project) {
            this(project.id, project.slug, project.name, project.summary,
                 project.status.name(), project.repositoryUrl);
        }
    }
}
