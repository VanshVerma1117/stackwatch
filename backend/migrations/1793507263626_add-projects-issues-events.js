export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE projects (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      api_key TEXT NOT NULL UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE issues (
      id SERIAL PRIMARY KEY,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      fingerprint TEXT NOT NULL,
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'unresolved',
      first_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
      last_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
      event_count INTEGER NOT NULL DEFAULT 0,
      UNIQUE (project_id, fingerprint)
    );

    CREATE TABLE events (
      id BIGSERIAL PRIMARY KEY,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      issue_id INTEGER REFERENCES issues(id) ON DELETE CASCADE,
      event_id TEXT,
      message TEXT NOT NULL,
      stack_trace TEXT,
      payload JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (project_id, event_id)
    );
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP TABLE events;
    DROP TABLE issues;
    DROP TABLE projects;
  `);
};
