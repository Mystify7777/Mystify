ALTER TABLE insights.feedback ADD COLUMN IF NOT EXISTS status text
  NOT NULL DEFAULT 'unread' CHECK (status IN ('unread','reviewed','archived'));
