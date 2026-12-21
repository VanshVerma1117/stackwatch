export const up = (pgm) => {
  pgm.sql(`
    ALTER TABLE issues
      ADD CONSTRAINT issues_id_project_id_key UNIQUE (id, project_id);

    ALTER TABLE events
      ADD CONSTRAINT events_issue_project_fkey
      FOREIGN KEY (issue_id, project_id)
      REFERENCES issues (id, project_id)
      ON DELETE CASCADE;
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    ALTER TABLE events DROP CONSTRAINT events_issue_project_fkey;
    ALTER TABLE issues DROP CONSTRAINT issues_id_project_id_key;
  `);
};
