CREATE TABLE library (
 id VARCHAR(64) PRIMARY KEY,
 section VARCHAR(20) NOT NULL CHECK (section IN ('directory','digest','cheatsheets')),
 topic VARCHAR(80) NOT NULL,
 title VARCHAR(180) NOT NULL,
 tags VARCHAR(300) NOT NULL DEFAULT '',
 body TEXT NOT NULL,
 bookmarked BOOLEAN NOT NULL DEFAULT FALSE,
 updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO library (id,section,topic,title,body,tags,updated_at)
SELECT 'post-' || id, 'digest', 'Imported', title, summary || CHR(10) || CHR(10) || body, '', updated_at FROM posts;
