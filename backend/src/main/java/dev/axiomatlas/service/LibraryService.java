package dev.axiomatlas.service;

import dev.axiomatlas.dto.LibraryDto.Draft;
import dev.axiomatlas.mapper.LibraryMapper;
import dev.axiomatlas.dto.LayoutDto.Block;
import tools.jackson.core.type.TypeReference;
import dev.axiomatlas.dto.PageContent;
import dev.axiomatlas.repository.LibraryRepository;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class LibraryService {
    private final LibraryRepository repository;
    private final ObjectMapper json;
    private final LibraryMapper mapper;

    public LibraryService(LibraryRepository repository, ObjectMapper json, LibraryMapper mapper) {
        this.repository = repository;
        this.json = json;
        this.mapper = mapper;
    }

    public List<Map<String,Object>> lessons(String q) {
        return search(q,true);
    }

    public Map<String,Object> lesson(String id) {
        return repository.lesson(id).map(mapper::detail)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    public List<Map<String,Object>> list(String q) {
        return search(q,false);
    }

    public Map<String,Object> read(String id) {
        return repository.read(id).map(mapper::detail)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    public Map<String,Object> create(Draft d) {
        validateDesign(d);
        String id=UUID.randomUUID().toString();
        String layout = publishedLayout(d);
        PageContent page = pageContent(d, layout);
        repository.insert(id, d, page, layout, !Boolean.TRUE.equals(d.stageOnly()) && visible(d, true));
        if (d.designJson()!=null) repository.design(id,d.designJson());
        return read(id);
    }

    public Map<String,Object> update(String id, Draft d) {
        validateDesign(d);
        Map<String,Object> priorEntry=repository.read(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        boolean prior=Boolean.TRUE.equals(priorEntry.get("published"));
        if (!Objects.equals(priorEntry.get("layout_id"),d.layoutId()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page layout cannot change");
        PageContent page=pageContent(d,(String)priorEntry.get("layout_json"));
        if (!d.section().equals(priorEntry.get("section")))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if (!repository.claimRevision(id, d.revision()))
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        if (Boolean.TRUE.equals(d.stageOnly())) {
            if (!"directory".equals(d.section()) || d.designJson()==null)
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            repository.stage(id,json.writeValueAsString(d));
        } else {
            repository.update(id, d, page, visible(d, prior));
            if (d.designJson()!=null) repository.design(id,d.designJson());
        }
        return read(id);
    }

    public Map<String,Object> bookmark(String id, boolean enabled) {
        repository.bookmark(id, enabled);
        return read(id);
    }

    public void delete(String id) {
        repository.delete(id);
    }

    private List<Map<String,Object>> search(String q, boolean visitor) {
        if (q.length()>250) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return repository.search(q, visitor);
    }

    private void validateDesign(Draft draft) {
        if (draft.designJson() == null && !Boolean.TRUE.equals(draft.stageOnly())) return;
        if (!"directory".equals(draft.section()) || draft.designJson() == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        try {
            Map<String, Object> design = json.readValue(draft.designJson(), new TypeReference<>() {});
            if (design == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            if (design.isEmpty()) return; // Existing empty design uses the Markdown fallback.
            if (!(design.get("parts") instanceof List<?> parts) || !(design.get("notes") instanceof List<?> notes))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            Set<String> ids = new HashSet<>();
            for (Object raw : parts) {
                if (!(raw instanceof Map<?,?> part) || !(part.get("id") instanceof String id)
                        || id.isBlank() || !ids.add(id) || !(part.get("kind") instanceof String kind)
                        || !(part.get("value") instanceof String value))
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                if (Boolean.TRUE.equals(draft.published()) && !Boolean.TRUE.equals(draft.stageOnly())
                        && ("link".equals(kind) || "video".equals(kind))) {
                    java.net.URI uri = java.net.URI.create(value.strip());
                    if (uri.getHost() == null || !("https".equalsIgnoreCase(uri.getScheme())
                            || "http".equalsIgnoreCase(uri.getScheme())))
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
                }
            }
            ids.clear();
            for (Object raw : notes) {
                if (!(raw instanceof Map<?,?> note) || !(note.get("id") instanceof String id)
                        || id.isBlank() || !ids.add(id) || !(note.get("text") instanceof String)
                        || !(note.get("color") instanceof String color)
                        || !Set.of("lemon","mint","rose","sky").contains(color))
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            }
        } catch (JacksonException | IllegalArgumentException invalid) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid document design");
        }
    }

    private boolean visible(Draft draft, boolean fallback) {
        return draft.section().equals("directory") && (draft.published() == null ? fallback : draft.published());
    }

    private String publishedLayout(Draft d) {
        if (d.layoutId() == null) return null;
        return repository.publishedLayout(d)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a published layout"));
    }

    private PageContent pageContent(Draft d, String layout) {
        if (layout == null) {
            if (d.layoutId() != null || d.content() != null || d.body() == null || d.body().isBlank())
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page body is required");
            return new PageContent(d.body(), null);
        }
        if (d.content() == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page content is required");
        try {
            List<Block> blocks=json.readValue(layout, new TypeReference<List<Block>>() {});
            Set<String> allowed=new HashSet<>();
            for (var block : blocks) if (!block.type().equals("divider")) allowed.add(block.id());
            if (!allowed.containsAll(d.content().keySet())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown page block");
            int size=0;
            List<String> parts=new ArrayList<>();
            for (var block : blocks) {
                if (block.type().equals("divider")) continue;
                String value=Objects.toString(d.content().get(block.id()), "");
                if (block.settings() != null && Boolean.TRUE.equals(block.settings().required()) && value.isBlank())
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Required block is empty");
                size+=value.length();
                if (size>200000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page is too long");
                if (!value.isBlank()) parts.add(block.label()+"\n"+value);
            }
            return new PageContent(String.join("\n\n",parts),json.writeValueAsString(d.content()));
        } catch (JacksonException e) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid page content", e); }
    }
}
