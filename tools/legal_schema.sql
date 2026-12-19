CREATE TABLE IF NOT EXISTS legal_sections (
 code text PRIMARY KEY, act text NOT NULL, section_no text NOT NULL,
 title text NOT NULL, page integer NOT NULL CHECK (page > 0),
 body text NOT NULL CHECK(length(body)>0), digest text NOT NULL,
 UNIQUE(act,section_no)
);
CREATE TABLE IF NOT EXISTS legal_chunks (
 code text REFERENCES legal_sections(code) ON DELETE CASCADE,
 pos integer NOT NULL, excerpt text NOT NULL, keywords tsvector NOT NULL,
 embedding vector(384) NOT NULL CHECK (vector_norm(embedding)>0),
 PRIMARY KEY(code,pos)
);
