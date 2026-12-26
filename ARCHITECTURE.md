# Architecture

One Spring Boot application serves HTML and owns the PostgreSQL schema. Thymeleaf renders public and owner pages. Spring Security protects `/admin/**` with a form login and CSRF protection. Flyway manages database changes; Hibernate validates the schema at startup.

Posts have a stable slug and explicit `PUBLIC` or `PRIVATE` visibility. Public queries filter on `PUBLIC` in the database. The owner dashboard can see both. Project entries track planned, in progress, and completed work. The data model is intentionally small so future career sections can be added through new migrations.

## Next steps

1. Add automated integration tests for public/private access and owner operations.
2. Add pagination and search when the content library grows.
3. Add rich writing support (Markdown with safe rendering) and image uploads.
4. Add deployment configuration, monitoring, and a backup/restore procedure.
