BEGIN;

CREATE SCHEMA IF NOT EXISTS insights;
REVOKE ALL ON SCHEMA insights FROM PUBLIC;

CREATE TABLE IF NOT EXISTS insights.activity (
  event_id uuid PRIMARY KEY,
  visitor_id uuid NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  mode text NOT NULL CHECK (mode IN ('recruiter', 'explorer', 'engineer')),
  surface text NOT NULL CHECK (length(surface) BETWEEN 1 AND 40),
  project_id text CHECK (length(project_id) BETWEEN 1 AND 100),
  active_ms integer NOT NULL CHECK (active_ms BETWEEN 1 AND 30000)
);

CREATE INDEX IF NOT EXISTS activity_visitor_time ON insights.activity (visitor_id, received_at);
CREATE INDEX IF NOT EXISTS activity_time ON insights.activity (received_at);

-- No visitor ID, contact information fields, or link to activity.
CREATE TABLE IF NOT EXISTS insights.feedback (
  submission_id uuid PRIMARY KEY,
  received_at timestamptz NOT NULL DEFAULT now(),
  mode text NOT NULL CHECK (mode IN ('recruiter', 'explorer', 'engineer')),
  category text NOT NULL CHECK (category IN ('suggestion', 'problem', 'other')),
  message text NOT NULL CHECK (length(trim(message)) BETWEEN 1 AND 1500)
);
CREATE INDEX IF NOT EXISTS feedback_time ON insights.feedback (received_at);

-- Sessionize by receipt time so reloads and tab changes don't inflate visits.
CREATE OR REPLACE VIEW insights.sessions AS
WITH gaps AS (
  SELECT *, received_at - lag(received_at) OVER
    (PARTITION BY visitor_id ORDER BY received_at, event_id) AS gap
  FROM insights.activity
  WHERE received_at >= now() - interval '30 days'
)
SELECT visitor_id, mode, surface, project_id, active_ms,
  count(*) FILTER (WHERE gap IS NULL OR gap >= interval '30 minutes')
    OVER (PARTITION BY visitor_id ORDER BY received_at, event_id) AS visit, received_at
FROM gaps;

COMMIT;
