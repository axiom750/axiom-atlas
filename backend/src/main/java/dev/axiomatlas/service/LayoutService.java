package dev.axiomatlas.service;

import dev.axiomatlas.dto.LayoutDto.*;
import dev.axiomatlas.repository.LayoutRepository;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class LayoutService {
    private static final Set<String> TYPES = Set.of("heading", "text", "code", "callout", "checklist", "divider");
    private final LayoutRepository repository;
    private final ObjectMapper json;

    public LayoutService(LayoutRepository repository, ObjectMapper json) {
        this.repository = repository;
        this.json = json;
    }

    public List<Map<String,Object>> list() {
        return repository.list();
    }

    public Map<String,Object> read(String id) {
        return repository.read(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    public Map<String,Object> create(LayoutDraft draft) {
        String encoded = encode(draft);
        String id = UUID.randomUUID().toString();
        repository.insert(id, draft, encoded);
        return read(id);
    }

    public Map<String,Object> update(String id, LayoutDraft draft) {
        Map<String,Object> prior = read(id);
        if (!prior.get("section").equals(draft.section())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Layout section cannot change");
        repository.update(id, draft, encode(draft));
        return read(id);
    }

    public Map<String,Object> publish(String id) {
        read(id);
        repository.publish(id);
        return read(id);
    }

    private String encode(LayoutDraft draft) {
        if (draft == null || draft.name() == null || draft.name().isBlank() || draft.name().length() > 120
                || draft.section() == null || !Set.of("directory", "digest", "cheatsheets").contains(draft.section())
                || draft.blocks() == null || draft.blocks().isEmpty() || draft.blocks().size() > 30) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid layout");
        }
        Set<String> ids = new HashSet<>();
        long total = 0;
        for (Block block : draft.blocks()) {
            if (block != null && block.settings() != null && block.settings().initial() != null)
                total += block.settings().initial().length();
            if (total > 200000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Defaults too long");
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
