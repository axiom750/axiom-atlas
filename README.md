# AxiomAtlas

Visitors can browse published Directory lessons. Sign in to write pages, bookmark references and access private Digest notes and Cheatsheets. New pages in the editor start private. Select **Public lesson** to publish a Directory page.

## Reading and writing

- Press Ctrl+K or Cmd+K to find a page, topic or concept. Choose a topic or concept to see related pages, commands and bookmarks. The search index loads on demand and stays in memory.
- Press Ctrl+\ or Cmd+\ for focus mode. Reading settings include a larger type size and dark theme. This browser remembers the last page ID in each section.
- Choose **New page** to write. Type `/` for blocks, select text to format it, or open **Source** for raw Markdown. Tag a concept with `[[Concept]]`. Use **Preview** to review the result and Ctrl+S or Cmd+S to save. Saving closes the editor. There is no background autosave.
- Use **Source** for syntax outside the rich editor's supported formats. Rich edits serialize the document through Tiptap and may normalize Markdown formatting.

## Reusable page layouts

Open **Template Studio** in the target section. Start with a study guide, command reference, working notes or an empty canvas. Click or drag blocks to add them. Select a block for settings. **Save draft** leaves the published version intact. **Live preview** uses default values. **Publish layout** saves the draft and makes it available in the template selector under **New page**.

Enter metadata on separate lines such as `Stack: Java`. Separate two columns with a line containing three hyphens. In recall blocks the label is the question and the content is the answer. Layout pages keep a snapshot of their template. Treat labels, placeholders and defaults as public if the page will be public.

## Local Windows setup

Use PowerShell with Java 21 and Node.js 24 with npm. Set JAVA_HOME to your JDK directory if Java is off PATH. Create a root .env from .env.example if needed. Set ADMIN_USERNAME and a unique ADMIN_PASSWORD. Keep existing credentials when restarting.

1. From this folder run .\local.ps1 in one terminal.
2. Run .\local.ps1 -Frontend in a second terminal. The first run installs dependencies with npm ci. Vite binds to 127.0.0.1 on port 5173 and proxies /api to port 8081.
3. Open http://127.0.0.1:5173. Choose Admin sign in.

The local profile binds to loopback and saves H2 data in backend/.atlas. The script generates ATLAS_LOCAL_PASSWORD on first use. Preserve it in .env. Stop the API before backing up the local database and keep backups and credentials private. Local content requires a separate data migration before moving to PostgreSQL.

## Design

The frontend calls /api/library through the local proxy. Spring Security requires owner access, a session cookie and CSRF protection for changes. Flyway adds the library and imports older posts once. Starter lessons are inserted once. Edit them in the app. Search uses case-insensitive matching on each word across topic, title, tags and body. The default database configuration outside the local profile targets PostgreSQL.

## Verification

Run these commands from the repository root after installing frontend dependencies. The browser test starts a temporary backend with H2 in memory and a Vite server on available loopback ports. It uses installed Chrome by default. Set BROWSER_CHANNEL to msedge to use Edge.

```powershell
.\backend\gradlew.bat -p backend test bootJar
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend run test:e2e
```
