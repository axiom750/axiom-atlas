package dev.axiomatlas.controller;

import dev.axiomatlas.dto.LayoutDto.*;
import dev.axiomatlas.service.LayoutService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/layouts")
public class LayoutController {
    private final LayoutService service;

    public LayoutController(LayoutService service) {
        this.service = service;
    }

    @GetMapping
    List<Map<String,Object>> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    Map<String,Object> read(@PathVariable String id) {
        return service.read(id);
    }

    @PostMapping
    Map<String,Object> create(@Valid @RequestBody LayoutDraft draft) {
        return service.create(draft);
    }

    @PutMapping("/{id}")
    Map<String,Object> update(@PathVariable String id, @Valid @RequestBody LayoutDraft draft) {
        return service.update(id, draft);
    }

    @PostMapping("/{id}/publish")
    Map<String,Object> publish(@PathVariable String id) {
        return service.publish(id);
    }

}
