package dev.axiomatlas.controller;

import org.springframework.dao.DataAccessException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {
    private final JdbcTemplate database;

    public HealthController(JdbcTemplate database) {
        this.database = database;
    }

    @GetMapping("/api/health")
    public ResponseEntity<Void> readiness() {
        try {
            database.queryForObject("select 1", Integer.class);
            return ResponseEntity.noContent().build();
        } catch (DataAccessException exception) {
            return ResponseEntity.status(503).build();
        }
    }
}
