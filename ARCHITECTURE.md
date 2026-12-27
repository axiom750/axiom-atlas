# AxiomAtlas access model

Spring MVC controllers validate requests and delegate to transactional services. Repositories use Spring Data JPA for posts and projects and JDBC for the library and layouts. Mappers prepare read responses.

The public reader loads only the published lesson feed, even with an active owner session. The workspace loads separately at /admin. Spring Security enforces access to private data. Directory tags reserve atlas:overview and atlas:examples for documentation placement. The latest published entry in each role supplies the corresponding topic tab. The frontend groups topics without regard to case.

## Documentation revisions

Flyway V6 adds two nullable TEXT columns on library. design_json stores the ordered sections and positioned annotations. The original Markdown body or layout snapshot remains available to older clients. A new private document stores its first design on an unpublished row. On subsequent saves, stageOnly writes the revision to design_draft without changing live data or its ordering. Public detail queries select design_json explicitly and exclude design_draft. Publishing writes the page and its design and clears the staged revision in the same transaction. Legacy updates omit designJson and preserve the design. Publishing a staged revision replaces intervening edits, so use a single editor at a time.

## Markdown and layout pages

Select **Markdown page** when creating an entry. The editor sends raw Markdown in `body`. The existing TEXT column holds the source without a schema change. A stored `layout_json` snapshot identifies a layout page. Detail responses include `content_type` as `MARKDOWN` or `LAYOUT`.

Markdown details and the admin-only `POST /api/library/preview` endpoint share a CommonMark renderer with table support and a jsoup allowlist. Only `rendered_html` is suitable for HTML insertion. Layouts continue to render from their saved blocks and escaped values.

## Diary and image storage

The frontend maps Notes to private Digest records with a reserved leading tag of the form `atlas:diary:YYYY-MM-DD:number`. A trailing `atlas-stickies` Markdown comment stores sticky text, IDs and colors. The next page number uses the largest visible saved number plus one. It is a display label, not a unique identifier. Concurrent writers can choose the same number.

The reader and preview use Marked and DOMPurify with an explicit allowlist. Embedded raster images use data URLs in Markdown. Image layout blocks are text blocks with an `image-` ID prefix. Session cookies and CSRF handling remain centralized in the frontend API client.

## Access

GET /api/learn and /api/learn/{id} query only published Directory entries. Visitor responses exclude personal bookmarks. /api/library requires the admin session for both reading and writing. All mutations require CSRF. Digest and Cheatsheets remain private at API and database level. V4 publishes only unchanged starter lessons and keeps existing personal content private. The local profile uses loopback and file-backed H2. See README.md for startup instructions.
