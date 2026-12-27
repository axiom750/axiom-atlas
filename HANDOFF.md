# AxiomAtlas handoff

## Public documentation reader

- The public homepage groups technologies by workflow and links directly into the study-log learning path. Topic pages retain their Overview, Course, Guides and Examples URLs. Reference links point to the official documentation for each technology.
- The desktop reader shows topic and course navigation beside the article and an outline to its right. On phones, the topic rail collapses and lessons remain accessible in the article. Heading links, course search and focus mode work inside the reader.
- Internal links update the URL in place. The reader keeps recently fetched guide details in a bounded in-memory cache and keeps the current guide visible during a pending request. A failed link can be retried without a full-page reload. Course URLs still open without API traffic.
- The production frontend build and Chrome workflow passed. Checks covered lesson search, heading links, switching lessons within the same document, mobile topic navigation, private access and publishing. Desktop and mobile screenshots are in `frontend/test-results`.

## Diary save cadence and public courses

- The diary combines edits after five seconds of inactivity and starts automatic writes at least 20 seconds apart per open note. Continuous typing schedules an attempt after one minute. Explicit saves and in-app navigation can flush immediately. Failed saves offer a manual retry. Closing a tab with unsaved edits requests a browser warning.
- Sticky moves and resizes preview locally once per frame and commit on release. The editor recalculates wrapping when sticky geometry changes. Editing a sticky's text leaves the wrapping geometry alone.
- The public reader links to 36 original lessons across Java, Git, Maven, Gradle, Spring, Spring Boot, Docker, GitHub and GitLab. Markdown lives in `frontend/src/lessons` with links to official references. A course URL loads the lesson bundle without fetching the public feed. Existing public guides and custom overviews still come from the API.
- The production frontend build and Chrome workflow passed. The workflow checks delayed and manual saves, sticky positioning, course navigation and all nine opening and final lessons with the public API blocked. An additional 390-pixel viewport check confirmed the course renders without horizontal overflow and does not send an API request. The Java starter and collections examples produced their expected output with the local JDK.

## Render deployment and loader

- The root Dockerfile builds and bundles the frontend with Spring Boot. The production profile reads Render's `PORT`, falling back to 8081. The Docker build context includes source and build files only.
- The local Docker build and smoke test passed. An isolated PostgreSQL 17 container recorded all seven Flyway migrations on startup. The app listened on the supplied port, served the three UI routes and theme asset, and returned 401 for the private library without a session.
- The Chrome workflow passed with a deliberately delayed sign-in request. The 28-pixel loading ring appeared centered on desktop and mobile and remained static with reduced motion enabled.
- See [Render deployment](README.md#deploy-on-render) and [separate Vercel and Render deployments](README.md#separate-vercel-frontend-and-render-api). The split deployment uses the API-only Dockerfile in `backend`, the `/api/health` readiness check and a dashboard rewrite pointing at the actual Render service URL.
- The API-only Docker image built locally. With isolated PostgreSQL, the public feed returned 200, readiness returned 204, the private library returned 401 anonymously and the frontend asset returned 404. All seven migrations ran. Backend tests and the Chrome workflow through separate HTTP listeners passed.

## Latest changes

- **Notes images** can be dragged by their surface and resized from any corner with the aspect ratio preserved. The controls support arrow keys and Shift for precise placement. Use Return image to text to put a photo back inline. Existing inline images keep their placement until moved. `NoteImage.tsx` writes position and width to the Markdown image title during an editor transaction. This requires no new table or migration. The embedded image and its placement still count toward the page limit.
- **Workspace sidebar** uses a 264-pixel desktop default when no custom width is stored. Shorter rows, a smaller footer and the globe shortcut beside Design docs give more height to the page tree. The right edge still resizes the sidebar.
- **Page navigation** keeps the current page visible while fetching the next one. The workspace and public reader cancel superseded requests. Public reader links and designer tabs use browser history in place. Designer switches continue to save private drafts before leaving. The Markdown reader fills in content before paint. Moving between the public site, workspace and designer still opens the respective application entry point.
- **Regression checks** passed in Chrome for pointer movement, proportional resizing, arrow-key movement, saved geometry after reload, inline conversion, a 390-pixel viewport, navigation with a delayed response, public navigation without a reload, and designer tab history with private drafts. See `frontend/tests/workflow.mjs`. Screenshots include `frontend/test-results/diary-photo.png` and `frontend/test-results/sidebar.png`.

## What changed

- The public reader, Study desk and designer use a shared Light, Dark and System switch. The appearance drawer and per-theme settings are gone. Sun and moon set a fixed palette. The monitor follows the device. Selection is local to the browser. See `frontend/public/theme.js`, `Theme.tsx`, `theme.css` and the reader and workspace styles.
- `Docs.tsx`, `ReaderTools.tsx` and `Reading.tsx` add reading progress, outline navigation, heading links and image viewing. `App.tsx` and `Search.tsx` cover the Study desk, resizable sidebar, pinned topics and search. The workspace remains separate from the public reader.
- `Diary.tsx`, `Notebook.tsx`, `Rich.tsx`, `Images.tsx` and `Writer.tsx` improve date navigation, sticky handling, slash commands and image insertion. Notes autosaves. The original Directory, Digest and Cheatsheets editor still requires an explicit save.
- `Designer.tsx`, `Canvas.tsx`, `SectionStyle.tsx` and `Studio.tsx` support section duplication and styling, additional column widths and preview sizes. The designer autosaves private drafts once title and topic are filled in. Use Visitor preview and then Publish. Saving a public lesson in the original Directory editor still changes the live version immediately.
- The library DTO, repository and service support optimistic locking via Flyway V7. Stale versioned updates return 409. Legacy writes without a revision are still accepted. Optional template settings use existing JSON storage. The service also validates design payloads.
- Gradle can bundle the frontend. The frontend controller and security configuration serve the shell and its assets. The prod profile configures secure cookies, session timeout and compression. The CI workflow builds the release and includes a PostgreSQL smoke test.

## Checks completed locally

| Check | Observation |
| --- | --- |
| Spring Boot | All 8 tests passed across API security, Markdown and layout workflow suites. |
| Build | TypeScript, Vite and the bundled Spring Boot JAR built successfully. |
| Chrome workflow | Passed sign-in, public isolation, theme switching, OS changes, reload and cross-tab synchronization, draft isolation, preview, publishing, dragging, diary autosave, sticky resizing, image persistence and layout reuse. No unexpected errors in the workflow. |
| Responsive checks | Homepage overflow checked at 1920, 1440, 1366, 1024, 768, 390 and 360 CSS pixels. These are viewport simulations. |
| Packaged release | An isolated PostgreSQL instance applied all seven migrations. The prod JAR returned 200 for the three UI entry routes, public feed, JavaScript bundle and theme script. Anonymous library access returned 401. The test cluster was stopped and removed. |
| Local startup | Restarted the H2 backend. Public feed returned 200 directly on 8081 and through 5173. Theme and admin routes loaded through Vite. Anonymous library request returned 401. |

Screenshots are local test artifacts under `frontend/test-results`. Compare `baseline/docs.png` with `docs.png`, `docs-dark.png` and `mobile.png`. See also `study-desk.png`, `design.png`, `diary.png` and `studio.png`. Running the browser tests can overwrite screenshots.

The latest local headless Chrome run against Vite recorded first contentful paint at 892 ms, layout shift of approximately 0.00062 before viewport resizing and a median of 3 ms from input to the second animation frame in a small sample. This timing does not measure field INP. Total uncompressed JavaScript across all compiled chunks went from 1,595,107 to 1,631,337 bytes (+2.3%). The initial page loads a subset of these chunks.

## Remaining work

- No commit, push, deployment or Supabase transfer was performed. Local data remains in file-backed H2. Follow the [release instructions](README.md#packaged-release) for packaging. Verify the hosted HTTPS origin, secure sign-in, proxy limits, backups and restore procedure before going live.
- Check real mobile devices, other browser engines, accessibility with assistive technology and field performance. The local Chrome measurements are not a production performance guarantee.
- Nested groups, freely resizable column dividers, full image cropping and separate attachment storage remain open. Embedded images still count toward page limits. Conflict resolution is manual.
