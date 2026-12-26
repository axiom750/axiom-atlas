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

Serve the files in `frontend/` as a static site and route `/api/*` to the Java backend through the **same site origin**. Configure a fallback to `index.html` for frontend routes such as `/posts/example`. Run the Java backend as a separate service and supply `DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD` as secrets. Use HTTPS and schedule PostgreSQL backups.

The frontend development server is for local use only. It is not a production web server.
