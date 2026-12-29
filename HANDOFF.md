# AxiomAtlas handoff

## Performance pass

Measured against the working tree at `1814db9`, including the existing local edits. These are local lab results. No production traffic, database changes, deployment, commit or push was involved.

### What changed

- `Search.tsx` and `App.tsx` show title and tag matches immediately, issue one debounced query for body matches and load three previews. Open individual previews or the next five on demand. A broad search no longer downloads every matching note and embedded photo. Ctrl+K shows titles and topics. Full snippets and code are available in the digest previews.
- `Canvas.tsx`, `Diary.tsx`, `Designer.tsx`, `main.tsx`, the package manifests and associated styles use individual Lucide SVGs in place of a 5,440,128-byte font. `Reading.tsx` defers Markdown image decoding. Inline image bytes still travel inside the document.
- `Notebook.tsx`, `Rich.tsx` and `Writer.tsx` read Markdown when saving or changing modes for ordinary documents. Layout fields and designer blocks still update live. The diary waits five idle seconds, spaces automatic writes by at least 20 seconds and schedules a save around one minute into continuous editing. Manual save and guarded navigation flush immediately. A failed save needs an explicit retry. Designer drafts retain their 800 ms delay.
- `NoteImage.tsx`, `Diary.tsx` and `DiaryTextFlow.ts` batch previews, reuse gesture bounds and reserve wrapping space before the editor mounts. Notes use the diary width during loading. The reader reserves space above the footer to prevent a layout jump.
- `api.ts`, `Docs.tsx`, `Designer.tsx`, `App.tsx` and `components/Loader.tsx` share in-flight reads, cancel obsolete requests and show pending destinations. The loader waits 160 ms, then adds text after four seconds. Reads time out after 60 seconds. Designer previews reuse directory metadata. Public changes invalidate same-origin reader tabs through a timestamp. Other browsers need a refresh.
- `main.tsx` hides the workspace on a protected 401 or sign-out in another tab. Sign in again in another tab and resume to recover an in-memory draft. Closing or reloading the original tab can discard pending work. There is no persistent private browser cache.

### Measurements

Five trials per configuration before and after the combined changes. Medians use headless Chrome 159.0.8154.113 with Vite preview, local Spring Boot and isolated H2. Desktop was 1440 × 970 with no throttling. Mobile used a 390 × 844 viewport, 3× CPU slowdown, 60 ms latency and 1 MB/s down, 0.5 MB/s up. Each trial began with a fresh context and a direct Java lesson. Subsequent full-page visits reused browser assets. Fixtures included 40 published guides of about 3 KB each with code plus a 62,267-character private diary with 300 paragraphs, three stickies and a tiny embedded PNG. Each trial appended 12 characters. Transfer sizes are browser-reported response bytes, including headers, excluding uploads. Measurements use a warm local backend.

| Scenario | LCP (ms) | CLS | API calls | Transferred (B) |
| --- | ---: | ---: | ---: | ---: |
| Cold lesson, desktop | 500 → 564 | 0.0002 | 0 | 352582 → 356428 |
| Cold lesson, mobile | 1292 → 1316 | 0.0005 | 0 | 352582 → 356428 |
| Repeat lesson, desktop | 408 → 420 | 0.0007 | 0 | 4500 |
| Repeat lesson, mobile | 656 → 724 | 0.0004 → 0.0005 | 0 | 4500 |
| Warm home, desktop | 448 → 492 | 0 | 1 | 14662 |
| Warm home, mobile | 684 → 760 | 0.021 | 1 | 14362 |
| Warm guide, desktop | 448 → 480 | 0.0001 | 2 | 15916 |
| Warm guide, mobile | 808 → 832 | 0.6482 → 0.0004 | 2 | 15916 |
| Repeat guide, desktop | 404 → 464 | 0.1757 → 0.0001 | 2 | 15179 |
| Repeat guide, mobile | 780 → 840 | 0.6482 → 0.0004 | 2 | 15179 |
| Concept digest, desktop | 412 → 540 | 0.0216 → 0.0149 | 48 → 6 | 5786937 → 59376 |
| Concept digest, mobile | 728 → 968 | 0.0557 → 0.0429 | 50 → 6 | 346217 → 59077 |
| Open Notes, desktop | 804 → 984 | 0.142 → 0.0015 | 3 | 393401 → 392509 |
| Open Notes, mobile | 2096 → 2228 | 0.0027 | 3 | 5833641 → 392643 |

The three largest avoidable costs were the icon font, fetching every search hit in full and serializing Markdown during typing. The font finished downloading on the digest page on desktop and during Notes on the throttled profile. Compare those two pages together. The six digest requests cover session, library metadata, one search and three previews. Desktop API bytes fell from 330,672 to 44,096. On mobile the sum of browser request-to-first-byte intervals fell from 2,887 to 361 ms. This includes network delay and overlapping requests. It does not measure elapsed page time or SQL execution. Each manual save still used a fresh CSRF request and one write. Its mobile responses totaled 128,287 bytes.

- **Desktop** — For 12 typed characters, scripting took 75 → 54 ms and layout took 6 → 7 ms. React commits went from 12 to 2, tasks over 50 ms from 0 to 0, and frame gaps over 25 ms from 0 to 0 (maximum 21 → 17 ms). The final keydown-to-second-frame median was 29 ms. The final 20-step sticky drag had 0 writes, 0 long tasks and 0 frame gaps over 25 ms (maximum 17 ms). Chrome recorded 2 ms of paint and 4 ms of layout during the drag.
- **Mobile** — For 12 typed characters, scripting took 302 → 170 ms and layout took 43 → 64 ms. React commits went from 12 to 2, tasks over 50 ms from 2 to 1, and frame gaps over 25 ms from 8 to 4 (maximum 67 → 67 ms). The final keydown-to-second-frame median was 41 ms. The final 20-step sticky drag had 0 writes, 1 long task and 1 frame gap over 25 ms (maximum 50 ms). Chrome recorded 7 ms of paint and 17 ms of layout during the drag.

All final median LCP and CLS results met the 2,500 ms and 0.1 targets. LCP increased across the measured routes, including 240 ms on the mobile digest and 132 ms opening mobile Notes. The reader gained 3,846 bytes on the first lesson. The tests establish smaller transfers and steadier layouts, with no evidence of faster first paint. Further profiling should prioritize editor startup, typing layout costs and the public JavaScript bundle. Frame gaps are intervals over 25 ms, not an exact dropped-frame count. The mobile test still missed some frames. The second-frame measurement is a lab proxy. The final-only trace and uncached visits ran after the matched journeys. With the browser cache disabled, home LCP was 540 ms desktop and 808 ms mobile. Guide LCP was 500 ms desktop and 1,000 ms mobile. The baseline did not include these additional samples.

### Verification and release

- **Passed locally**. The production build, full Chrome workflow, all ten final production benchmark trials and `git diff --check` completed successfully. The final browser run was clear of the resize observer warning seen during development. Each test drag verified a pending edit on release. The fixture alternated movement directions to keep the sticky handles accessible across trials.
- From the repository root, run `npm.cmd --prefix frontend run build` and `npm.cmd --prefix frontend run test:e2e`. The browser suite uses `frontend/tests/local.mjs` for random ports, a temporary sign-in and a fresh in-memory H2 database. It requires Chrome and the backend boot JAR under `backend/build/libs`. No backend code or Flyway migrations changed. Gradle and PostgreSQL tests were outside this frontend pass.
- After a build, run `Set-Location frontend` and `node tests/performance.mjs after`. Use `before` only with a baseline build. Results under `frontend/test-results` are ignored. The benchmark stores numeric observations without request bodies, auth values or trace arguments. The optional `--diagnose-notes` run prints the geometry of shifted elements.
- The workflow exercises the 159/160 ms boundary and four-second message with a simulated clock, delayed and superseded guide requests, Back and Forward, failed reads and retry, themes across tabs, direct courses, search request counts, draft privacy, preview, republishing, offline saves, 409 and 401 recovery, cross-tab sign-out, diary wrapping and photo resizing. These simulations do not measure a real Render cold start. No field INP, SQL timings, actual device frame rates, IME coverage or hosting-quota savings are claimed.
- Manual check. Open a concept with many matching pages. The titles should appear with three automatic previews. Select **Show preview** beside another result to reveal its text and copyable code.
- Release requires rebuilding the Vercel frontend. Keep the existing same-origin API rewrite. Check HTTPS authentication, cross-tab logout and cold-start behavior on the deployed origin.

## Shared theme and documentation reader

- The public homepage groups technologies by workflow and links directly into the study-log learning path. Topic pages retain their Overview, Course, Guides and Examples URLs. Reference links point to the official documentation for each technology.
- Public topics use a two-column layout with a heading menu, grouped navigation and Overview, Learn, Guides and Samples tabs. The Course and Examples query values remain compatible. On phones the topic list and lesson list collapse separately. Nine built-in overviews include feature lists, lesson links and sample outcomes. Published overrides take precedence.
- Light, Dark and System share the palette in `frontend/src/style.css`. The Study desk, library, search, sign-in, editors, diary and design tools follow the reader’s typography and selection styling. The diary keeps ruled lines and colored stickies. Image resizing uses viewport pointer travel so page contraction cannot distort the resize, and release commits the final coordinates.
- The performance engineering brief is in `PERFORMANCE_AGENT.md`. See the local measurements above. Hosted performance and deployment have not been verified.
- Internal links update the URL in place. The reader keeps recently fetched guide details in a bounded in-memory cache and keeps the current guide visible during a pending request. A failed link can be retried without a full-page reload. Course URLs still open without API traffic.
- The production frontend build and full Chrome workflow passed locally after the preview-width and image-resize fixes. Checks covered desktop and mobile theme behavior, lesson search, heading links, navigation, sign-in, private access, Markdown, draft isolation, publishing, Notes autosave and exact image sizing after a 72 px drag. A prior Chrome run crashed and the complete rerun passed. Screenshots are in `frontend/test-results`. Floating photos and stickies can still overlap one another when placed in the same spot.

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
