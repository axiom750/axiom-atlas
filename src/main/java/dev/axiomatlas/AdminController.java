package dev.axiomatlas;

import java.time.Instant;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.server.ResponseStatusException;

@Controller
public class AdminController {
    private final PostRepository posts;
    private final ProjectRepository projects;

    public AdminController(PostRepository posts, ProjectRepository projects) {
        this.posts = posts;
        this.projects = projects;
    }

    @GetMapping("/admin")
    String dashboard(Model model) {
        model.addAttribute("posts", posts.findAllByOrderByCreatedAtDesc());
        model.addAttribute("projects", projects.findAllByOrderByCreatedAtDesc());
        return "admin";
    }

    @GetMapping("/admin/posts/new")
    String newPost(Model model) {
        model.addAttribute("post", new Post());
        return "post-form";
    }

    @GetMapping("/admin/posts/{id}/edit")
    String editPost(@PathVariable Long id, Model model) {
        model.addAttribute("post", posts.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND)));
        return "post-form";
    }

    @PostMapping("/admin/posts/save")
    String savePost(@RequestParam(required = false) Long id, @RequestParam String title,
            @RequestParam String summary, @RequestParam String body, @RequestParam Post.Visibility visibility) {
        String cleanTitle = required(title, 200);
        Post post = id == null ? new Post() : posts.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        post.title = cleanTitle;
        post.summary = required(summary, 500);
        post.body = required(body, 100_000);
        post.visibility = visibility;
        if (id == null) {
            post.slug = uniquePostSlug(cleanTitle);
            post.createdAt = Instant.now();
        }
        post.updatedAt = Instant.now();
        posts.save(post);
        return "redirect:/admin";
    }

    @PostMapping("/admin/posts/{id}/delete")
    String deletePost(@PathVariable Long id) {
        posts.deleteById(id);
        return "redirect:/admin";
    }

    @GetMapping("/admin/projects/new")
    String newProject(Model model) {
        model.addAttribute("project", new Project());
        return "project-form";
    }

    @GetMapping("/admin/projects/{id}/edit")
    String editProject(@PathVariable Long id, Model model) {
        model.addAttribute("project", projects.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND)));
        return "project-form";
    }

    @PostMapping("/admin/projects/save")
    String saveProject(@RequestParam(required = false) Long id, @RequestParam String name,
            @RequestParam String summary, @RequestParam Project.Status status,
            @RequestParam(required = false) String repositoryUrl) {
        String cleanName = required(name, 200);
        Project project = id == null ? new Project() : projects.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        project.name = cleanName;
        project.summary = required(summary, 500);
        project.status = status;
        String url = repositoryUrl == null ? "" : repositoryUrl.trim();
        if (!url.isEmpty() && (!url.startsWith("https://") || url.length() > 500)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Repository URL must use HTTPS");
        }
        project.repositoryUrl = url.isEmpty() ? null : url;
        if (id == null) {
            project.slug = uniqueProjectSlug(cleanName);
            project.createdAt = Instant.now();
        }
        projects.save(project);
        return "redirect:/admin";
    }

    @PostMapping("/admin/projects/{id}/delete")
    String deleteProject(@PathVariable Long id) {
        projects.deleteById(id);
        return "redirect:/admin";
    }

    private String required(String input, int max) {
        String value = input.trim();
        if (value.isEmpty() || value.length() > max) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Required field is empty or too long");
        }
        return value;
    }

    private String slug(String name) {
        String base = name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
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
}
