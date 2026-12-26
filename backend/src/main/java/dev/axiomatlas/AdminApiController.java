package dev.axiomatlas;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin")
public class AdminApiController {
    private final PostRepository posts;
    private final ProjectRepository projects;

    public AdminApiController(PostRepository posts, ProjectRepository projects) {
        this.posts = posts;
        this.projects = projects;
    }

    @GetMapping("/posts")
    List<ApiController.PostDetail> posts() {
        return posts.findAllByOrderByCreatedAtDesc().stream().map(ApiController.PostDetail::new).toList();
    }

    @PostMapping("/posts")
    ApiController.PostDetail createPost(@Valid @RequestBody PostInput input) {
        Post post = new Post();
        post.slug = uniquePostSlug(input.title());
        post.createdAt = Instant.now();
        return savePost(post, input);
    }

    @PutMapping("/posts/{id}")
    ApiController.PostDetail updatePost(@PathVariable Long id, @Valid @RequestBody PostInput input) {
        return savePost(posts.findById(id).orElseThrow(() -> notFound()), input);
    }

    @DeleteMapping("/posts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deletePost(@PathVariable Long id) {
        if (!posts.existsById(id)) throw notFound();
        posts.deleteById(id);
    }

    @GetMapping("/projects")
    List<ApiController.ProjectView> projects() {
        return projects.findAllByOrderByCreatedAtDesc().stream().map(ApiController.ProjectView::new).toList();
    }

    @PostMapping("/projects")
    ApiController.ProjectView createProject(@Valid @RequestBody ProjectInput input) {
        Project project = new Project();
        project.slug = uniqueProjectSlug(input.name());
        project.createdAt = Instant.now();
        return saveProject(project, input);
    }

    @PutMapping("/projects/{id}")
    ApiController.ProjectView updateProject(@PathVariable Long id, @Valid @RequestBody ProjectInput input) {
        return saveProject(projects.findById(id).orElseThrow(() -> notFound()), input);
    }

    @DeleteMapping("/projects/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteProject(@PathVariable Long id) {
        if (!projects.existsById(id)) throw notFound();
        projects.deleteById(id);
    }

    private ApiController.PostDetail savePost(Post post, PostInput input) {
        post.title = input.title().trim();
        post.summary = input.summary().trim();
        post.body = input.body().trim();
        post.visibility = input.visibility();
        post.updatedAt = Instant.now();
        return new ApiController.PostDetail(posts.save(post));
    }

    private ApiController.ProjectView saveProject(Project project, ProjectInput input) {
        String url = input.repositoryUrl() == null ? "" : input.repositoryUrl().trim();
        if (!url.isEmpty() && !url.matches("https://[^\\s]+")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Repository URL must use HTTPS");
        }
        project.name = input.name().trim();
        project.summary = input.summary().trim();
        project.status = input.status();
        project.repositoryUrl = url.isEmpty() ? null : url;
        return new ApiController.ProjectView(projects.save(project));
    }

    private String slug(String text) {
        String base = text.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        return base.isEmpty() ? "entry" : base.substring(0, Math.min(base.length(), 140));
    }

    private String uniquePostSlug(String title) {
        String base = slug(title), candidate = base;
        for (int n = 2; posts.existsBySlug(candidate); n++) candidate = base + "-" + n;
        return candidate;
    }

    private String uniqueProjectSlug(String name) {
        String base = slug(name), candidate = base;
        for (int n = 2; projects.existsBySlug(candidate); n++) candidate = base + "-" + n;
        return candidate;
    }

    private ResponseStatusException notFound() { return new ResponseStatusException(HttpStatus.NOT_FOUND); }

    public record PostInput(@NotBlank @Size(max = 200) String title,
                            @NotBlank @Size(max = 500) String summary,
                            @NotBlank @Size(max = 100000) String body,
                            @NotNull Post.Visibility visibility) { }

    public record ProjectInput(@NotBlank @Size(max = 200) String name,
                               @NotBlank @Size(max = 500) String summary,
                               @NotNull Project.Status status,
                               @Size(max = 500) String repositoryUrl) { }
}
