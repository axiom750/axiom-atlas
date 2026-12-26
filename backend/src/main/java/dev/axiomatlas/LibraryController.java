package dev.axiomatlas;

import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class LibraryController {
    private final JdbcTemplate db;
    private final ObjectMapper json;
    LibraryController(JdbcTemplate db, ObjectMapper json) { this.db = db; this.json = json; }

    public record Draft(
        @NotBlank @Pattern(regexp="directory|digest|cheatsheets") String section,
        @NotBlank @Size(max=80) String topic,
        @NotBlank @Size(max=180) String title,
        @Size(max=200000) String body,
        @Size(max=300) String tags, Boolean published,
        String layoutId, Map<String,String> content) {
        boolean visible(boolean fallback) {
            return section.equals("directory") && (published == null ? fallback : published);
        }
    }

    @GetMapping("/learn")
    List<Map<String,Object>> lessons(@RequestParam(defaultValue="") String q) {
        return search(q,true);
    }

    @GetMapping("/learn/{id}")
    Map<String,Object> lesson(@PathVariable String id) {
        return db.queryForList("select library.id,library.section,library.topic,library.title,library.tags,library.body,library.layout_json,library.content_json,page_layouts.name as layout_name,library.updated_at,library.published from library left join page_layouts on library.layout_id=page_layouts.id where library.id=? and library.section='directory' and library.published=true",id)
            .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @GetMapping("/library")
    List<Map<String,Object>> list(@RequestParam(defaultValue="") String q) {
        return search(q,false);
    }

    private List<Map<String,Object>> search(String q, boolean visitor) {
        String sql = "select id,section,topic,title,tags,updated_at,published"
            + (visitor ? " from library where section='directory' and published=true" : ",bookmarked from library where 1=1");
        List<Object> args = new ArrayList<>();
        if (q.length()>250) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        for (String term : q.strip().split("\\s+")) {
            if (term.isBlank()) continue;
            sql += " and position(lower(?) in lower(title || ' ' || topic || ' ' || tags || ' ' || body)) > 0";
            args.add(term);
        }
        return db.queryForList(sql+" order by updated_at desc, title", args.toArray());
    }

    @GetMapping("/library/{id}")
    Map<String,Object> read(@PathVariable String id) {
        return db.queryForList("select library.*,page_layouts.name as layout_name from library left join page_layouts on library.layout_id=page_layouts.id where library.id=?",id).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PostMapping("/library")
    Map<String,Object> create(@Valid @RequestBody Draft d) {
        String id=UUID.randomUUID().toString();
        String layout = publishedLayout(d);
        PageContent page = pageContent(d, layout);
        db.update("insert into library(id,section,topic,title,body,tags,published,layout_id,layout_json,content_json) values(?,?,?,?,?,?,?,?,?,?)",
            id,d.section(),d.topic().strip(),d.title().strip(),page.body(),Objects.toString(d.tags(),""),d.visible(true),d.layoutId(),layout,page.json());
        return read(id);
    }

    @PutMapping("/library/{id}")
    Map<String,Object> update(@PathVariable String id, @Valid @RequestBody Draft d) {
        Map<String,Object> priorEntry=read(id);
        boolean prior=Boolean.TRUE.equals(priorEntry.get("published"));
        if (!Objects.equals(priorEntry.get("layout_id"),d.layoutId()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page layout cannot change");
        PageContent page=pageContent(d,(String)priorEntry.get("layout_json"));
        db.update("update library set topic=?,title=?,body=?,tags=?,published=?,content_json=?,updated_at=current_timestamp where id=? and section=?",
            d.topic().strip(),d.title().strip(),page.body(),Objects.toString(d.tags(),""),d.visible(prior),page.json(),id,d.section());
        return read(id);
    }

    private String publishedLayout(Draft d) {
        if (d.layoutId() == null) return null;
        return db.queryForList("select published_json from page_layouts where id=? and section=? and published_json is not null", d.layoutId(), d.section())
            .stream().findFirst().map(row -> (String)row.get("published_json"))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a published layout"));
    }

    private record PageContent(String body, String json) {}

    private PageContent pageContent(Draft d, String layout) {
        if (layout == null) {
            if (d.layoutId() != null || d.content() != null || d.body() == null || d.body().isBlank())
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page body is required");
            return new PageContent(d.body(), null);
        }
        if (d.content() == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page content is required");
        try {
            List<LayoutController.Block> blocks=json.readValue(layout, new TypeReference<List<LayoutController.Block>>() {});
            Set<String> allowed=new HashSet<>();
            for (var block : blocks) if (!block.type().equals("divider")) allowed.add(block.id());
            if (!allowed.containsAll(d.content().keySet())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown page block");
            int size=0;
            List<String> parts=new ArrayList<>();
            for (var block : blocks) {
                if (block.type().equals("divider")) continue;
                String value=Objects.toString(d.content().get(block.id()), "");
                size+=value.length();
                if (size>200000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page is too long");
                if (!value.isBlank()) parts.add(block.label()+"\n"+value);
            }
            return new PageContent(String.join("\n\n",parts),json.writeValueAsString(d.content()));
        } catch (JacksonException e) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid page content", e); }
    }

    @PutMapping("/library/{id}/bookmark")
    Map<String,Object> bookmark(@PathVariable String id, @RequestParam boolean enabled) {
        db.update("update library set bookmarked=? where id=?",enabled,id);
        return read(id);
    }

    @DeleteMapping("/library/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable String id) {
        db.update("delete from library where id=?",id);
    }
}
