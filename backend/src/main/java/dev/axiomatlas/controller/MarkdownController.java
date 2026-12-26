package dev.axiomatlas.controller;

import dev.axiomatlas.util.MarkdownRenderer;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
public class MarkdownController {
    private final MarkdownRenderer renderer;

    public MarkdownController(MarkdownRenderer renderer) {
        this.renderer = renderer;
    }

    public record Preview(@NotNull @Size(max = 200000) String body) {}

    @PostMapping("/api/library/preview")
    Map<String,String> preview(@Valid @RequestBody Preview input) {
        return Map.of("rendered_html", renderer.render(input.body()));
    }
}
