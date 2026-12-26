package dev.axiomatlas.repository;

import dev.axiomatlas.dto.LayoutDto.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class LayoutRepository {
    private final JdbcTemplate db;

    public LayoutRepository(JdbcTemplate db) {
        this.db = db;
    }

    public Optional<Map<String,Object>> read(String id) {
        return db.queryForList("select id,section,name,draft_json,published_json,updated_at,published_at from page_layouts where id=?", id)
            .stream().findFirst();
    }

    public List<Map<String,Object>> list() {
        return db.queryForList("select id,section,name,draft_json,published_json,updated_at,published_at from page_layouts order by updated_at desc, name");
    }

    public void insert(String id, LayoutDraft draft, String encoded) {
        db.update("insert into page_layouts(id,section,name,draft_json) values(?,?,?,?)",
            id, draft.section(), draft.name().strip(), encoded);
    }

    public void update(String id, LayoutDraft draft, String encoded) {
        db.update("update page_layouts set name=?,draft_json=?,updated_at=current_timestamp where id=?",
            draft.name().strip(), encoded, id);
    }

    public void publish(String id) {
        db.update("update page_layouts set published_json=draft_json,published_at=current_timestamp,updated_at=current_timestamp where id=?", id);
    }
}
