package dev.axiomatlas;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.server.ResponseStatusException;

@Controller
public class PublicController {
    private final PostRepository posts;
    private final ProjectRepository projects;

    public PublicController(PostRepository posts, ProjectRepository projects) {
        this.posts = posts;
        this.projects = projects;
    }

    @GetMapping("/")
    String home(Model model) {
        model.addAttribute("posts", posts.findByVisibilityOrderByCreatedAtDesc(Post.Visibility.PUBLIC).stream().limit(3).toList());
        model.addAttribute("projects", projects.findAllByOrderByCreatedAtDesc().stream().limit(3).toList());
        return "home";
    }

    @GetMapping("/posts")
    String posts(Model model) {
        model.addAttribute("posts", posts.findByVisibilityOrderByCreatedAtDesc(Post.Visibility.PUBLIC));
        return "posts";
    }

    @GetMapping("/posts/{slug}")
    String post(@PathVariable String slug, Model model) {
        model.addAttribute("post", posts.findBySlugAndVisibility(slug, Post.Visibility.PUBLIC)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND)));
        return "post";
    }

    @GetMapping("/projects")
    String projects(Model model) {
        model.addAttribute("projects", projects.findAllByOrderByCreatedAtDesc());
        return "projects";
    }

    @GetMapping("/login")
    String login() { return "login"; }
}
