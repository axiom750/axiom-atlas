package dev.axiomatlas.controller;

import dev.axiomatlas.dto.ContentDto.*;
import dev.axiomatlas.service.ContentService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminApiController {
    private final ContentService service;

    public AdminApiController(ContentService service) {
        this.service = service;
    }

    @GetMapping("/posts")
    List<PostDetail> allPosts() {
        return service.allPosts();
    }

    @PostMapping("/posts")
    PostDetail createPost(@Valid @RequestBody PostInput input) {
        return service.createPost(input);
    }

    @PutMapping("/posts/{id}")
    PostDetail updatePost(@PathVariable Long id, @Valid @RequestBody PostInput input) {
        return service.updatePost(id, input);
    }

    @ResponseStatus(HttpStatus.NO_CONTENT)
    @DeleteMapping("/posts/{id}")
    void deletePost(@PathVariable Long id) {
        service.deletePost(id);
    }

    @GetMapping("/projects")
    List<ProjectView> projects() {
        return service.projects();
    }

    @PostMapping("/projects")
    ProjectView createProject(@Valid @RequestBody ProjectInput input) {
        return service.createProject(input);
    }

    @PutMapping("/projects/{id}")
    ProjectView updateProject(@PathVariable Long id, @Valid @RequestBody ProjectInput input) {
        return service.updateProject(id, input);
    }

    @ResponseStatus(HttpStatus.NO_CONTENT)
    @DeleteMapping("/projects/{id}")
    void deleteProject(@PathVariable Long id) {
        service.deleteProject(id);
    }

}
