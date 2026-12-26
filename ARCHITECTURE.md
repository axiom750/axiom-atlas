# Architecture

One repository contains two separately run applications. The frontend uses browser-native HTML, CSS, and JavaScript. The backend is a Spring Boot JSON API. A same-origin `/api` proxy connects them locally and in production, avoiding cross-origin credentials and keeping the frontend deployment independent.

Spring Security uses a session cookie, form login, and CSRF protection for owner actions. The frontend obtains a CSRF token before each write. No password or token is stored in browser storage. `/api/admin/**` requires authentication. Public post queries filter on `PUBLIC` at the database query level. Flyway owns the database schema and Hibernate validates it at startup.

## Next steps

1. Add API integration tests for public/private access and owner operations.
2. Add pagination and search as content grows.
3. Add safe Markdown rendering and media uploads.
4. Add deployment configuration, monitoring, and a database backup/restore procedure.
