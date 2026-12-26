CREATE TABLE page_layouts (
 id VARCHAR(64) PRIMARY KEY,
 section VARCHAR(20) NOT NULL CHECK (section IN ('directory','digest','cheatsheets')),
 name VARCHAR(120) NOT NULL,
 draft_json TEXT NOT NULL,
 published_json TEXT,
 updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
 published_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE library ADD COLUMN layout_id VARCHAR(64);
ALTER TABLE library ADD COLUMN layout_json TEXT;
ALTER TABLE library ADD COLUMN content_json TEXT;
ALTER TABLE library ADD CONSTRAINT library_layout_ref FOREIGN KEY (layout_id) REFERENCES page_layouts(id);
