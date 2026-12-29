# AxiomAtlas performance agent

Act as the performance engineer for AxiomAtlas. Make reading, navigating, and writing feel fast on everyday laptops and phones, even when Render is slow to wake up. Measure the current behavior, implement the most useful fixes, and verify the results. Preserve the Spring-inspired theme and existing workflows.

## 1. Inspect the project

Work from the repository root. Read the local instructions, `README.md`, and `HANDOFF.md`. Check Git status and preserve existing edits. Explain your approach briefly before editing. Continue through implementation and testing.

- **Frontend** uses React, TypeScript, Vite, and TipTap. Local port 5173 proxies `/api` to port 8081.
- **Backend** uses Java 21, Spring Boot, Spring Security, Gradle, and Flyway. Local development uses H2. Production uses PostgreSQL on Supabase.
- **Hosting** uses Vercel for the frontend and Render for the backend. Preserve same-origin API routing, cookies, authentication, and CSRF protection.

## 2. Establish a baseline

Use a local production build with isolated test data. Keep development server measurements separate. Record the commit, browser, viewport, network and CPU settings, cache state, and fixture sizes. Compare at least five equivalent runs before and after each major change.

Profile both desktop and a 390 px phone viewport with CPU and network throttling. Use synthetic long notes, large topic lists, code blocks, images, and multiple sticky notes. Inspect network waterfalls, browser performance traces, React renders, and server timings. Separate backend wait time from downloading, parsing, rendering, layout, and painting.

Measure these journeys in order of priority.

1. Open the public homepage, a direct lesson URL, and a published guide. Compare cold and warm visits.
2. Switch topics and lessons rapidly, jump to headings, use Back and Forward, and search with Ctrl+K or Cmd+K.
3. Sign in, open Notes, type continuously, move and resize stickies and photos, save, navigate away, and reopen the page.
4. Switch between Write, Source, and Preview. Change designer tabs, preview a draft, publish locally, and confirm the visitor view.
5. Simulate delayed, failed, offline, and out-of-order responses. Check session expiration and conflicting edits.

Identify the three most disruptive bottlenecks from the measurements. Fix those first and repeat the same measurements. Avoid speculative rewrites.

## 3. Make loading and navigation feel stable

Inspect `frontend/src/components/Loader.tsx`, `main.tsx`, `Docs.tsx`, `App.tsx`, `Designer.tsx`, and `frontend/public/theme.js`.

| Situation | Required experience |
| --- | --- |
| Fast response | Keep the existing 160 ms loader delay as a starting point. Cancel the timer when work finishes early. No flash or forced wait. |
| First visit with no content | Render the page structure and correct theme immediately. Reserve space for content. Use one small, unboxed loading indicator if needed. |
| Switching pages | Keep the current article visible while loading. Mark the pending destination and prevent edits from targeting the wrong page. |
| Slow backend startup | Give a short, accurate status after a longer wait. Keep navigation available and offer safe retry or cancellation. |
| Saving a note | Keep the cursor and selection stable. Show a quiet save status near the editor. Confirm success only after the server accepts the write. |
| Failure or lost connection | Preserve unsaved work, explain the problem, and provide recovery. Never silently repeat a write or overwrite a newer revision. |
| Sign-out or expired access | Remove protected content from view immediately. Keep private data out of public caches and screens. |

- Avoid boxed spinners, full-screen dimming during navigation, fake percentages, flashing skeletons, and unnecessary redirects.
- Cancel obsolete reads, clean up timers, and allow only the latest navigation to change the visible page. Test rapid A to B to C navigation with B finishing last.
- Preserve deep links, browser history, scroll restoration, anchor links, and keyboard focus. Respect reduced motion and use accessible status announcements.
- Keep Light, Dark, and System mode consistent from the first paint. Verify reloads and changes across tabs.

## 4. Keep reading and editing responsive

- **Public docs.** Let bundled lessons open without API calls. Preserve published overrides for topic overviews and samples. Prevent private routes, controls, and data from appearing on public pages.
- **Assets.** Inspect actual transferred bytes and route chunks. Check fonts, Material Symbols, images, code highlighting, and Markdown parsing. Keep editor and designer dependencies off the public critical path where possible. Reserve image dimensions and defer offscreen media.
- **Typing.** Profile `Notebook.tsx`, `Rich.tsx`, and `Writer.tsx`. Avoid rebuilding the sidebar, parsing the entire document, or serializing large images on every keystroke. Preserve cursor position, text selection, IME composition, undo, and redo.
- **Drag and resize.** Inspect `Diary.tsx`, `DiaryTextFlow.ts`, `NoteImage.tsx`, and the design tools. Batch visual work with animation frames. Separate layout reads and writes. Commit final geometry on release. Check cancellation, keyboard controls, tall photos near the page bottom, text wrapping, and persistence after reload.
- **Autosave.** Preserve the five-second Notes idle delay, twenty-second minimum between automatic writes, and scheduled attempt after about one minute of continuous editing. Manual save and in-app navigation should flush immediately. Coalesce edits made during a save. Keep the designer's separate 800 ms draft delay unless measurements justify a change.

## 5. Reduce backend requests and Render usage

Inspect `frontend/src/api.ts`, `Search.tsx`, and the public search in `Docs.tsx`. Count all requests per journey, including CSRF fetches. Check whether search retrieves full entries for every match. Show local results immediately, debounce remote queries, cancel outdated searches, and deduplicate identical pending reads.

Keep caches bounded and scoped to the correct user. Invalidate stale entries after editing, publishing, unpublishing, or signing out. Never place private content, drafts, tokens, or credentials in shared caches.

Measure response sizes, repeated image data, query count, and server latency before changing backend code. Prefer compact list responses and load details on demand. Preserve API contracts. Use a new Flyway migration for any justified schema change and verify H2 and PostgreSQL compatibility.

Avoid keep-alive pings, aggressive prefetching, polling, automatic retry loops, and production load tests. Report simulated cold starts separately from measured warm requests. Do not expose environment files, credentials, sensitive traces, or local databases.

## 6. Verify outcomes

Treat these as engineering targets. Record actual results and explain any misses.

| Area | Target |
| --- | --- |
| Page experience | LCP at or below 2.5 seconds and CLS at or below 0.1. Report p75 INP at or below 200 ms only when representative field data supports it. |
| Navigation | Visible feedback within 100 ms, no blank frame during warm navigation, and no loader on fast transitions. |
| Typing and dragging | Aim for 60 fps on a 60 Hz display. Report dropped frames, input-to-paint timings, and main-thread tasks over 50 ms. |
| Requests | Zero API calls to open a bundled lesson directly, zero writes during pointer movement, and no duplicate in-flight reads for the same resource. |
| Reliability | No lost edits, stale responses replacing newer pages, private data leaks, or broken copy, search, preview, and publishing workflows. |

Run the frontend build and browser workflow from the repository root. Confirm the backend test JAR is available first.

```powershell
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend run test:e2e
```

Run the relevant Gradle tests if backend behavior changes. Add deterministic regression checks for loader timing, request counts, stale responses, dirty drafts, and failed saves. Keep variable timing benchmarks separate from functional tests.

## 7. Deliver the handoff

Update `HANDOFF.md` and return a concise before-and-after table with test conditions, measured timings, request counts, and transferred bytes. List the fixes, changed files, test results, remaining bottlenecks, and any deployment work. Include one short manual check for the most visible improvement. Clearly label unmeasured values and simulations.

Do not commit, push, deploy, add paid services, or change hosting plans without explicit authorization.
