# AxiomAtlas

The home page shows public documentation for everyone, including signed-in readers. Bookmark [the private workspace](http://127.0.0.1:5173/admin) to sign in. The public site has no sign-in link. The bundled app serves direct visits to /admin and /admin/design.

## Appearance

Use the sun for **Light**, moon for **Dark** or monitor for **System**. Each applies immediately to the reader, workspace and designer across open tabs on the same origin. System follows your device as it changes. A new browser starts in System mode. Existing light and dark selections are respected. The selection stays in your browser and does not affect what you publish.

## Design and publish documentation

Open **Design docs** in the workspace or go to [the designer](http://127.0.0.1:5173/admin/design). Choose a topic overview, examples, an existing Directory page or **New document**. The title, topic and placement determine where a document appears. Documents can be guides, topic overviews or examples. The most recently updated published overview and examples replace each topic's defaults. Earlier published entries remain accessible as guides.

- Switch between **Overview**, **Guides** and **Examples** inside the designer. Switching saves pending changes as a private draft. Untitled guides receive a temporary title. **Guides** reopens your last guide for that topic in the current session. Use **Switch guide** to choose another or start a new one.
- Select a section to edit it in place. Drag a tool or Restore from the toolbar onto the page. Drop at the highlighted line to insert above or below, or along the left or right edge of a single section to place two sections side by side on desktop. Press Escape to cancel. Clicking a tool inserts it after the selected section. Drag sections by their handles or use the arrow controls. Two adjacent half-width sections share a row.
- Drag any of the four colored pads onto the page. Drag the tape to move a sticky and its corners to resize it. On narrow screens, published stickies stack below the text for readability.
- Drag the dotted toolbar grip toward any edge. Release to snap to the highlighted edge or press Escape to cancel. With the grip focused, use the arrow keys to dock directly. This preference stays in the browser.
- Once a document has a topic and title, the designer saves a private draft after 800 ms of inactivity. Use **Save draft** or Ctrl+S / Cmd+S to save immediately. Wait for confirmation before closing. **Visitor preview** shows your pending changes. **Publish** replaces the live page. **View live** opens it in another tab.
- The designer accepts PNG, JPEG and WebP uploads and compresses them for inline storage. Video sections support YouTube and Vimeo embeds, direct HTTPS MP4 and WebM URLs, and links to other hosts. Publishing an embed allows the reader's browser to contact its provider.

The original Directory editor still saves a public lesson immediately. Use **Design page** when you need to stage changes. To withdraw a published page, clear **Public lesson** in the original editor and save. Avoid editing the same page in both editors at once.

## Reading and writing

- From the public documentation homepage, choose **Start with Java** or open a topic and select **Learn**. Each of the nine courses has four lessons with practice, examples and a final lab. Choose **Guides** for individual tasks or **Samples** for runnable examples. Use **On this page** beside the title to jump to a heading or copy its link. Ctrl+K / Cmd+K searches courses and guides. On a phone, expand **Browse topics** or the lesson number to navigate. Bundled lessons can open while the API is unavailable. The designer’s **Examples** placement appears under **Samples**.
- Press Ctrl+K or Cmd+K to find a page, topic or concept. Choose a topic or concept to see related pages, commands and bookmarks. The search index loads on demand and stays in memory.
- Open **Study desk** to resume reading or find recent pages, drafts, bookmarks and diary entries. Pin frequently used topics in the sidebar. Press Ctrl+\ or Cmd+\ for focus mode.
- Choose **New page** to write. Type `/` for blocks, select text to format it, or open **Source** for raw Markdown. Tag a concept with `[[Concept]]`. Use **Preview** to review the result and Ctrl+S or Cmd+S to save. Directory, Digest and Cheatsheets use an in-page editor with explicit saving. Notes saves automatically.
- Use **Source** for syntax outside the rich editor's supported formats. Rich edits serialize the document through Tiptap and may normalize Markdown formatting.

## Private diary and images

Open **Notes** and type directly on the lined page. Notes waits five seconds after your last edit and spaces automatic writes at least 20 seconds apart while the page stays open. Continuous editing schedules a save after up to a minute when the connection is available. Click **Unsaved** or press Ctrl+S / Cmd+S to save immediately. Moving to another page also saves pending changes. A failed save can be retried from the status button.

Choose **New diary page** for another dated, numbered page. Drag a lemon, mint, rose or sky sticky from the toolbar onto the paper. Type or paste a reminder, choose a color, drag the tape to move it, or drag a corner to resize it. Positions and sizes enter the autosave queue when you drop the sticky. You can also focus the tape or a corner and use the arrow keys. Notes are private and appear separately from Digest.

Diary text wraps beside sticky notes as you move or resize them. On narrow pages the writing continues below when there is too little room beside a sticky. The layout follows your screen width and leaves the saved Markdown intact.

In **Notes**, drag an image by its surface to place it anywhere on the ruled paper. Drag a corner to resize it proportionally. Focus the image or a corner and use the arrow keys for 10-pixel steps, or hold Shift for single pixels. Escape cancels a drag. Use **Return image to text** to put it back into the writing flow. Older inline images stay inline until moved or resized. Wait for **Saved** before closing the tab.

In the compact workspace sidebar the globe beside **Design docs** opens the public documentation in a new tab. Drag the right edge of the sidebar to change its width.

Choose **Image** in the editor or paste an image into the rich text area. Add a description before inserting it. PNG, JPEG and WebP files up to 12 MB are compressed locally. Embedded images share the 200,000-character page limit with your text. For layout pages, drag an Image block into Template Studio. Only use a template default image if it can be shared with every page using that template.

Wait for **Saved** in Notes or save other pages before refreshing or closing the browser. The designer requests a browser warning while changes are pending. If another tab has saved a newer revision, keep a copy of your text before reloading and merging your changes.

## Reusable page layouts

Open **Template Studio** in the target section. Start with a study guide, command reference, working notes or an empty canvas. Click or drag blocks to add them. Select a block for settings. **Save draft** leaves the published version intact. **Live preview** uses default values. **Publish layout** saves the draft and makes it available in the template selector under **New page**.

Enter metadata on separate lines such as `Stack: Java`. Separate two columns with a line containing three hyphens. In recall blocks the label is the question and the content is the answer. Layout pages keep a snapshot of their template. Treat labels, placeholders and defaults as public if the page will be public.

## Local Windows setup

Use PowerShell with Java 21 and Node.js 24 with npm. Set JAVA_HOME to your JDK directory if Java is off PATH. Create a root .env from .env.example if needed. Set ADMIN_USERNAME and a unique ADMIN_PASSWORD. Keep existing credentials when restarting.

1. From this folder run .\local.ps1 in one terminal.
2. Run .\local.ps1 -Frontend in a second terminal. The first run installs dependencies with npm ci. Vite binds to 127.0.0.1 on port 5173 and proxies /api to port 8081.
3. Open http://127.0.0.1:5173 for documentation or http://127.0.0.1:5173/admin for the workspace.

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

## Packaged release

From the repository root, build the frontend before bundling it into Spring Boot.

```powershell
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
.\backend\gradlew.bat -p backend test bootJar -PbundleFrontend
java -jar .\backend\build\libs\axiom-atlas-0.1.0.jar --spring.profiles.active=prod
```

Supply `DATABASE_URL` (PostgreSQL JDBC URL), `POSTGRES_USER`, `POSTGRES_PASSWORD`, `ADMIN_USERNAME` and `ADMIN_PASSWORD` through the hosting environment before starting the JAR. Configure certificate verification for remote PostgreSQL connections. Back up the database before startup because Flyway applies pending migrations automatically.

Serve port 8081 behind an HTTPS reverse proxy with sign-in rate limiting. The production session cookie requires HTTPS. The JAR serves the UI and API together, including direct visits to the admin routes. Vite is only used during development. Check [the handoff](HANDOFF.md) for local verification results and outstanding release work.

## Deploy on Render

Use a **Docker Web Service** pointed at the branch containing the root `Dockerfile`. Leave Root Directory and Docker Command blank. Use `./Dockerfile` for Dockerfile Path, `.` for Docker Build Context Directory and `/api/learn` for Health Check Path. Open the Render service URL after deploy. It serves both the frontend and API.

The Render service needs these environment variables.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | A PostgreSQL JDBC URL for the production database |
| `POSTGRES_USER` | Database login from your provider's connection settings |
| `POSTGRES_PASSWORD` | Database login password |
| `ADMIN_USERNAME` | AxiomAtlas sign-in name |
| `ADMIN_PASSWORD` | Unique, strong AxiomAtlas sign-in password |

The image defaults to the `prod` Spring profile and uses Render's `PORT`. Remove any local profile, loopback address or H2 overrides. `POSTGRES_DB` alone does not select the database. Put its name in the JDBC URL.

For Supabase over IPv4, copy the host, database and username from **Connect → Session pooler** on port 5432. The username usually includes the project reference. For verified TLS, add the provider's CA certificate as a Render secret file named `db-ca.crt` and use a URL such as `jdbc:postgresql://POOLER_HOST:5432/postgres?sslmode=verify-full&sslrootcert=/etc/secrets/db-ca.crt`. Keep credentials in the dedicated variables. Use a database or schema that Supabase does not expose through its Data API for private AxiomAtlas content.

Flyway runs during Spring Boot startup after the container starts. It applies pending migrations using the configured database user and records each one in `flyway_schema_history`. That user needs permission to create and update database objects. Check the runtime log for the Flyway result and a successful application startup. Back up an existing database before redeploying. Flyway creates or updates the schema. Moving personal notes from the local H2 file requires a separate data transfer.

## Separate Vercel frontend and Render API

For independent deployments, set the Render service Root Directory to `backend`, Dockerfile Path to `./Dockerfile`, and Docker Build Context Directory to `.`. Keep the existing database and admin environment variables. Use `/api/health` as the Health Check Path. It returns 204 if PostgreSQL is reachable and 503 if the connection fails. This Dockerfile builds the Spring Boot API without bundling Vite output. Flyway still runs during backend startup.

Deploy the same repo as a **Vite** project with Root Directory `frontend`, Build Command `npm run build` and Output Directory `dist`. No application environment variables are required. Keep admin and PostgreSQL credentials in Render.

In the Vercel project's **CDN → Routing Rules**, publish these rewrites. Replace the example origin with your Render service URL in the dashboard. The API rewrite preserves the browser's same-origin session and CSRF flow. The remaining rewrites let users open the workspace directly. The Render hostname can stay in project settings.

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://YOUR-SERVICE.onrender.com/api/:path*" },
    { "source": "/admin", "destination": "/index.html" },
    { "source": "/admin/design", "destination": "/index.html" }
  ]
}
```

After deploying the split setup, verify sign-in and saving a private note through the Vercel URL.
