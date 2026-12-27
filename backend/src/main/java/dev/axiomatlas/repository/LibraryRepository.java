package dev.axiomatlas.repository;

import dev.axiomatlas.dto.LibraryDto.*;
import dev.axiomatlas.dto.PageContent;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class LibraryRepository {
    private final JdbcTemplate db;

    public LibraryRepository(JdbcTemplate db) {
        this.db = db;
    }

    public Optional<Map<String,Object>> read(String id) {
        return db.queryForList("select library.*,page_layouts.name as layout_name from library left join page_layouts on library.layout_id=page_layouts.id where library.id=?",id).stream().findFirst();
    }

    public Optional<Map<String,Object>> lesson(String id) {
        return db.queryForList("select library.id,library.section,library.topic,library.title,library.tags,library.body,library.layout_json,library.content_json,library.design_json,page_layouts.name as layout_name,library.updated_at,library.published from library left join page_layouts on library.layout_id=page_layouts.id where library.id=? and library.section='directory' and library.published=true",id)
            .stream().findFirst();
    }

    public Optional<String> publishedLayout(Draft d) {
        return db.queryForList("select published_json from page_layouts where id=? and section=? and published_json is not null", d.layoutId(), d.section())
            .stream().findFirst().map(row -> (String)row.get("published_json"));
    }

    public List<Map<String,Object>> search(String q, boolean visitor) {
        String sql = "select id,section,topic,title,tags,updated_at,published"
            + (visitor ? " from library where section='directory' and published=true" : ",bookmarked,revision,(design_draft is not null) as has_draft from library where 1=1");
        List<Object> args = new ArrayList<>();
        for (String term : q.strip().split("\\s+")) {
            if (term.isBlank()) continue;
            String text = "title || ' ' || topic || ' ' || tags || ' ' || body || ' ' || coalesce(design_json,'')";
            if (!visitor) text += " || ' ' || coalesce(design_draft,'')";
            sql += " and position(lower(?) in lower(" + text + ")) > 0";
            args.add(term);
        }
        return db.queryForList(sql+" order by updated_at desc, title", args.toArray());
    }

    public void insert(String id, Draft d, PageContent page, String layout, boolean published) {
        db.update("insert into library(id,section,topic,title,body,tags,published,layout_id,layout_json,content_json) values(?,?,?,?,?,?,?,?,?,?)",
            id,d.section(),d.topic().strip(),d.title().strip(),page.body(),Objects.toString(d.tags(),""),published,d.layoutId(),layout,page.json());
    }

    public boolean claimRevision(String id, Long revision) {
        if (revision == null)
            return db.update("update library set revision=revision+1 where id=?", id) == 1;
        return db.update("update library set revision=revision+1 where id=? and revision=?", id, revision) == 1;
    }

    public void update(String id, Draft d, PageContent page, boolean published) {
        db.update("update library set topic=?,title=?,body=?,tags=?,published=?,content_json=?,updated_at=current_timestamp where id=? and section=?",
            d.topic().strip(),d.title().strip(),page.body(),Objects.toString(d.tags(),""),published,page.json(),id,d.section());
    }

    public void stage(String id, String draft) {
        db.update("update library set design_draft=? where id=? and section='directory'",draft,id);
    }

    public void design(String id, String design) {
        db.update("update library set design_json=?, design_draft=null where id=? and section='directory'",design,id);
    }

    public void bookmark(String id, boolean enabled) {
        db.update("update library set bookmarked=? where id=?",enabled,id);
    }

    public void delete(String id) {
        db.update("delete from library where id=?",id);
    }
}
