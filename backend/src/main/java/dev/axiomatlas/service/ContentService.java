package dev.axiomatlas.service;

import dev.axiomatlas.entity.Post;
import dev.axiomatlas.mapper.ContentMapper;
import dev.axiomatlas.entity.Project;
import dev.axiomatlas.dto.ContentDto.*;
import dev.axiomatlas.repository.PostRepository;
import dev.axiomatlas.repository.ProjectRepository;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class ContentService {
    private final PostRepository posts;
    private final ProjectRepository projects;

    public ContentService(PostRepository posts, ProjectRepository projects) {
        this.posts = posts;
        this.projects = projects;
    }

    public List<PostSummary> posts() {
        return posts.findByVisibilityOrderByCreatedAtDesc(Post.Visibility.PUBLIC).stream()
            .map(ContentMapper::summary).toList();
    }

    public PostDetail post(String slug) {
        return posts.findBySlugAndVisibility(slug, Post.Visibility.PUBLIC)
            .map(ContentMapper::detail)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    public List<ProjectView> projects() {
        return projects.findAllByOrderByCreatedAtDesc().stream().map(ContentMapper::project).toList();
    }

    public List<PostDetail> allPosts() {
        return posts.findAllByOrderByCreatedAtDesc().stream().map(ContentMapper::detail).toList();
    }

    public PostDetail createPost(PostInput input) {
        Post post = new Post();
        post.slug = uniquePostSlug(input.title());
        post.createdAt = Instant.now();
        return savePost(post, input);
    }

    public PostDetail updatePost(Long id, PostInput input) {
        return savePost(posts.findById(id).orElseThrow(() -> notFound()), input);
    }

    public void deletePost(Long id) {
        if (!posts.existsById(id)) throw notFound();
        posts.deleteById(id);
    }


    public ProjectView createProject(ProjectInput input) {
        Project project = new Project();
        project.slug = uniqueProjectSlug(input.name());
        project.createdAt = Instant.now();
        return saveProject(project, input);
    }

    public ProjectView updateProject(Long id, ProjectInput input) {
        return saveProject(projects.findById(id).orElseThrow(() -> notFound()), input);
    }

    public void deleteProject(Long id) {
        if (!projects.existsById(id)) throw notFound();
        projects.deleteById(id);
    }

    private PostDetail savePost(Post post, PostInput input) {
        post.title = input.title().trim();
        post.summary = input.summary().trim();
        post.body = input.body().trim();
        post.visibility = input.visibility();
        post.updatedAt = Instant.now();
        return ContentMapper.detail(posts.save(post));
    }

    private ProjectView saveProject(Project project, ProjectInput input) {
        String url = input.repositoryUrl() == null ? "" : input.repositoryUrl().trim();
        if (!url.isEmpty() && !url.matches("https://[^\\s]+")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Repository URL must use HTTPS");
        }
        project.name = input.name().trim();
        project.summary = input.summary().trim();
        project.status = input.status();
        project.repositoryUrl = url.isEmpty() ? null : url;
        return ContentMapper.project(projects.save(project));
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
}
