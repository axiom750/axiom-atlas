# AxiomAtlas access model

Spring MVC controllers validate requests and delegate to transactional services. Repositories use Spring Data JPA for posts and projects and JDBC for the library and layouts. Mappers prepare read responses.

## Markdown and layout pages

Select **Markdown page** when creating an entry. The editor sends raw Markdown in `body`. The existing TEXT column holds the source without a schema change. A stored `layout_json` snapshot identifies a layout page. Detail responses include `content_type` as `MARKDOWN` or `LAYOUT`.

Markdown details and the admin-only `POST /api/library/preview` endpoint share a CommonMark renderer with table support and a jsoup allowlist. Only `rendered_html` is suitable for HTML insertion. Layouts continue to render from their saved blocks and escaped values.

## Access

GET /api/learn and /api/learn/{id} query only published Directory entries. Visitor responses exclude personal bookmarks. /api/library requires the admin session for both reading and writing. All mutations require CSRF. Digest and Cheatsheets remain private at API and database level. V4 publishes only unchanged starter lessons and keeps existing personal content private. The local profile uses loopback and file-backed H2. See README.md for startup instructions.
