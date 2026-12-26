package dev.axiomatlas;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/layouts")
public class LayoutController {
    private static final Set<String> TYPES = Set.of("heading", "text", "code", "callout", "checklist", "divider");
    private final JdbcTemplate db;
    private final ObjectMapper json;

    LayoutController(JdbcTemplate db, ObjectMapper json) {
        this.db = db;
        this.json = json;
    }

    public record Block(String id, String type, String label) {}
    public record LayoutDraft(String name, String section, List<Block> blocks) {}

    @GetMapping
    List<Map<String,Object>> list() {
        return db.queryForList("select id,section,name,draft_json,published_json,updated_at,published_at from page_layouts order by updated_at desc, name");
    }

    @GetMapping("/{id}")
    Map<String,Object> read(@PathVariable String id) {
        return db.queryForList("select id,section,name,draft_json,published_json,updated_at,published_at from page_layouts where id=?", id)
            .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PostMapping
    Map<String,Object> create(@Valid @RequestBody LayoutDraft draft) {
        String encoded = encode(draft);
        String id = UUID.randomUUID().toString();
        db.update("insert into page_layouts(id,section,name,draft_json) values(?,?,?,?)",
            id, draft.section(), draft.name().strip(), encoded);
        return read(id);
    }

    @PutMapping("/{id}")
    Map<String,Object> update(@PathVariable String id, @Valid @RequestBody LayoutDraft draft) {
        Map<String,Object> prior = read(id);
        if (!prior.get("section").equals(draft.section())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Layout section cannot change");
        db.update("update page_layouts set name=?,draft_json=?,updated_at=current_timestamp where id=?",
            draft.name().strip(), encode(draft), id);
        return read(id);
    }

    @PostMapping("/{id}/publish")
    Map<String,Object> publish(@PathVariable String id) {
        read(id);
        db.update("update page_layouts set published_json=draft_json,published_at=current_timestamp,updated_at=current_timestamp where id=?", id);
        return read(id);
    }

    private String encode(LayoutDraft draft) {
        if (draft == null || draft.name() == null || draft.name().isBlank() || draft.name().length() > 120
                || draft.section() == null || !Set.of("directory", "digest", "cheatsheets").contains(draft.section())
                || draft.blocks() == null || draft.blocks().isEmpty() || draft.blocks().size() > 30) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid layout");
        }
        Set<String> ids = new HashSet<>();
        for (Block block : draft.blocks()) {
            if (block == null || block.id() == null || !block.id().matches("[A-Za-z0-9-]{1,64}")
                    || !ids.add(block.id()) || block.type() == null || !TYPES.contains(block.type())
                    || block.label() == null || block.label().isBlank() || block.label().length() > 80) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid layout block");
            }
        }
        try { return json.writeValueAsString(draft.blocks()); }
        catch (JacksonException e) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid layout", e); }
    }
}
