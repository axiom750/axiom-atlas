package dev.axiomatlas.controller;

import dev.axiomatlas.dto.LibraryDto.*;
import dev.axiomatlas.service.LibraryService;
import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class LibraryController {
    private final LibraryService service;

    public LibraryController(LibraryService service) {
        this.service = service;
    }

    @GetMapping("/learn")
    List<Map<String,Object>> lessons(@RequestParam(defaultValue="") String q) {
        return service.lessons(q);
    }

    @GetMapping("/learn/{id}")
    Map<String,Object> lesson(@PathVariable String id) {
        return service.lesson(id);
    }

    @GetMapping("/library")
    List<Map<String,Object>> list(@RequestParam(defaultValue="") String q) {
        return service.list(q);
    }

    @GetMapping("/library/{id}")
    Map<String,Object> read(@PathVariable String id) {
        return service.read(id);
    }

    @PostMapping("/library")
    Map<String,Object> create(@Valid @RequestBody Draft d) {
        return service.create(d);
    }

    @PutMapping("/library/{id}")
    Map<String,Object> update(@PathVariable String id, @Valid @RequestBody Draft d) {
        return service.update(id, d);
    }

    @PutMapping("/library/{id}/bookmark")
    Map<String,Object> bookmark(@PathVariable String id, @RequestParam boolean enabled) {
        return service.bookmark(id, enabled);
    }

    @DeleteMapping("/library/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable String id) {
        service.delete(id);
    }
}
