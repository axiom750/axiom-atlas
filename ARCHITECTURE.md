# AxiomAtlas access model

Spring MVC controllers validate requests and delegate to transactional services. Repositories use Spring Data JPA for posts and projects and JDBC for the library and layouts. Mappers prepare read responses.

The public reader loads only the published lesson feed, even with an active owner session. The workspace loads separately at /admin. Spring Security enforces access to private data. Directory tags reserve atlas:overview and atlas:examples for documentation placement. The latest published entry in each role supplies the corresponding topic tab. The frontend groups topics without regard to case.

## Documentation revisions

Flyway V6 adds two nullable TEXT columns on library. design_json stores the ordered sections and positioned annotations. The original Markdown body or layout snapshot remains available to older clients. A new private document stores its first design on an unpublished row. On subsequent saves, stageOnly writes the revision to design_draft without changing live data or its ordering. Public detail queries select design_json explicitly and exclude design_draft. Publishing writes the page and its design and clears the staged revision in the same transaction. Legacy updates omit designJson and preserve the design.

Flyway V7 adds `library.revision` with an initial value of zero. The service claims the next revision within the update transaction. A stale supplied revision returns HTTP 409. Older requests omitting the revision still increment it but bypass the comparison. Avoid simultaneous edits with legacy clients.

## Theme and delivery

`frontend/public/theme.js` runs in the document head before the application renders. It reads `atlas.color-mode`, falling back to the previous `theme` key and then System. The root class controls the palette. OS changes update System mode and storage events synchronize tabs. The React controls subscribe to that state. Browser storage is optional. Page sections and layout settings are stored separately from the viewer's theme.

The Gradle `bundleFrontend` property includes Vite output in the executable JAR. Spring forwards the workspace routes to the SPA shell. Access to the shell does not grant access to private API responses.

## Markdown and layout pages

Select **Markdown page** when creating an entry. The editor sends raw Markdown in `body`. The existing TEXT column holds the source without a schema change. A stored `layout_json` snapshot identifies a layout page. Detail responses include `content_type` as `MARKDOWN` or `LAYOUT`.

Markdown details and the admin-only `POST /api/library/preview` endpoint share a CommonMark renderer with table support and a jsoup allowlist. Only `rendered_html` is suitable for HTML insertion. Layouts continue to render from their saved blocks and escaped values.

## Diary and image storage

The frontend maps Notes to private Digest records with a reserved leading tag of the form `atlas:diary:YYYY-MM-DD:number`. A trailing `atlas-stickies` Markdown comment stores sticky text, IDs and colors. The next page number uses the largest visible saved number plus one. It is a display label, not a unique identifier. Concurrent writers can choose the same number.

The reader and preview use Marked and DOMPurify with an explicit allowlist. Embedded raster images use data URLs in Markdown. Image layout blocks are text blocks with an `image-` ID prefix. Session cookies and CSRF handling remain centralized in the frontend API client.

The Notes editor uses a Tiptap image node view. Its optional Markdown title starts with `atlas-photo:x,y,width` for a floating image. The first number is the horizontal fraction of available space in ten-thousandths. The other two values are the vertical offset and width in CSS pixels. Height follows the original aspect ratio. Any prior title follows the placement prefix and is restored on return to inline text. Drag previews are local. Releasing the pointer commits one editor transaction that enters the ordinary diary autosave queue.

## Access

GET /api/learn and /api/learn/{id} query only published Directory entries. Visitor responses exclude personal bookmarks. /api/library requires the admin session for both reading and writing. All mutations require CSRF. Digest and Cheatsheets remain private at API and database level. V4 publishes only unchanged starter lessons and keeps existing personal content private. The local profile uses loopback and file-backed H2. See README.md for startup instructions.
