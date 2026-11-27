-- Upcoming Sessions, their sign-ups, and the website's form submissions. Run in the Neon SQL editor; safe to run again,
-- and run it again after an update adds a table (it never erases anything).
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('Talk', 'Hands-On Demo', 'Design Challenge')),
  title VARCHAR(120) NOT NULL,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME,
  online BOOLEAN NOT NULL DEFAULT FALSE,
  place VARCHAR(120) NOT NULL DEFAULT '',
  street VARCHAR(160) NOT NULL DEFAULT '',
  town VARCHAR(120) NOT NULL DEFAULT '',
  description VARCHAR(300) NOT NULL DEFAULT '',
  created_by VARCHAR(40) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS sessions_date ON sessions (date);

-- Sign-ups from the website. session_id is empty for "Tell me when new sessions open".
-- The session's title, date and time are copied in, so a sign-up still reads well after
-- its session is deleted.
CREATE TABLE IF NOT EXISTS signups (
  id UUID PRIMARY KEY,
  session_id UUID,
  session_title VARCHAR(120) NOT NULL DEFAULT '',
  session_date DATE,
  session_start TIME,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL,
  grade VARCHAR(10) NOT NULL DEFAULT '',
  note VARCHAR(500) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- added later: under_13 means the email is a parent's or guardian's; permission is the box ticked on a
-- session sign-up (18 or older, or a parent or guardian agreed)
ALTER TABLE signups ADD COLUMN IF NOT EXISTS under_13 BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE signups ADD COLUMN IF NOT EXISTS permission BOOLEAN NOT NULL DEFAULT FALSE;
-- one sign-up per person and email for each session (and for the "tell me" list); the name is part of it
-- so a parent can sign up two children with the same email
DROP INDEX IF EXISTS signups_once;
CREATE UNIQUE INDEX IF NOT EXISTS signups_once_per_name ON signups (COALESCE(session_id::text, 'notify'), lower(email), lower(name));

-- Tutoring requests, volunteer applications and messages from the website's forms (lib/forms.js).
-- fields keeps each answer with its question, in the form's order: [["Email", "..."], ...].
CREATE TABLE IF NOT EXISTS form_submissions (
  id UUID PRIMARY KEY,
  form TEXT NOT NULL CHECK (form IN ('tutoring', 'volunteer', 'contact')),
  fields JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS form_submissions_created ON form_submissions (created_at DESC);

-- The Articles pages, edited on /admin (lib/posts.js): kind is article or podcast (In the News)
-- or update (Our Updates); data holds the post's fields, named as in news.json and updates.json.
CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('article', 'podcast', 'update')),
  data JSONB NOT NULL,
  created_by VARCHAR(40) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS posts_kind ON posts (kind);

-- Pictures uploaded on /admin for the Articles pages (lib/images.js), served at api/images/<id>.
-- data is the file itself, base64-encoded; the admin page shrinks pictures before uploading.
CREATE TABLE IF NOT EXISTS images (
  id UUID PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('image/jpeg', 'image/png', 'image/webp', 'image/gif')),
  data TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  created_by VARCHAR(40) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- When the website has its own login (db/site-role.sql), let it read, add and delete rows in every
-- table above, including any a later update adds. Does nothing until that login exists.
DO $$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'yme_site') THEN
    GRANT USAGE ON SCHEMA public TO yme_site;
    GRANT SELECT, INSERT, DELETE ON sessions, signups, form_submissions TO yme_site;
    GRANT SELECT, INSERT, UPDATE, DELETE ON posts TO yme_site; -- posts can be edited
    GRANT SELECT, INSERT, DELETE ON images TO yme_site;
  END IF;
END $$;
