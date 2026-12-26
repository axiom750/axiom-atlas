# AxiomAtlas

A study library with editable Directory lessons, Digest notes and Cheatsheets. Visitors can read and search published Directory lessons. New lessons default to public. Choose Private in the editor to restrict a lesson. Digest and Cheatsheets are owner-only. Sign in with Admin to manage entries and search all sections with Ctrl+K, filter by topic, bookmark entries and copy code. The editor supports ## headings and fenced code blocks. Save changes explicitly.

## Reusable page layouts

Sign in as Admin, open Directory, Digest or Cheatsheets, then choose **Manage layouts**. Start from a Study guide, Command reference, Working notes or Blank layout. Add, rename, reorder or remove heading, text, code, callout, checklist and divider blocks. Save a draft to keep working on it; choose **Publish layout** to make that version available for new pages.

Choose **New lesson**, **New note** or **New sheet** and select a published layout. Write into its blocks, preview the result and save. Reopen any page with **Edit** to change its content. Existing pages keep a snapshot of their layout when the reusable layout changes. Layouts are admin-only; a page's Public or Private setting controls who can read its content. Directory pages default to Public, while Digest and Cheatsheets remain Private.

## Local Windows setup

Use PowerShell with Java 21 and Node.js. Set JAVA_HOME to your JDK directory if Java is off PATH. Create a root .env from .env.example if needed. Set ADMIN_USERNAME and a unique ADMIN_PASSWORD. Keep existing credentials when restarting.

1. From this folder run .\local.ps1 in one terminal.
2. Run .\local.ps1 -Frontend in a second terminal.
3. Open http://127.0.0.1:5173. Use Admin to sign in.

The local profile binds to loopback and saves H2 data in backend/.atlas. The script generates ATLAS_LOCAL_PASSWORD on first use. Preserve it in .env. Stop the API before backing up the local database and keep backups and credentials private. Local content requires a separate data migration before moving to PostgreSQL.

## Design

The frontend calls /api/library through the local proxy. Spring Security requires owner access, a session cookie and CSRF protection for changes. Flyway adds the library and imports older posts once. Starter lessons are inserted once. Edit them in the app. Search uses case-insensitive matching on each word across topic, title, tags and body. The default database configuration outside the local profile targets PostgreSQL.
