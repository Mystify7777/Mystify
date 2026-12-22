CREATE TABLE IF NOT EXISTS insights.contact_messages (
  submission_id uuid PRIMARY KEY,
  received_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  email text NOT NULL CHECK (length(email) BETWEEN 3 AND 254),
  message text NOT NULL CHECK (length(message) BETWEEN 10 AND 2000),
  status text NOT NULL DEFAULT 'unread' CHECK (status IN ('unread','reviewed','archived'))
);
REVOKE ALL ON insights.contact_messages FROM PUBLIC;
CREATE INDEX IF NOT EXISTS contact_received ON insights.contact_messages (received_at DESC, submission_id);
