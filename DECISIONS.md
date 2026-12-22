# Decisions

## Phase 1:Monolith MVP

### PostgreSQL over MongoDB (22/10/26)
Choice: PostgreSQL.
Why: users have projects, projects have issues, issues have events, so the data is relational and I need counts and grouping across them. I'm also learning SQL and want practice on a real project.
Trade-off: I know Mongo already, so Postgres will slow down Phase 1.

### node-pg-migrate over hand-made tables in pgAdmin (31/10/26)
Choice: all schema changes go through migration files.
Why: the schema is versioned in git and can be rebuilt on any machine. Hand-made tables can't be reproduced.
Trade-off: slower than clicking around in pgAdmin, and I have to learn the migration syntax.

### second migration file instead of a rollback and edit (1/11/26)
Choice: to add remaining 3 tables which i forgot in 1st migration file.
Why: an applied migration is treated as immutable.
Trade-off: one extra file in the history.

### events.issue_id nullable in Phase 1 (2/11/26) 
Why: Phase 1a saves raw events before grouping exists.
Trade-off: Phase 2 needs a backfill for old events.

### Separate event_id, with UNIQUE (project_id, event_id) and no NULLS NOT DISTINCT. 
Why: multiple NULLs must be allowed until the SDK sends IDs. 
Trade-off: events without an ID get no duplicate protection.

### BIGSERIAL on events only.
Why: it’s the one high-volume table, and changing the type later means rewriting it.
- If one customer ships a broken React useEffect loop to 5,000 active browser tabs firing 2 errors/second each, ingestion API gets hit with 10,000 events/second—burning through a 32-bit INT in under 60 hours.
- # bigint arriving as string in pg
why: PostgreSQL BIGINT is a 64-bit signed integer (up to 2^{63} - 1), while JavaScript's Number type loses precision past 2^{53} - 1 (Number.MAX_SAFE_INTEGER), so node-postgres returns bigint columns as strings to prevent silent ID corruption.
Trade-off: TypeScript types and API contracts must treat events.id as a string—never cast it with Number()—even though projects.id and issues.id arrive as number.

### ON DELETE CASCADE on all foreign keys.
Trade-off: deleting an issue with a huge number of events is a heavy operation, so revisit it before production.

### events carries its own project_id. 
Why: a raw event belongs to a project even with no issue.

### shifting to typescript 
why: catching payload/database shape mismatches at compile time and matching the Next.js frontend
trade-off: added toolchain and ESM configuration overhead in Phase 1.

### Composite foreign key (events.issue_id, events.project_id)
Choice: events references issues by (id, project_id), not issue id alone.
Why: separate single-column foreign keys can't stop an event from pointing at another project's issue, and users must never see each other's data.
Trade-off: an extra unique constraint on issues, and one more migration.

### Payload JSONB on events
Why: SDK attaches extra details - called context or metadata - about the user's environment -
- Web app: sends browser, screen resolution, and URL.
- Mobile app: sends os_version, device_model and battery_level
- Custom tags: Developers might suddenly start sending new data tomorrow, like subscription_tier or dark_mode_enabled.

In a standard SQL database table, every piece of data gets its own rigid column (e.g., a browser column, an os column).

If a developer adds a new tag like dark_mode, the database rejects it unless you perform a schema migration (altering the database structure to add a new column).
Solution: Instead of creating dozens of rigid columns, you create one flexible column called payload and give it the data type JSONB.
- JSON for light-weight key-value pairs and B in JSONB stands for binary so it parses data in the form of structured binary format.

### Login for everyone
Why: It matches a real SaaS error tracking where multiple developers own isolated projects and forces me to build proper user-to-project access control.
Trade-off: Every dashboard query now carries an authorization requirement—forgetting to filter by the authenticated user's user_id creates an IDOR (Insecure Direct Object Reference) leak where User B reads User A's crashes by changing a project ID in the URL. You also take on password hashing (bcrypt/argon2) and login rate limiting.

### x-api-key header for ingestion
Why: When a user's website or app crashes, their code automatically sends an error report to your server. Because a computer program is sending this data, there is no active login session. Instead, the code attaches a secret pass (x-api-key) to the request header so your server knows to accept it.
- This API key is tied to just one specific project, not the user's whole account.