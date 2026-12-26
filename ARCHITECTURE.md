# AxiomAtlas access model

GET /api/learn and /api/learn/{id} query only published Directory entries. Visitor responses exclude personal bookmarks. /api/library requires the admin session for both reading and writing. All mutations require CSRF. Digest and Cheatsheets remain private at API and database level. V4 publishes only unchanged starter lessons and keeps existing personal content private. The local profile uses loopback and file-backed H2. See README.md for startup instructions.
