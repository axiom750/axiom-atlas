# AxiomAtlas

A personal home for projects, public writing, and private notes. Built with Java 21, Spring Boot, Gradle, Thymeleaf, and PostgreSQL.

## Run locally

1. Install Java 21 and Docker Desktop.
2. Copy `.env.example` to `.env` and replace both passwords with strong, unique values. Never commit `.env`.
3. Load the variables in your shell. In PowerShell:

   ```powershell
   Get-Content .env | Where-Object { $_ -match '^[^#=]+=' } | ForEach-Object {
     $key, $value = $_ -split '=', 2
     [Environment]::SetEnvironmentVariable($key, $value, 'Process')
   }
   ```

4. Start PostgreSQL with `docker compose up -d db`.
5. Run `./gradlew.bat bootRun` on Windows or `./gradlew bootRun` on macOS/Linux.
6. Open `http://localhost:8080`. Sign in at `/login` with your admin credentials.

The owner dashboard creates, edits, and deletes posts and projects. New posts default to **private**. Public routes query only public posts; private posts are visible only in the authenticated dashboard. Post bodies are plain text and rendered as escaped text.

## Project structure

- `src/main/java/dev/axiomatlas`: application, persistence, public and owner controllers
- `src/main/resources/templates`: server-rendered pages
- `src/main/resources/static`: styles
- `src/main/resources/db/migration`: versioned database schema

## Before deployment

Set `DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD` as deployment secrets. Serve the app through HTTPS. Back up PostgreSQL regularly. This first version has a single owner account supplied by environment variables.
