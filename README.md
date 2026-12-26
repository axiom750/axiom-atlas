# AxiomAtlas

A personal home for projects, public writing, and private notes. This is one repository with two independent applications:

- `frontend/` — plain HTML, CSS, and JavaScript; no frontend framework or package dependencies
- `backend/` — Java 21 and Spring Boot JSON API, with PostgreSQL and Flyway

## Run locally

Install Java 21, Docker Desktop, and Node.js 20 or newer. Then:

1. Copy `.env.example` to `.env` and set strong, unique passwords. Never commit `.env`.
2. Load the variables into PowerShell:

   ```powershell
   Get-Content .env | Where-Object { $_ -match '^[^#=]+=' } | ForEach-Object {
     $key, $value = $_ -split '=', 2
     [Environment]::SetEnvironmentVariable($key, $value, 'Process')
   }
   ```

3. Start PostgreSQL from the repository root: `docker compose up -d db`.
4. Start the API: `cd backend` then `./gradlew.bat bootRun` on Windows or `./gradlew bootRun` on macOS/Linux.
5. In a second terminal, start the frontend: `cd frontend` then `node dev-server.mjs`.
6. Open `http://localhost:5173`. The development server forwards `/api` to Spring Boot on port 8080.

The owner dashboard is at `/admin`. It creates, edits, and deletes posts and projects. New posts default to **private**. Public API routes query only public posts; the authenticated owner routes can access both. Post text is inserted into the page as text, not executable HTML.

## Deploy

Use [Supabase Free](https://supabase.com/pricing), [Render Free](https://render.com/docs/free) and [Vercel Hobby](https://vercel.com/docs/plans/hobby) for personal use. Use provider subdomains and select the same reviewed Git branch on both hosts. Stay on the free plans if a quota is reached.

1. Create a new Supabase Free project. Keep the `axiom_atlas` schema outside the Data API exposed schemas. Spring Boot connects via JDBC and Flyway creates the schema at startup. In Connect, choose **Session pooler** on port 5432.
2. Import the root `render.yaml` as a Render Blueprint. Select a region near the database and confirm the **Free** web service. The blueprint leaves automatic deployments off. Set these values in Render only.

   | Variable | Value |
   | --- | --- |
   | DATABASE_URL | `jdbc:postgresql://POOLER-HOST:5432/postgres?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory` using the pooler hostname |
   | POSTGRES_USER | The pooler username, usually `postgres.PROJECT-REF` |
   | POSTGRES_PASSWORD | Supabase database password |
   | ADMIN_PASSWORD | A separate, unique owner password |

3. Check that `/api/posts` on the Render URL returns JSON. Import the GitHub repository in Vercel Hobby, set the root directory to `frontend` and framework to **Other**. Set `RENDER_API_ORIGIN` to the service URL, such as `https://example.onrender.com` without a trailing slash. The Vercel configuration builds only the three public files and proxies API requests. Keep preview deployments isolated from the production database.
4. Open the Vercel site at `/admin` as `admin`. Create a private test post. Verify in a signed-out browser that the list omits it and its direct API URL returns 404. Publish it, reload the article by URL, then delete it and check the list again.

Render may take about a minute to wake up. Supabase can pause after a week of inactivity. Before relying on the site for long-term records, keep encrypted database exports outside Git and periodically verify a restore.

The frontend development server is for local use only. It is not a production web server.
